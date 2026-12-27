
import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  ChevronLeft,
  ChevronRight,
  Plane,
  Clock,
  Luggage,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Info,
  ShieldCheck
} from "lucide-react";

import airlines from "../data/airlines.json";

// ==========================================
// AIRLINE HELPERS
// ==========================================

const normalizeAirlineCode = (code) => {
  if (!code) return "";
  return String(code).trim().toUpperCase();
};

const getAirlineLogo = (code) => {
  const normalizedCode = normalizeAirlineCode(code);

  if (!normalizedCode) {
    return "https://images.kiwi.com/airlines/64/default.png";
  }

  return `https://assets.duffel.com/img/airlines/for-floor/sq/${normalizedCode}.png`;
};

const getMappedAirlineName = (code) => {
  const normalizedCode = normalizeAirlineCode(code);

  if (!normalizedCode) {
    return "Airline details unavailable";
  }

  return airlines[normalizedCode] || normalizedCode;
};

// ==========================================
// DURATION FORMATTER
// ==========================================

const formatDuration = (durationStr) => {
  if (!durationStr) return "Duration unavailable";

  const match = String(durationStr).match(
    /PT(?:(\d+)H)?(?:(\d+)M)?/
  );

  if (!match) return durationStr;

  const hours = match[1] ? `${match[1]}h` : "";
  const minutes = match[2] ? `${match[2]}m` : "";

  return `${hours} ${minutes}`.trim() || "Duration unavailable";
};

// ==========================================
// DATE FORMATTER
// ==========================================

