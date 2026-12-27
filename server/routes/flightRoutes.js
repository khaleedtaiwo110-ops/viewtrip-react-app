import express from "express";
import {
  searchTravelportFlights,
  travelportPost,
  getBaseUrl,
  asArray,
  getProviderMessages,
  getSafeErrorMessage,
} from "../services/travelportService.js";

const router = express.Router();

const parseSearchLegs = (value) => {
  if (!value) return [];

  if (Array.isArray(value)) return value;

  if (typeof value !== "string") {
    throw new Error("Invalid multi-city flight legs.");
  }

  try {
    const parsed = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      throw new Error();
    }

    return parsed;
  } catch {
    throw new Error(
      "Invalid flight legs. The legs parameter must contain a valid JSON array."
    );
  }
};

const parseBoolean = (value) => {
  if (value === true || value === "true" || value === "1") {
    return true;
  }

  if (
    value === false ||
    value === "false" ||
    value === "0" ||
    value == null ||
    value === ""
  ) {
    return false;
  }

  throw new Error("Invalid flexibleDates value.");
};

// ==========================================
// SEARCH FLIGHTS
// GET /api/flight-offers
// ==========================================

router.get("/flight-offers", async (req, res) => {
  try {
    const {
      origin,
      destination,
      date,
      returnDate,
      tripType = "oneway",
      legs: rawLegs,
      flexibleDates: rawFlexibleDates,
      adults = "1",
      children = "0",
      infants = "0",
      travelClass = "Economy",
    } = req.query;

    const normalizedTripType = String(tripType).toLowerCase();

    if (!["oneway", "return", "multicity"].includes(normalizedTripType)) {
      return res.status(400).json({
        success: false,
        error: "Invalid trip type.",
      });
    }

    const legs = parseSearchLegs(rawLegs);
    const flexibleDates = parseBoolean(rawFlexibleDates);

    console.log("Travelport search request:", {
      origin,
      destination,
      date,
      returnDate,
      tripType: normalizedTripType,
      legs,
      flexibleDates,
      adults,
      children,
      infants,
      travelClass,
    });

    const result = await searchTravelportFlights({
      origin,
      destination,
      date,
      returnDate: returnDate || null,
      tripType: normalizedTripType,
      legs,
      flexibleDates,
      adults,
      children,
      infants,
      travelClass,
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("Travelport flight search failed:", {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
      response: error.response?.data,
    });

    const status = error.response?.status || 400;

    return res.status(status).json({
      success: false,
      status,
      error: getSafeErrorMessage(error),
      providerResponse: error.response?.data || null,
    });
  }
});

// ==========================================
// BUILD AIRPRICE PRODUCT SELECTIONS
// ==========================================

const buildPriceSelections = (body) => {
  const {
    offeringId,
    productRefs,
    selections
  } = body;

  // Support the existing frontend request format.
  const requestedSelections =
    Array.isArray(selections) && selections.length > 0
      ? selections
      : [
          {
            offeringId,
            productRefs
          }
        ];

  if (
    requestedSelections.length < 1 ||
    requestedSelections.length > 2
  ) {
    throw new Error(
      "Provide one selection for one-way or two selections for a return journey."
    );
  }

  return requestedSelections.map((selection) => {
    const selectedOfferingId =
      selection?.offeringId;

    if (
      typeof selectedOfferingId !== "string" ||
      !selectedOfferingId.trim()
    ) {
      throw new Error(
        "Every selection must contain a valid offeringId."
      );
    }

    if (
      !Array.isArray(selection.productRefs) ||
      selection.productRefs.length === 0
    ) {
      throw new Error(
        "Every selection must contain at least one product reference."
      );
    }

    const productIdentifiers = [
      ...new Set(
        selection.productRefs
          .filter(
            (reference) =>
              typeof reference === "string" &&
              reference.trim()
          )
          .map((reference) => reference.trim())
      )
    ].map((reference) => ({
      Identifier: {
        value: reference
      }
    }));

    if (productIdentifiers.length === 0) {
      throw new Error(
        "No valid product references were supplied."
      );
    }

    return {
      CatalogProductOfferingIdentifier: {
        Identifier: {
          value: selectedOfferingId.trim()
        }
      },

      ProductIdentifier: productIdentifiers
    };
  });
};

// ==========================================
// REPRICE SELECTED OFFER
// POST /api/price-offer
// ==========================================

router.post("/price-offer", async (req, res) => {
  try {
    const { identifier } = req.body || {};

    if (
      typeof identifier !== "string" ||
      !identifier.trim()
    ) {
      return res.status(400).json({
        success: false,
        error:
          "A valid Travelport search identifier is required."
      });
    }

    let catalogSelections;

    try {
      catalogSelections = buildPriceSelections(
        req.body || {}
      );
    } catch (validationError) {
      return res.status(400).json({
        success: false,
        error: validationError.message
      });
    }

    // ======================================
    // AIRPRICE REFERENCE PAYLOAD
    // ======================================

    const pricePayload = {
      OfferQueryBuildFromCatalogProductOfferings: {
        BuildFromCatalogProductOfferingsRequestAir: {
          "@type": "BuildFromCatalogProductOfferingsRequestAir",

          CatalogProductOfferingsIdentifier: {
            Identifier: {
              value: identifier.trim()
            }
          },

          CatalogProductOfferingSelection:
            catalogSelections,

          PricingModifiersAir: {
            "@type": "PricingModifiersAir",
            currencyCode: "NGN"
          }
        }
      }
    };

    const endpoint =
      `${getBaseUrl()}/price/offers/buildfromcatalogproductofferings`;

    const response = await travelportPost(
      endpoint,
      pricePayload,
      "ViewTrip_Price"
    );

    if (process.env.TRAVELPORT_DEBUG === "true") {
      console.log(
        "RAW TRAVELPORT AIRPRICE RESPONSE:",
        JSON.stringify(response.data, null, 2)
      );
    }

    // ======================================
    // EXTRACT AIRPRICE RESPONSE
    // ======================================

    const priceData =
      response.data?.OfferListResponse ||
      response.data;

    const pricedOffers = asArray(
      priceData?.OfferID
    );

    const { errors, warnings } =
      getProviderMessages(priceData);

    const normalizedPricedOffers = pricedOffers.map(
      (pricedOffer) => {
        const price = pricedOffer?.Price || {};

        const total = price.TotalPrice ?? null;

        const currency =
          price.CurrencyCode?.value ||
          (
            typeof price.CurrencyCode === "string"
              ? price.CurrencyCode
              : null
          );

        const validPrice =
          total !== null &&
          total !== undefined &&
          currency &&
          Number.isFinite(Number(total));

        return {
          offerId: pricedOffer?.id || null,

          price: validPrice
            ? {
                currency,
                total: Number(total),

                formatted:
                  `${currency} ${Number(total).toLocaleString(
                    "en-NG",
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    }
                  )}`,

                base: price.Base ?? null,
                taxes: price.TotalTaxes ?? null,
                fees: price.TotalFees ?? null,

                breakdown: asArray(
                  price.PriceBreakdown
                )
              }
            : null,

          // Keep the full priced offer because booking
          // requires more than just its displayed price.
          raw: pricedOffer
        };
      }
    );

    const validPricedOffers =
      normalizedPricedOffers.filter(
        (item) => item.price !== null
      );

    if (validPricedOffers.length === 0) {
      console.error(
        "Travelport returned no valid priced offers:",
        JSON.stringify(response.data, null, 2)
      );

      return res.status(422).json({
        success: false,

        error:
          "Travelport did not return a valid confirmed price for the selected offer.",

        warnings,
        errors,

        providerResponse: response.data
      });
    }

    // ======================================
    // AIRPRICE SUCCESS RESPONSE
    // ======================================

    const firstPricedOffer =
      validPricedOffers[0];

    return res.status(200).json({
      success: true,
      provider: "Travelport",

      identifier: identifier.trim(),

      totalPricedOffers:
        validPricedOffers.length,

      pricedOffers: validPricedOffers,

      // Keep old frontend fields working.
      offerId: firstPricedOffer.offerId,

      price: firstPricedOffer.price,

      warnings,
      errors,

      // Keep the complete provider response available
      // for the next booking workflow.
      rawResponse: response.data
    });

  } catch (error) {
    console.error("Travelport AirPrice failed:", {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
      response: error.response?.data
    });

    return res.status(error.response?.status || 500).json({
      success: false,
      status: error.response?.status || 500,
      error: getSafeErrorMessage(error),
      providerResponse: error.response?.data || null
    });
  }
});

export default router;
