
const asArray = (value) => {
  if (Array.isArray(value)) return value;
  return value == null ? [] : [value];
};

const getReferenceGroup = (referenceList, typeName) =>
  asArray(referenceList).find(
    (group) =>
      group?.type === typeName ||
      group?.["@type"] === typeName
  );

const createReferenceIndex = (
  referenceList,
  typeName,
  collectionName
) => {
  const group = getReferenceGroup(referenceList, typeName);
  const records = asArray(group?.[collectionName]);
  const index = new Map();

  for (const record of records) {
    if (record?.id) index.set(record.id, record);
  }

  return {
    get(reference) {
      return reference ? index.get(reference) || null : null;
    }
  };
};

// ==========================================
// FLIGHT NORMALIZATION
// ==========================================

const normalizeFlight = (flight) => {
  if (!flight) return null;

  return {
    reference: flight.id || null,

    airline: flight.carrier || null,
    airlineName: flight.carrierName || null,

    operatingAirline:
      flight.operatingCarrier ||
      flight.operatingCarrierCode ||
      null,

    operatingAirlineName:
      flight.operatingCarrierName || null,

    flightNumber: flight.number || null,

    departure: {
      airport: flight.Departure?.location || null,
      terminal: flight.Departure?.terminal || null,
      date: flight.Departure?.date || null,
      time: flight.Departure?.time || null
    },

    arrival: {
      airport: flight.Arrival?.location || null,
      terminal: flight.Arrival?.terminal || null,
      date: flight.Arrival?.date || null,
      time: flight.Arrival?.time || null
    },

    duration: flight.duration || null,
    stops: flight.stops ?? null,
    equipment: flight.equipment || null,
    distance: flight.distance ?? null
  };
};

// ==========================================
// PRODUCT REFERENCE HELPERS
// ==========================================

const matchesProductReferences = (
  references,
  productReferences
) => {
  const refs = asArray(references);

  if (refs.length === 0) return true;

  return refs.some((reference) =>
    productReferences.includes(reference)
  );
};

// ==========================================
// BAGGAGE
// ==========================================

const normalizeBaggage = (
  terms,
  productReferences = []
) => {
  return asArray(terms?.BaggageAllowance)
    .filter((item) =>
      matchesProductReferences(
        item.ProductRef,
        productReferences
      )
    )
    .map((item) => ({
      type: item.baggageType || null,
      passengerTypes: asArray(item.passengerTypeCodes),
      airline: item.validatingAirlineCode || null,

      items: asArray(item.BaggageItem).map((bag) => ({
        quantity: bag.quantity ?? null,
        included: bag.includedInOfferPrice ?? null,
        description: bag.Text || null,
        measurements: asArray(bag.Measurement),
        fee: bag.BaggageFee || null
      }))
    }));
};

// ==========================================
// PENALTIES
// ==========================================

const normalizePenaltyAmount = (penalty) => {
  const amount = penalty?.Amount || {};

  return {
    currency:
      amount.code ||
      amount.CurrencyCode?.value ||
      null,

    value: amount.value ?? null,
    minorUnit: amount.minorUnit ?? null
  };
};

const normalizePenaltyRules = (
  rules,
  productReferences
) => {
  return asArray(rules)
    .filter((rule) =>
      matchesProductReferences(
        rule.ProductRefs,
        productReferences
      )
    )
    .map((rule) => ({
      type: rule["@type"] || null,
      penaltyTypes: asArray(rule.penaltyTypes),
      productReferences: asArray(rule.ProductRefs),
      segmentSequence: asArray(rule.SegmentSequence),
      appliesTo: rule.PenaltyAppliesTo || null,

      amounts: asArray(rule.Penalty).map(
        normalizePenaltyAmount
      ),

      raw: rule
    }));
};

const normalizePenalties = (
  terms,
  productReferences = []
) => {
  const groups = asArray(terms?.Penalties);

  const changes = [];
  const cancellations = [];

  for (const group of groups) {
    changes.push(
      ...normalizePenaltyRules(
        group.Change,
        productReferences
      )
    );

    cancellations.push(
      ...normalizePenaltyRules(
        group.Cancel,
        productReferences
      )
    );
  }

  return {
    change: changes,
    cancellation: cancellations
  };
};