const formatTravelDate = (date) => {
  if (!date) return "Date unavailable";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

// ==========================================
// PRICE HELPERS
// ==========================================

const getNumericPrice = (flight) => {
  const value = flight?.price?.total;

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const formatPrice = (flight) => {
  const total = getNumericPrice(flight);

  if (total === null) return "Price unavailable";

  return (
    flight?.price?.formatted ||
    `${flight?.price?.currency || ""} ${total.toLocaleString()}`
  );
};

// ==========================================
// JOURNEY HELPERS
// ==========================================

const getOfferJourneys = (flight) => {
  if (
    Array.isArray(flight?.journeys) &&
    flight.journeys.length > 0
  ) {
    return flight.journeys;
  }

  // Backward compatibility with older normalized offers.
  const oldFlights = Array.isArray(flight?.flights)
    ? flight.flights
    : [];

  if (oldFlights.length === 0) return [];

  return [
    {
      index: 1,
      origin: oldFlights[0]?.departure?.airport || null,
      destination:
        oldFlights[oldFlights.length - 1]?.arrival?.airport ||
        null,
      flights: oldFlights,
      stops: flight?.stops ?? null,
      duration: flight?.duration || null
    }
  ];
};

const getJourneyLabel = (index, total, tripType) => {
  if (total <= 1) return "Flight";

  if (tripType === "return" || tripType === "round") {
    return index === 0 ? "Outbound" : "Return";
  }

  return `Journey ${index + 1}`;
};

const getJourneyStops = (journey) => {
  if (Number.isInteger(journey?.stops) && journey.stops >= 0) {
    return journey.stops;
  }

  const segmentCount = Array.isArray(journey?.flights)
    ? journey.flights.length
    : 0;

  return segmentCount > 0 ? segmentCount - 1 : null;
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function FlightCardList({
  flightList,
  adults,
  travelClass,
  origin,
  destination,
  date,
  returnDate,
  tripType,
  passengerCount,
  legs = [],
  flexibleDates = false
}) {
  const navigate = useNavigate();

  const offers = Array.isArray(flightList)
    ? flightList
    : [];

  const [selectedCellFilter, setSelectedCellFilter] = useState(null);
  const [expandedFlightId, setExpandedFlightId] = useState(null);

  const scrollRef = useRef(null);

  if (offers.length === 0) return null;

  // ==========================================
  // AIRLINE NAME RESOLUTION
  // ==========================================

  const getAirlineName = (code) => {
    const normalizedCode = normalizeAirlineCode(code);

    if (!normalizedCode) {
      return "Airline details unavailable";
    }

    const matchingOffer = offers.find(
      (offer) =>
        normalizeAirlineCode(offer?.airline) === normalizedCode
    );

    return (
      matchingOffer?.airlineName ||
      matchingOffer?.operatingAirlineName ||
      getMappedAirlineName(normalizedCode)
    );
  };

  // ==========================================
  // COMPARISON MATRIX
  // Only compare offers with one journey.
  // Return and multi-city offers are excluded
  // because their stops cannot be compared as
  // one continuous journey.
  // ==========================================

  const comparableOffers = offers.filter((offer) => {
    const journeys = getOfferJourneys(offer);

    return (
      journeys.length === 1 &&
      Number.isInteger(getJourneyStops(journeys[0]))
    );
  });

  const uniqueCarriers = Array.from(
    new Set(
      comparableOffers.map(
        (flight) =>
          normalizeAirlineCode(flight?.airline) || "GDS"
      )
    )
  );

  const getStopCategory = (stops) => {
    if (stops === 0) return "nonStop";
    if (stops === 1) return "oneStop";
    return "twoPlusStops";
  };

  const matrixData = {};

  uniqueCarriers.forEach((carrier) => {
    matrixData[carrier] = {
      nonStop: [],
      oneStop: [],
      twoPlusStops: []
    };
  });

  comparableOffers.forEach((flight) => {
    const carrier =
      normalizeAirlineCode(flight?.airline) || "GDS";

    const stops = getJourneyStops(
      getOfferJourneys(flight)[0]
    );

    if (!Number.isInteger(stops) || stops < 0) return;

    const category = getStopCategory(stops);

    if (matrixData[carrier]?.[category]) {
      matrixData[carrier][category].push(flight);
    }
  });

  Object.keys(matrixData).forEach((carrier) => {
    ["nonStop", "oneStop", "twoPlusStops"].forEach((category) => {
      matrixData[carrier][category].sort((a, b) => {
        const priceA = getNumericPrice(a);
        const priceB = getNumericPrice(b);

        if (priceA === null) return 1;
        if (priceB === null) return -1;

        return priceA - priceB;
      });
    });
  });

  const renderCellContent = (carrierCode, category) => {
    const flights = matrixData[carrierCode]?.[category] || [];

    if (flights.length === 0) {
      return (
        <span className="text-slate-300 font-bold text-xs">
          —
        </span>
      );
    }

    const lowest = flights[0];
    const priceFormatted = formatPrice(lowest);

    const isSelected =
      selectedCellFilter?.carrierCode === carrierCode &&
      selectedCellFilter?.stopType === category;

    return (
      <button
        type="button"
        onClick={() => {
          setSelectedCellFilter(
            isSelected
              ? null
              : { carrierCode, stopType: category }
          );
        }}
        className={`w-full h-full py-3 px-2 text-xs font-black rounded-xl transition-all flex flex-col items-center justify-center ${
          isSelected
            ? "bg-orange-600 text-white shadow-md scale-95 ring-2 ring-orange-300"
            : "hover:bg-slate-100/80 text-slate-900 hover:text-orange-600"
        }`}
      >
        <span>{priceFormatted}</span>

        <span className="text-[9px] font-bold opacity-75">
          {flights.length} option{flights.length > 1 ? "s" : ""}
        </span>
      </button>
    );
  };

  const handleScroll = (direction) => {
    if (!scrollRef.current) return;

    scrollRef.current.scrollBy({
      left: direction === "left" ? -280 : 280,
      behavior: "smooth"
    });
  };

  // ==========================================
  // FILTERED OFFERS
  // ==========================================

  const displayedFlights = selectedCellFilter
    ? offers.filter((flight) => {
        const journeys = getOfferJourneys(flight);

        if (journeys.length !== 1) return false;

        const carrier =
          normalizeAirlineCode(flight?.airline) || "GDS";

        const stops = getJourneyStops(journeys[0]);

        if (!Number.isInteger(stops) || stops < 0) {
          return false;
        }

        return (
          carrier === selectedCellFilter.carrierCode &&
          getStopCategory(stops) === selectedCellFilter.stopType
        );
      })
    : offers;

  // ==========================================
  // BOOKING HANDOFF
  // ==========================================

  const handleSelectDeal = (flight) => {
    const journeys = getOfferJourneys(flight);

    // Use the search form legs when available.
    // Otherwise reconstruct them from the normalized journeys.
    const bookingLegs =
      Array.isArray(legs) && legs.length > 0
        ? legs
        : journeys.map((journey) => ({
            origin: journey.origin || "",
            destination: journey.destination || "",
            date:
              journey.flights?.[0]?.departure?.date || ""
          }));

    navigate("/booking", {
      state: {
        flight,
        origin,
        destination,
        date,
        returnDate,
        tripType,
        legs: bookingLegs,
        flexibleDates,
        passengers: passengerCount || adults || 1,
        adults,
        travelClass,

        // Preserve the normalized journey information.
        journeys,

        // Preserve original provider references for repricing.
        references: flight?.references || null,
        identifier: flight?.identifier || null
      }
    });
  };

  // ==========================================
  // PASSENGER COUNT
  // ==========================================

  const passengerTotal = Math.max(
    1,
    Number(passengerCount || adults || 1)
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">

      {/* ======================================
          AIRLINE COMPARISON MATRIX
      ====================================== */}

      {comparableOffers.length > 0 && (
        <div className="bg-white rounded-3xl border-2 border-slate-200/90 shadow-xl overflow-hidden">

          <div className="bg-slate-900 text-white p-5 md:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">

            <div>
              <div className="flex items-center gap-2 flex-wrap">

                <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-black uppercase tracking-wider">
                  GDS Live Matrix
                </span>

                <h2 className="text-xl font-black tracking-tight">
                  Best Deals by Airline
                </h2>

              </div>

              <p className="text-xs font-medium text-slate-400 mt-1">
                {origin || "Origin unavailable"} → {destination || "Destination unavailable"}
                {" "}· Select a cell to filter single-journey fares
              </p>
            </div>

            <div className="text-xs font-bold text-slate-300 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
              {offers.length} Total Fares Found
            </div>

          </div>

          <div className="relative p-2 md:p-4">

            <button
              type="button"
              onClick={() => handleScroll("left")}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 bg-white border border-slate-200 rounded-full shadow-lg text-slate-700 hover:bg-slate-50 transition-all hidden md:flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleScroll("right")}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 bg-white border border-slate-200 rounded-full shadow-lg text-slate-700 hover:bg-slate-50 transition-all hidden md:flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div
              className="overflow-x-auto scrollbar-none"
              ref={scrollRef}
            >
              <table className="w-full min-w-[750px] border-collapse text-center">

                <thead>
                  <tr className="border-b border-slate-200">

                    <th className="w-36 p-4 text-left bg-white sticky left-0 z-10 text-xs font-black uppercase tracking-wider text-slate-400">
                      Routing
                    </th>

                    {uniqueCarriers.map((carrierCode) => (
                      <th
                        key={carrierCode}
                        className="p-3 min-w-[130px] align-bottom bg-white"
                      >
                        <div className="flex flex-col items-center space-y-2 p-2 rounded-2xl hover:bg-slate-50 transition-colors">

                          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 p-1.5 flex items-center justify-center">
                            <img
                              src={getAirlineLogo(carrierCode)}
                              alt={getAirlineName(carrierCode)}
                              className="w-full h-full object-contain rounded-xl"
                              onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src =
                                  "https://images.kiwi.com/airlines/64/default.png";
                              }}
                            />
                          </div>

                          <span className="text-xs font-black text-slate-900 leading-tight truncate max-w-[110px]">
                            {getAirlineName(carrierCode)}
                          </span>

                          <span className="text-[9px] font-bold text-slate-400">
                            {carrierCode}
                          </span>

                        </div>
                      </th>
                    ))}

                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {[
                    {
                      key: "nonStop",
                      label: "Non-Stop",
                      color: "bg-emerald-500"
                    },
                    {
                      key: "oneStop",
                      label: "1 Stop",
                      color: "bg-blue-500"
                    },
                    {
                      key: "twoPlusStops",
                      label: "2+ Stops",
                      color: "bg-amber-500"
                    }
                  ].map((row) => (
                    <tr key={row.key}>

                      <td className="p-4 text-xs font-black text-slate-900 text-left bg-white sticky left-0 z-10">
                        <span
                          className={`inline-block w-2 h-2 rounded-full mr-1.5 ${row.color}`}
                        />
                        {row.label}
                      </td>

                      {uniqueCarriers.map((carrier) => (
                        <td
                          key={carrier}
                          className="p-1.5 bg-slate-50/40"
                        >
                          {renderCellContent(carrier, row.key)}
                        </td>
                      ))}

                    </tr>
                  ))}

                </tbody>

              </table>
            </div>

          </div>

          {offers.length !== comparableOffers.length && (
            <div className="px-5 pb-4 text-[11px] text-slate-500">
              Return and multi-city fares are displayed below. They are excluded from this single-journey stop comparison.
            </div>
          )}

        </div>
      )}

      {/* ======================================
          ACTIVE FILTER
      ====================================== */}

      {selectedCellFilter && (
        <div className="flex items-center justify-between gap-3 bg-orange-50 border border-orange-200 rounded-2xl px-5 py-3 text-xs font-bold text-orange-900 shadow-sm">

          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-orange-600 shrink-0" />

            <span>
              Showing results for{" "}
              <strong>
                {getAirlineName(selectedCellFilter.carrierCode)}
              </strong>
              {" "}({selectedCellFilter.stopType})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedCellFilter(null)}
            className="text-orange-600 hover:text-orange-800 uppercase tracking-wider font-black text-[11px] bg-white px-3 py-1 rounded-lg border border-orange-200"
          >
            Clear Filter
          </button>

        </div>
      )}

      {/* ======================================
          FLIGHT OFFER CARDS
      ====================================== */}

      <div className="space-y-4">

        {displayedFlights.map((flight, flightIdx) => {
          const carrierCode =
            normalizeAirlineCode(flight?.airline) || "GDS";

          const airlineTitle =
            flight?.airlineName ||
            flight?.operatingAirlineName ||
            getAirlineName(carrierCode);

          const logoUrl = getAirlineLogo(carrierCode);

          const flightUniqueId = [
            "flight",
            flight?.id || flight?.reference || flight?.offerKey || "offer",
            flightIdx
          ].join("-");

          const isDetailsOpen =
            expandedFlightId === flightUniqueId;

          const rawTotal = getNumericPrice(flight);
          const hasValidPrice = rawTotal !== null;

          const formattedPrice = formatPrice(flight);

          const flightCurrencyCode =
            flight?.price?.currency || "";

          const flightPerPersonNum =
            hasValidPrice
              ? rawTotal / passengerTotal
              : null;

          const formattedFlightPerPerson =
            flightPerPersonNum !== null
              ? `${flightCurrencyCode} ${Math.round(
                  flightPerPersonNum
                ).toLocaleString()}`
              : "Unavailable";

          const journeys = getOfferJourneys(flight);

          const totalJourneys = journeys.length;

          const cabinClass =
            flight?.fare?.products?.[0]?.cabin ||
            travelClass ||
            "Class unavailable";

          const isRefundable =
            flight?.fare?.refundable ?? null;

          const changePolicy =
            isRefundable === null
              ? "Refund conditions unavailable"
              : isRefundable
                ? "Refundable fare"
                : "Non-refundable fare";

          const baggageAllowance = Array.isArray(
            flight?.fare?.baggage
          )
            ? flight.fare.baggage
            : [];

          const baggageDisplay =
            baggageAllowance.length > 0
              ? "Baggage information available"
              : "Baggage details unavailable";

          return (
            <motion.div
              key={flightUniqueId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: flightIdx * 0.03 }}
              className="bg-white rounded-3xl border-2 border-slate-200/90 shadow-sm hover:shadow-xl transition-all overflow-hidden"
            >

              {/* =================================
                  OFFER HEADER
              ================================= */}

              <div className="p-5 md:p-6 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-5 relative">

                <div className="absolute left-0 top-0 bottom-0 w-2 bg-orange-500" />

                <div className="flex-1 space-y-4 pl-2">

                  <div className="flex flex-wrap items-center justify-between gap-2">

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0">
                        <img
                          src={logoUrl}
                          alt={airlineTitle}
                          className="w-full h-full object-contain rounded-lg"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src =
                              "https://images.kiwi.com/airlines/64/default.png";
                          }}
                        />
                      </div>

                      <div>
                        <div className="font-black text-slate-900 text-sm flex items-center gap-2 flex-wrap">
                          {airlineTitle}

                          <span className="text-[10px] font-black uppercase text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            {carrierCode}
                          </span>
                        </div>

                        <div className="text-[11px] font-extrabold uppercase text-blue-600">
                          {cabinClass} Class
                        </div>
                      </div>

                    </div>

                    <span className="text-[10px] font-black uppercase px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full">
                      {flight?.fare?.brandName || "Fare brand unavailable"}
                    </span>

                  </div>

                  {/* =================================
                      JOURNEY-BY-JOURNEY DISPLAY
                  ================================= */}

                  <div className="space-y-3">

                    {journeys.map((journey, journeyIdx) => {
                      const journeyFlights = Array.isArray(
                        journey?.flights
                      )
                        ? journey.flights
                        : [];

                      const firstFlight =
                        journeyFlights[0] || {};

                      const lastFlight =
                        journeyFlights[journeyFlights.length - 1] || {};

                      const journeyOrigin =
                        journey?.origin ||
                        firstFlight.departure?.airport ||
                        "Origin unavailable";

                      const journeyDestination =
                        journey?.destination ||
                        lastFlight.arrival?.airport ||
                        "Destination unavailable";

                      const depTime =
                        firstFlight.departure?.time ||
                        "Time unavailable";

                      const arrTime =
                        lastFlight.arrival?.time ||
                        "Time unavailable";

                      const depDate =
                        firstFlight.departure?.date || null;

                      const arrDate =
                        lastFlight.arrival?.date || null;

                      const stopsCount =
                        getJourneyStops(journey);

                      const durationFormatted =
                        formatDuration(
                          journey?.duration ||
                          firstFlight.duration
                        );

                      const journeyLabel =
                        getJourneyLabel(
                          journeyIdx,
                          totalJourneys,
                          tripType
                        );

                      return (
                        <div
                          key={`${flightUniqueId}-journey-${journeyIdx}`}
                          className="rounded-2xl border border-slate-200 overflow-hidden"
                        >

                          <div className="px-4 py-2 bg-slate-100 flex flex-wrap justify-between items-center gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">
                              {journeyLabel}
                            </span>

                            <span className="text-[10px] font-bold text-slate-500">
                              {formatTravelDate(depDate)}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-3 py-4 px-4 bg-slate-50/80">

                            <div className="space-y-0.5">
                              <div className="text-xl font-black text-slate-900">
                                {depTime}
                              </div>

                              <div className="text-xs font-black text-slate-500 uppercase">
                                {journeyOrigin}
                                <span className="text-[10px] text-slate-400 font-bold ml-1">
                                  (Dep)
                                </span>
                              </div>

                              {depDate && (
                                <div className="text-[10px] font-bold text-slate-400">
                                  {formatTravelDate(depDate)}
                                </div>
                              )}
                            </div>

                            <div className="space-y-1 text-center flex flex-col items-center">

                              <div className="text-[10px] font-black text-slate-700 flex items-center justify-center gap-1">
                                <Clock className="w-3 h-3 text-orange-600" />
                                {durationFormatted}
                              </div>

                              <div className="w-full flex items-center gap-1 my-0.5 px-2">
                                <div className="h-0.5 flex-1 bg-slate-300 rounded-full" />
                                <Plane className="w-3.5 h-3.5 text-orange-600 shrink-0 rotate-90" />
                                <div className="h-0.5 flex-1 bg-slate-300 rounded-full" />
                              </div>

                              <div
                                className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-md ${
                                  stopsCount === 0
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-orange-100 text-orange-800"
                                }`}
                              >
                                {stopsCount === null
                                  ? "Stops unavailable"
                                  : stopsCount === 0
                                    ? "Direct Flight"
                                    : `${stopsCount} Stop(s)`}
                              </div>

                            </div>

                            <div className="space-y-0.5 sm:text-right">
                              <div className="text-xl font-black text-slate-900">
                                {arrTime}
                              </div>

                              <div className="text-xs font-black text-slate-500 uppercase">
                                {journeyDestination}
                                <span className="text-[10px] text-slate-400 font-bold ml-1">
                                  (Arr)
                                </span>
                              </div>

                              {arrDate && (
                                <div className="text-[10px] font-bold text-slate-400">
                                  {formatTravelDate(arrDate)}
                                </div>
                              )}
                            </div>

                          </div>

                          {journeyIdx < totalJourneys - 1 && (
                            <div className="px-4 py-2 bg-orange-50 border-t border-orange-100 text-[10px] font-bold text-orange-800">
                              <Info className="w-3 h-3 inline mr-1" />
                              Separate journey leg — not a connecting flight.
                            </div>
                          )}

                        </div>
                      );
                    })}

                    {journeys.length === 0 && (
                      <div className="p-4 bg-slate-50 rounded-xl text-xs text-slate-500">
                        Journey details are unavailable for this offer.
                      </div>
                    )}

                  </div>

                  {/* =================================
                      BAGGAGE AND FARE INFORMATION
                  ================================= */}

                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600">

                    <span className="flex items-center gap-1">
                      <Luggage className="w-3.5 h-3.5 text-orange-600" />
                      {baggageDisplay}
                    </span>

                    <span>•</span>

                    <span className="flex items-center gap-1">
                      {isRefundable === null ? (
                        <Info className="w-3.5 h-3.5 text-slate-400" />
                      ) : isRefundable ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                      )}

                      {changePolicy}
                    </span>

                  </div>

                </div>

                {/* =================================
                    PRICE AND ACTIONS
                ================================= */}

                <div className="w-full lg:w-48 flex lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-3 border-t lg:border-t-0 pt-4 lg:pt-0 lg:pl-5 lg:border-l border-slate-200 shrink-0">

                  <div className="text-left lg:text-right">

                    <div className="text-[10px] font-black uppercase text-slate-400">
                      Total ({passengerTotal} Pax)
                    </div>

                    <div className="text-2xl font-black text-slate-900 tracking-tight">
                      {formattedPrice}
                    </div>

                    <div className="text-[10px] font-extrabold text-slate-500">
                      {formattedFlightPerPerson} / person
                    </div>

                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col w-full gap-2">

                    <button
                      type="button"
                      onClick={() => {
                        setExpandedFlightId(
                          isDetailsOpen ? null : flightUniqueId
                        );
                      }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1"
                    >
                      <span>
                        {isDetailsOpen ? "Hide Details" : "View Details"}
                      </span>

                      {isDetailsOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectDeal(flight)}
                      className="px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <span>Select Deal</span>
                      <Plane className="w-3.5 h-3.5 rotate-45" />
                    </button>

                  </div>

                </div>

              </div>

              {/* =================================
                  EXPANDED DETAILS
              ================================= */}

              <AnimatePresence>
                {isDetailsOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-t-2 border-slate-100 bg-slate-50/70 p-5 md:p-6 space-y-6"
                  >

                    {/* SEGMENTS PER JOURNEY */}

                    <div className="space-y-5">

                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Plane className="w-3.5 h-3.5 text-orange-600" />
                        Detailed Flight Itinerary
                      </h4>

                      {journeys.map((journey, journeyIdx) => {
                        const journeyFlights = Array.isArray(
                          journey?.flights
                        )
                          ? journey.flights
                          : [];

                        return (
                          <div
                            key={`${flightUniqueId}-details-${journeyIdx}`}
                            className="space-y-3"
                          >

                            <div className="flex items-center justify-between gap-2">
                              <h5 className="text-xs font-black text-slate-800 uppercase">
                                {getJourneyLabel(
                                  journeyIdx,
                                  totalJourneys,
                                  tripType
                                )}
                              </h5>

                              <span className="text-[10px] font-bold text-slate-500">
                                {journeyFlights.length} segment{journeyFlights.length !== 1 ? "s" : ""}
                              </span>
                            </div>

                            {journeyFlights.map((seg, segIdx) => {
                              const segmentCarrier =
                                seg?.operatingAirline ||
                                seg?.airline ||
                                carrierCode;

                              const segmentAirlineName =
                                seg?.operatingAirlineName ||
                                seg?.airlineName ||
                                getAirlineName(segmentCarrier);

                              return (
                                <div
                                  key={`${flightUniqueId}-journey-${journeyIdx}-segment-${segIdx}`}
                                  className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                                >

                                  <div className="flex items-center gap-3">

                                    <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center font-black text-xs">
                                      {segIdx + 1}
                                    </div>

                                    <div>
                                      <div className="text-xs font-black text-slate-900">
                                        {seg.departure?.airport || "Airport unavailable"}
                                        {" → "}
                                        {seg.arrival?.airport || "Airport unavailable"}
                                      </div>

                                      <div className="text-[11px] font-bold text-slate-500">
                                        Flight #{seg.flightNumber || "Unavailable"}
                                        {" • "}
                                        Operated by {segmentAirlineName}
                                      </div>

                                      <div className="text-[10px] font-bold text-slate-400 mt-1">
                                        {formatTravelDate(seg.departure?.date)}
                                      </div>
                                    </div>

                                  </div>

                                  <div className="flex items-center gap-6 text-xs font-bold text-slate-700">

                                    <div>
                                      <span className="text-slate-400 block text-[9px] uppercase font-black">
                                        Departure
                                      </span>

                                      <span className="text-slate-900 font-black">
                                        {seg.departure?.time || "Unavailable"}
                                      </span>
                                    </div>

                                    <div>
                                      <span className="text-slate-400 block text-[9px] uppercase font-black">
                                        Arrival
                                      </span>

                                      <span className="text-slate-900 font-black">
                                        {seg.arrival?.time || "Unavailable"}
                                      </span>
                                    </div>

                                    <div>
                                      <span className="text-slate-400 block text-[9px] uppercase font-black">
                                        Class
                                      </span>

                                      <span className="text-blue-600 font-black uppercase">
                                        {cabinClass}
                                      </span>
                                    </div>

                                  </div>

                                </div>
                              );
                            })}

                            {journeyFlights.length === 0 && (
                              <p className="text-xs text-slate-500 bg-white p-4 rounded-xl border border-slate-200">
                                Detailed segment information is unavailable for this journey.
                              </p>
                            )}

                          </div>
                        );
                      })}

                    </div>

                    {/* FARE RULES AND BAGGAGE */}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-slate-400">
                          Refundability & Changes
                        </div>

                        <div className="text-xs font-black text-slate-900">
                          {changePolicy}
                        </div>

                        <p className="text-[11px] text-slate-500 font-medium">
                          Check the airline's applicable fare conditions before payment. Exact penalty rules are not available in this offer display.
                        </p>
                      </div>

                      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-slate-400">
                          Baggage Allowance
                        </div>

                        <div className="text-xs font-black text-slate-900 flex items-center gap-1">
                          <Luggage className="w-3.5 h-3.5 text-orange-600" />
                          {baggageDisplay}
                        </div>

                        <p className="text-[11px] text-slate-500 font-medium">
                          Exact checked and cabin baggage quantities must be confirmed from the airline fare rules.
                        </p>
                      </div>

                      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-1.5">
                        <div className="text-[10px] font-black uppercase text-slate-400">
                          Booking Assistance
                        </div>

                        <div className="text-xs font-black text-slate-900 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
                          Booking subject to confirmation
                        </div>

                        <p className="text-[11px] text-slate-500 font-medium">
                          Availability, final fare, ticketing and additional services are subject to confirmation during booking.
                        </p>
                      </div>

                    </div>

                  </motion.div>
                )}
              </AnimatePresence>

            </motion.div>
          );
        })}

      </div>

    </div>
  );
}
