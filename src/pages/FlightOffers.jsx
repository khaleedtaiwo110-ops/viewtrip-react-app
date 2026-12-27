
import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, AlertCircle, Plane, MapPin } from "lucide-react";

import FlightSearchForm from "../components/FlightSearchForm";
import FlightCardList from "../components/FlightCardList";
import API_URL from "../config/api";

export default function FlightOffers() {
  const location = useLocation();
  const hasAutoSearched = useRef(false);

  const [tripType, setTripType] = useState("oneway");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [travelClass, setTravelClass] = useState("ECONOMY");

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  const [showPaxDropdown, setShowPaxDropdown] = useState(false);
  const [legs, setLegs] = useState([]);
  const [flexibleDates, setFlexibleDates] = useState(false);

  // Airport selector
  const [airportsList, setAirportsList] = useState([]);
  const [activeModal, setActiveModal] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedOriginName, setSelectedOriginName] = useState("");
  const [selectedDestName, setSelectedDestName] = useState("");

  // ==========================================
  // AUTOMATIC HOME SEARCH
  // ==========================================

  useEffect(() => {
    if (!location.state || hasAutoSearched.current) return;

    const state = location.state;

    const {
      origin: homeOrigin,
      destination: homeDestination,
      date: homeDate,
      returnDate: homeReturnDate,
      tripType: homeTripType,
      legs: homeLegs = [],
      flexibleDates: homeFlexibleDates = false,
      adults: homeAdults,
      children: homeChildren,
      infants: homeInfants,
      travelClass: homeClass,
    } = state;

    const resolvedTripType =
      homeTripType ||
      (Array.isArray(homeLegs) && homeLegs.length > 0
        ? "multicity"
        : homeReturnDate
          ? "return"
          : "oneway");

    const initialAdults = Number(homeAdults ?? 1);
    const initialChildren = Number(homeChildren ?? 0);
    const initialInfants = Number(homeInfants ?? 0);

    setTripType(resolvedTripType);
    setOrigin(homeOrigin || "");
    setDestination(homeDestination || "");
    setDate(homeDate || "");
    setReturnDate(homeReturnDate || "");
    setLegs(Array.isArray(homeLegs) ? homeLegs : []);
    setFlexibleDates(Boolean(homeFlexibleDates));

    setAdults(initialAdults);
    setChildren(initialChildren);
    setInfants(initialInfants);

    if (homeClass) {
      setTravelClass(homeClass);
    }

    const isMultiCity = resolvedTripType === "multicity";

    const validMultiCity =
      Array.isArray(homeLegs) &&
      homeLegs.length >= 2 &&
      homeLegs.every(
        leg => leg?.origin && leg?.destination && leg?.date
      );

    const validNormalSearch =
      homeOrigin && homeDestination && homeDate;

    if (
      (isMultiCity && !validMultiCity) ||
      (!isMultiCity && !validNormalSearch)
    ) {
      hasAutoSearched.current = true;
      return;
    }

    hasAutoSearched.current = true;

    const triggerAutoSearch = async () => {
      setError("");
      setLoading(true);
      setResults(null);

      try {
        const params = {
          tripType: resolvedTripType,
          travelClass: homeClass || "ECONOMY",
          adults: initialAdults,
          children: initialChildren,
          infants: initialInfants,
          flexibleDates: Boolean(homeFlexibleDates),
        };

        if (isMultiCity) {
          params.legs = JSON.stringify(homeLegs);
        } else {
          params.origin = homeOrigin.trim().toUpperCase();
          params.destination = homeDestination.trim().toUpperCase();
          params.date = homeDate;

          if (resolvedTripType === "return" && homeReturnDate) {
            params.returnDate = homeReturnDate;
          }
        }

        const response = await axios.get(
          `${API_URL}/api/flight-offers`,
          {
            params,
            timeout: 60000,
          }
        );

        if (response.data?.success === false) {
          throw new Error(
            response.data.message ||
            response.data.error ||
            "Flight search failed."
          );
        }

        setResults(response.data);
      } catch (err) {
        console.error("Automatic flight search failed:", err);

        setError(
          err.response?.data?.error ||
          err.message ||
          "Failed to fetch flight offers."
        );
      } finally {
        setLoading(false);
      }
    };

    triggerAutoSearch();
  }, [location.state]);

  // ==========================================
  // LOAD AIRPORTS
  // ==========================================

  useEffect(() => {
    axios
      .get("/airports.json")
      .then(response => {
        setAirportsList(response.data || []);
      })
      .catch(err => {
        console.error("Failed to load airports:", err);
      });
  }, []);

  // ==========================================
  // FILTER AIRPORTS
  // ==========================================

  const filteredAirports = airportsList.filter(item => {
    if (!item) return false;

    const code = (
      item.code ||
      item.Code ||
      item.iata ||
      item.IATA ||
      ""
    ).toLowerCase();

    const city = (item.city || item.City || "").toLowerCase();
    const name = (item.name || item.Name || "").toLowerCase();
    const country = (item.country || item.Country || "").toLowerCase();
    const query = searchQuery.toLowerCase().trim();

    return (
      code.includes(query) ||
      city.includes(query) ||
      name.includes(query) ||
      country.includes(query)
    );
  });

  // ==========================================
  // VALIDATE SEARCH
  // ==========================================

  const validateSearch = () => {
    if (!["oneway", "return", "multicity"].includes(tripType)) {
      return "Please select a valid trip type.";
    }

    if (adults < 1 || children < 0 || infants < 0) {
      return "Please check your passenger selection.";
    }

    if (adults + children + infants > 9) {
      return "A maximum of nine passengers is allowed.";
    }

    if (infants > adults) {
      return "The number of infants cannot exceed the number of adults.";
    }

    if (tripType === "multicity") {
      if (!Array.isArray(legs) || legs.length < 2 || legs.length > 6) {
        return "Multi-city searches require between two and six flight legs.";
      }

      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];

        if (!leg?.origin || !leg?.destination || !leg?.date) {
          return `Please complete the airports and date for flight leg ${i + 1}.`;
        }

        if (
          !/^[A-Z]{3}$/i.test(leg.origin) ||
          !/^[A-Z]{3}$/i.test(leg.destination)
        ) {
          return `Flight leg ${i + 1} must use valid three-letter airport codes.`;
        }

        if (leg.origin.toUpperCase() === leg.destination.toUpperCase()) {
          return `Flight leg ${i + 1} cannot have the same departure and arrival airport.`;
        }

        if (i > 0) {
          const previousLeg = legs[i - 1];

          if (
            leg.origin.toUpperCase() !==
            previousLeg.destination.toUpperCase()
          ) {
            return `Flight leg ${i + 1} must depart from ${previousLeg.destination}.`;
          }

          if (leg.date < previousLeg.date) {
            return `Flight leg ${i + 1} cannot have an earlier date than the previous leg.`;
          }
        }
      }

      if (flexibleDates && legs.length > 2) {
        return "Flexible-date searches currently support a maximum of two legs.";
      }

      return "";
    }

    if (!origin || !destination || !date) {
      return "Please select your origin, destination and departure date.";
    }

    if (
      !/^[A-Z]{3}$/i.test(origin) ||
      !/^[A-Z]{3}$/i.test(destination)
    ) {
      return "Please select valid three-letter airport codes.";
    }

    if (origin.toUpperCase() === destination.toUpperCase()) {
      return "Origin and destination cannot be the same.";
    }

    if (tripType === "return") {
      if (!returnDate) {
        return "Please select a return date for your journey.";
      }

      if (returnDate <= date) {
        return "Your return date must be after your departure date.";
      }
    }

    return "";
  };

  // ==========================================
  // MANUAL FLIGHT SEARCH
  // ==========================================

  const handleSearch = async e => {
    if (e) e.preventDefault();

    setError("");
    setResults(null);

    const validationError = validateSearch();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const params = {
        tripType,
        travelClass,
        adults,
        children,
        infants,
        flexibleDates,
      };

      if (tripType === "multicity") {
        params.legs = JSON.stringify(legs);
      } else {
        params.origin = origin.toUpperCase().trim();
        params.destination = destination.toUpperCase().trim();
        params.date = date;

        if (tripType === "return") {
          params.returnDate = returnDate;
        }
      }

      const response = await axios.get(
        `${API_URL}/api/flight-offers`,
        {
          params,
          timeout: 60000,
        }
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data.message ||
          response.data.error ||
          "No available flight offers were returned."
        );
      }

      setResults(response.data);
    } catch (err) {
      console.error("Flight search error:", err);

      setError(
        err.response?.data?.error ||
        err.message ||
        "Failed to fetch flight offers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // AIRPORT SELECTION
  // ==========================================

  const handleAirportSelect = airport => {
    const code = String(
      airport.code ||
      airport.Code ||
      airport.iata ||
      airport.IATA ||
      ""
    ).toUpperCase();

    const name = airport.name || airport.Name || "";
    const city = airport.city || airport.City || "";

    const legMatch = activeModal?.match(
      /^leg-(origin|destination)-(\d+)$/
    );

    if (legMatch) {
      const field = legMatch[1];
      const legIndex = Number(legMatch[2]);

      setLegs(previousLegs =>
        previousLegs.map((leg, index) =>
          index === legIndex
            ? { ...leg, [field]: code }
            : leg
        )
      );
    } else if (activeModal === "origin") {
      setOrigin(code);
      setSelectedOriginName(`${city} (${name})`);
    } else if (activeModal === "destination") {
      setDestination(code);
      setSelectedDestName(`${city} (${name})`);
    }

    setSearchQuery("");
    setActiveModal(null);
  };

  // ==========================================
  // RESULTS
  // ==========================================

  const flightList = Array.isArray(results?.offers)
    ? results.offers
    : Array.isArray(results)
      ? results
      : [];

  return (
    <div className="relative min-h-screen overflow-hidden bg-gray-950 antialiased text-white">

      {/* HOMEPAGE BACKGROUND IMAGE */}
      <div
        className="fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url(/images/viewtrip.jfif)",
          backgroundPosition: "center 45%",
        }}
      />

      {/* HOMEPAGE OVERLAYS */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-black/45 via-black/40 to-black/75 pointer-events-none" />
      <div className="fixed inset-0 -z-10 bg-black/15 pointer-events-none" />

      {/* HEADER */}
      <header className="relative z-10 border-b border-white/10 bg-black/20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Plane className="w-5 h-5 text-white" />
            </div>

            <div>
              <h1 className="text-sm sm:text-base font-black text-white tracking-wide">
                ViewTrip Travels
              </h1>
              <p className="text-[9px] sm:text-[10px] uppercase tracking-widest text-white/50 font-bold">
                Flight Search
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/60">
            <span className="w-2 h-2 rounded-full bg-green-400" />
            Flight Search
          </div>

        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">

        {/* PAGE INTRO */}
        <div className="mb-6 sm:mb-8">
          <p className="text-orange-400 text-[10px] font-black uppercase tracking-[0.25em] mb-2">
            Explore the world with ViewTrip
          </p>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
            Where would you like to go?
          </h2>

          <p className="text-sm text-white/60 mt-2 max-w-xl">
            Compare available flights and find the right journey for your next trip.
          </p>
        </div>

        {/* FLIGHT SEARCH FORM */}
        <FlightSearchForm
          tripType={tripType}
          setTripType={setTripType}
          origin={origin}
          setOrigin={setOrigin}
          destination={destination}
          setDestination={setDestination}
          date={date}
          setDate={setDate}
          returnDate={returnDate}
          setReturnDate={setReturnDate}
          travelClass={travelClass}
          setTravelClass={setTravelClass}
          adults={adults}
          setAdults={setAdults}
          children={children}
          setChildren={setChildren}
          infants={infants}
          setInfants={setInfants}
          showPaxDropdown={showPaxDropdown}
          setShowPaxDropdown={setShowPaxDropdown}
          setActiveModal={setActiveModal}
          selectedOriginName={selectedOriginName}
          selectedDestName={selectedDestName}
          setSelectedOriginName={setSelectedOriginName}
          setSelectedDestName={setSelectedDestName}
          handleSearch={handleSearch}
          loading={loading}
          legs={legs}
          setLegs={setLegs}
          flexibleDates={flexibleDates}
          setFlexibleDates={setFlexibleDates}
        />

        {/* ERROR MESSAGE */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-6 p-4 bg-red-950/75 backdrop-blur-xl border border-red-400/30 rounded-2xl flex items-start gap-3 shadow-xl"
            >
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />

              <div>
                <h4 className="text-sm font-black text-white">
                  Search Interrupted
                </h4>

                <p className="text-xs font-medium text-red-200/90 mt-1">
                  {error}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* SEARCH RESULTS */}
        <div className="mt-10 space-y-6">

          {flightList.length > 0 && (
            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-orange-400 mb-1">
                  Your search results
                </p>

                <h3 className="text-xl sm:text-2xl font-black text-white">
                  Available Flights
                </h3>
              </div>

              <span className="text-xs font-black px-3 py-2 bg-orange-500/15 border border-orange-400/30 text-orange-300 rounded-xl">
                {flightList.length} Offer{flightList.length !== 1 ? "s" : ""} Found
              </span>
            </div>
          )}

          {results === null ? (
            loading ? (
              <div className="text-center py-16 bg-gray-950/75 backdrop-blur-2xl rounded-3xl border border-white/15 shadow-xl space-y-4">
                <div className="inline-block w-9 h-9 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />

                <div>
                  <p className="text-sm font-bold text-white">
                    Searching available flights...
                  </p>

                  <p className="text-xs text-white/45 mt-2">
                    Checking flight offers from our connected travel systems.
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-14 bg-gray-950/50 backdrop-blur-xl rounded-3xl border border-white/10">
                <Plane className="w-9 h-9 mx-auto mb-3 text-orange-400/80" />

                <p className="font-bold text-white">
                  Your next journey starts here.
                </p>

                <p className="text-sm text-white/50 mt-2">
                  Enter your travel details above to search for flights.
                </p>
              </div>
            )
          ) : flightList.length === 0 ? (
            <div className="text-center py-16 bg-gray-950/75 backdrop-blur-2xl rounded-3xl border border-white/15 shadow-xl">
              <Plane className="w-10 h-10 mx-auto mb-4 text-white/30" />

              <p className="font-bold text-white">
                No live flight offers found.
              </p>

              <p className="text-sm text-white/50 mt-2">
                Try adjusting your travel dates or airports.
              </p>
            </div>
          ) : (
            <FlightCardList
              flightList={flightList}
              adults={adults}
              travelClass={travelClass}
              origin={origin}
              destination={destination}
              date={date}
              returnDate={returnDate}
              tripType={tripType}
              passengerCount={adults + children + infants}
              legs={legs}
              flexibleDates={flexibleDates}
            />
          )}
        </div>
      </main>

      {/* AIRPORT SELECTOR MODAL */}
      <AnimatePresence>
        {activeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

            {/* BACKDROP */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setActiveModal(null);
                setSearchQuery("");
              }}
              className="absolute inset-0 bg-black/75 backdrop-blur-md"
            />

            {/* MODAL */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-gray-950 border border-white/15 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden z-10 flex flex-col max-h-[85vh]"
            >

              {/* MODAL HEADER */}
              <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-widest text-orange-400 mb-1">
                    ViewTrip Airports
                  </p>

                  <h3 className="text-sm font-black text-white">
                    {activeModal.startsWith("leg-")
                      ? `Select ${
                          activeModal.includes("origin")
                            ? "Leg Departure"
                            : "Leg Arrival"
                        } Airport`
                      : activeModal === "origin"
                        ? "Select Departure Airport"
                        : "Select Arrival Airport"}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null);
                    setSearchQuery("");
                  }}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* SEARCH INPUT */}
              <div className="p-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3 border border-white/15 rounded-xl px-3 py-3 bg-white/5 focus-within:border-orange-400 transition">
                  <Search className="w-4 h-4 text-orange-400 shrink-0" />

                  <input
                    type="text"
                    autoFocus
                    placeholder="Search city, country or airport code..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent border-none focus:outline-none text-sm font-semibold text-white placeholder:text-white/35"
                  />
                </div>
              </div>

              {/* AIRPORT LIST */}
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filteredAirports.length > 0 ? (
                  filteredAirports.map((airport, index) => {
                    const code =
                      airport.code ||
                      airport.Code ||
                      airport.iata ||
                      airport.IATA ||
                      "";

                    const name = airport.name || airport.Name || "";
                    const city = airport.city || airport.City || "";
                    const country = airport.country || airport.Country || "";

                    return (
                      <button
                        key={`${code}-${index}`}
                        type="button"
                        onClick={() => handleAirportSelect(airport)}
                        className="w-full text-left p-3 rounded-xl hover:bg-white/10 border border-transparent hover:border-white/10 flex items-center justify-between gap-3 transition group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4 text-orange-400" />
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-black text-white group-hover:text-orange-300 transition truncate">
                              {city}, {country}
                            </p>

                            <p className="text-[11px] font-medium text-white/40 truncate mt-0.5">
                              {name}
                            </p>
                          </div>
                        </div>

                        <span className="text-xs font-black px-2.5 py-1.5 bg-white/10 text-orange-300 rounded-lg group-hover:bg-orange-500 group-hover:text-white transition uppercase tracking-wider shrink-0">
                          {code}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-10">
                    <MapPin className="w-7 h-7 mx-auto mb-3 text-white/20" />

                    <p className="text-xs font-bold text-white/50">
                      No airports match your search.
                    </p>
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