// ==========================================
// BRAND
// ==========================================

const normalizeBrand = (brand) => ({
  reference: brand?.id || null,
  name: brand?.name || null,
  attributes: asArray(brand?.BrandAttribute)
});

// ==========================================
// PRODUCT NORMALIZATION
// One Product = One itinerary leg
// A Product can contain connecting flights.
// ==========================================

const normalizeProduct = (
  productReference,
  productIndex,
  flightIndex,
  brandIndex
) => {
  const product = productIndex.get(productReference);

  if (!product) {
    return {
      reference: productReference,
      resolved: false,
      sequence: null,
      flights: [],
      origin: null,
      destination: null,
      stops: null,
      cabin: null,
      bookingClass: null,
      fareBasisCode: null,
      fareType: null,
      totalDuration: null,
      brand: null,
      passengerDetails: []
    };
  }

  const segments = asArray(product.FlightSegment);

  const flights = segments
    .map((segment) => {
      const flightReference = segment.Flight?.FlightRef;
      const flight = flightIndex.get(flightReference);

      if (!flight) return null;

      return {
        segmentSequence: segment.sequence ?? null,
        ...normalizeFlight(flight)
      };
    })
    .filter(Boolean);

  // Segment order within this individual Product.
  flights.sort((a, b) => {
    if (
      a.segmentSequence == null ||
      b.segmentSequence == null
    ) {
      return 0;
    }

    return a.segmentSequence - b.segmentSequence;
  });

  const passengerFlights = asArray(
    product.PassengerFlight
  );

  const flightProducts = passengerFlights.flatMap(
    (passenger) => asArray(passenger.FlightProduct)
  );

  const firstFlightProduct = flightProducts[0] || {};

  const brandReference =
    firstFlightProduct.Brand?.BrandRef || null;

  const firstFlight = flights[0] || {};
  const lastFlight = flights[flights.length - 1] || {};

  const sequenceValues = flights
    .map((flight) => flight.segmentSequence)
    .filter(Number.isFinite);

  return {
    reference: productReference,
    resolved: true,

    // Used to order itinerary Products.
    sequence:
      product.sequence ??
      (sequenceValues.length
        ? Math.min(...sequenceValues)
        : null),

    totalDuration: product.totalDuration || null,

    flights,

    origin: firstFlight.departure?.airport || null,
    destination: lastFlight.arrival?.airport || null,

    // Connections are calculated within this Product only.
    stops:
      flights.length > 0
        ? flights.length - 1
        : null,

    cabin: firstFlightProduct.cabin || null,

    bookingClass:
      firstFlightProduct.classOfService || null,

    fareBasisCode:
      firstFlightProduct.fareBasisCode || null,

    fareType: firstFlightProduct.fareType || null,

    brand: normalizeBrand(
      brandIndex.get(brandReference)
    ),

    passengerDetails: passengerFlights.map(
      (passenger) => ({
        passengerType:
          passenger.passengerTypeCode || null,

        quantity:
          passenger.passengerQuantity ?? null
      })
    )
  };
};

// ==========================================
// FALLBACK FLIGHT DEDUPLICATION
// ==========================================

const deduplicateFlights = (flights) => {
  const seen = new Set();

  return flights.filter((flight) => {
    const key = [
      flight.reference || flight.flightNumber,
      flight.departure?.date,
      flight.departure?.time,
      flight.arrival?.date,
      flight.arrival?.time
    ].join("|");

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
};

// ==========================================
// JOURNEY NORMALIZATION
// ==========================================

const normalizeJourney = (product, index) => {
  const flights = Array.isArray(product?.flights)
    ? product.flights
    : [];

  const firstFlight = flights[0] || {};
  const lastFlight = flights[flights.length - 1] || {};

  return {
    index: index + 1,

    sequence: product?.sequence ?? index + 1,

    productReference: product?.reference || null,

    origin:
      product?.origin ||
      firstFlight.departure?.airport ||
      null,

    destination:
      product?.destination ||
      lastFlight.arrival?.airport ||
      null,

    departure: firstFlight.departure || null,
    arrival: lastFlight.arrival || null,

    flights,

    // This is the actual connection count for this leg.
    stops: product?.stops ?? null,

    duration: product?.totalDuration || null,

    cabin: product?.cabin || null,

    bookingClass: product?.bookingClass || null,

    fareBasisCode: product?.fareBasisCode || null
  };
};

// ==========================================
// PRICE NORMALIZATION
// ==========================================

const normalizePrice = (price) => {
  const currency = price?.CurrencyCode?.value || null;

  const base = price?.Base ?? null;
  const taxes = price?.TotalTaxes ?? null;
  const fees = price?.TotalFees ?? null;
  const total = price?.TotalPrice ?? null;

  return {
    currency,
    base,
    taxes,
    fees,
    total,

    formatted:
      total !== null && currency
        ? `${currency} ${Number(total).toLocaleString(
            "en-NG",
            {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2
            }
          )}`
        : null,

    breakdown: asArray(price?.PriceBreakdown).map(
      (item) => ({
        passengerType:
          item.requestedPassengerType || null,

        quantity: item.quantity ?? null,

        base: item.Amount?.Base ?? null,
        taxes: item.Amount?.Taxes?.TotalTaxes ?? null,
        total: item.Amount?.Total ?? null,

        taxDetails: asArray(
          item.Amount?.Taxes?.Tax
        )
      })
    )
  };
};

// ==========================================
// MAIN NORMALIZER
// ==========================================

export const normalizeTravelportResponse = (rawData) => {
  const response =
    rawData?.CatalogProductOfferingsResponse || rawData;

  const catalog = response?.CatalogProductOfferings;

  const offerings = asArray(
    catalog?.CatalogProductOffering
  );

  const referenceList = asArray(response?.ReferenceList);

  const flightIndex = createReferenceIndex(
    referenceList,
    "ReferenceListFlight",
    "Flight"
  );

  const productIndex = createReferenceIndex(
    referenceList,
    "ReferenceListProduct",
    "Product"
  );

  const brandIndex = createReferenceIndex(
    referenceList,
    "ReferenceListBrand",
    "Brand"
  );

  const termsIndex = createReferenceIndex(
    referenceList,
    "ReferenceListTermsAndConditions",
    "TermsAndConditions"
  );

  const formattedOffers = [];

  for (const offer of offerings) {
    const options = asArray(offer.ProductBrandOptions);

    for (const option of options) {
      const brandOfferings = asArray(
        option.ProductBrandOffering
      );

      for (const brandOffering of brandOfferings) {
        const price =
          brandOffering.BestCombinablePrice || {};

        const productReferences = asArray(
          brandOffering.Product
        )
          .map((item) => item?.productRef)
          .filter(Boolean);

        const products = productReferences.map(
          (reference) =>
            normalizeProduct(
              reference,
              productIndex,
              flightIndex,
              brandIndex
            )
        );

        // Order the Products by their itinerary sequence.
        const orderedProducts = [...products];

        orderedProducts.sort((a, b) => {
          if (
            a.sequence == null ||
            b.sequence == null
          ) {
            return 0;
          }

          return a.sequence - b.sequence;
        });

        // Each Product becomes a separate journey leg.
        let journeys = orderedProducts.map(
          normalizeJourney
        );

        // Legacy fallback if Product references cannot resolve.
        if (
          journeys.length === 0 ||
          journeys.every(
            (journey) => journey.flights.length === 0
          )
        ) {
          const fallbackFlights = deduplicateFlights(
            asArray(option.flightRefs)
              .map((reference) =>
                normalizeFlight(flightIndex.get(reference))
              )
              .filter(Boolean)
          );

          if (fallbackFlights.length > 0) {
            journeys = [
              normalizeJourney(
                {
                  reference: null,
                  sequence: 1,
                  origin:
                    fallbackFlights[0]?.departure?.airport ||
                    null,
                  destination:
                    fallbackFlights[
                      fallbackFlights.length - 1
                    ]?.arrival?.airport || null,
                  flights: fallbackFlights,
                  stops: fallbackFlights.length - 1,
                  totalDuration: null
                },
                0
              )
            ];
          }
        }

        // Keep the old flat flights property for compatibility.
        const flights = journeys.flatMap(
          (journey) => journey.flights
        );

        const termsReference =
          brandOffering.TermsAndConditions
            ?.termsAndConditionsRef || null;

        const terms = termsIndex.get(termsReference);

        const brandReference =
          brandOffering.Brand?.BrandRef || null;

        const brand = normalizeBrand(
          brandIndex.get(brandReference)
        );

        const productBrandReferences = [
          ...new Set(
            products
              .map((product) => product.brand?.reference)
              .filter(Boolean)
          )
        ];

        const penalties = normalizePenalties(
          terms,
          productReferences
        );

        const firstFlight = flights[0] || {};

        const isSingleJourney = journeys.length === 1;

        const totalDuration =
          isSingleJourney
            ? journeys[0]?.duration || null
            : null;

        const leg = {
          departure: offer.Departure || null,
          arrival: offer.Arrival || null
        };

        formattedOffers.push({
          id: offer.id || null,
          sequence: offer.sequence ?? null,

          leg,
          route: leg,

          // NEW: explicit itinerary structure.
          journeys,

          // NEW: number of origin-destination legs.
          journeyCount: journeys.length,

          // NEW: itinerary summary.
          itinerary: {
            origin: journeys[0]?.origin || null,

            destination:
              journeys[journeys.length - 1]?.destination ||
              null,

            legs: journeys.length
          },

          offerKey: [
            offer.id || "offer",
            ...productReferences,
            termsReference || "no-terms"
          ].join("-"),

          airline: firstFlight.airline || null,
          airlineName: firstFlight.airlineName || null,

          operatingAirline:
            firstFlight.operatingAirline || null,

          operatingAirlineName:
            firstFlight.operatingAirlineName || null,

          flightNumbers: flights.map(
            (flight) => flight.flightNumber
          ),

          // Legacy property: all segments, flattened.
          flights,

          // Only report overall stops for a single journey.
          // Never count a return leg as a connection.
          stops:
            isSingleJourney
              ? journeys[0]?.stops ?? null
              : null,

          // Overall duration is only safely available here
          // when there is one journey.
          duration: totalDuration,

          price: normalizePrice(price),

          fare: {
            brandReference,

            brandName:
              brand.name ||
              products.find(
                (product) => product.brand?.name
              )?.brand?.name ||
              null,

            brandAttributes: brand.attributes,

            productBrandReferences,
            productReferences,
            products,

            termsAndConditionsReference: termsReference,

            baggage: normalizeBaggage(
              terms,
              productReferences
            ),

            changePenalties: penalties.change,
            cancellationPenalties: penalties.cancellation,

            validatingAirlines: asArray(
              terms?.ValidatingAirline
            ).map(
              (item) => item.ValidatingAirline
            ),

            paymentTimeLimit:
              terms?.PaymentTimeLimit || null,

            expiryDate: terms?.ExpiryDate || null
          },

          combinabilityCodes: asArray(
            brandOffering.CombinabilityCode
          ),

          contentSource:
            brandOffering.ContentSource || null,

          references: {
            offerId: offer.id || null,
            flightRefs: asArray(option.flightRefs),
            productRefs: productReferences,
            brandRef: brandReference,
            termsRef: termsReference,
            productBrandOffering: brandOffering
          }
        });
      }
    }
  }

  return {
    transactionId: response.transactionId || null,

    identifier:
      response.Identifier?.value ||
      catalog?.Identifier?.value ||
      null,

    identifierDetails:
      response.Identifier ||
      catalog?.Identifier ||
      null,

    result: response.Result || null,

    offers: formattedOffers
  };
};
