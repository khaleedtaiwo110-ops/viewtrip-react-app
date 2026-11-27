import React, { useState, useEffect, useMemo } from "react";
import {
  Plane,
  Search,
  CalendarDays,
  Clock3,
  MapPin,
  RefreshCw,
  ChevronDown,
  PlaneTakeoff,
  PlaneLanding,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  Navigation
} from "lucide-react";

// Airline directory: IATA two-character designators
const AIRLINES = [
  { name: "Air Peace", code: "P4", region: "Nigeria" },
  { name: "Ibom Air", code: "QI", region: "Nigeria" },
  { name: "United Nigeria Airlines", code: "UN", region: "Nigeria" },
  { name: "Green Africa Airways", code: "Q9", region: "Nigeria" },
  { name: "ValueJet", code: "VK", region: "Nigeria" },
  { name: "Arik Air", code: "W3", region: "Nigeria" },
  { name: "Aero Contractors", code: "N2", region: "Nigeria" },
  { name: "Overland Airways", code: "OF", region: "Nigeria" },
  { name: "Rano Air", code: "R4", region: "Nigeria" },
  { name: "Max Air", code: "VM", region: "Nigeria" },

  { name: "Emirates", code: "EK", region: "International" },
  { name: "Qatar Airways", code: "QR", region: "International" },
  { name: "British Airways", code: "BA", region: "International" },
  { name: "Ethiopian Airlines", code: "ET", region: "International" },
  { name: "Turkish Airlines", code: "TK", region: "International" },
  { name: "Lufthansa", code: "LH", region: "International" },
  { name: "Air France", code: "AF", region: "International" },
  { name: "KLM Royal Dutch Airlines", code: "KL", region: "International" },
  { name: "Kenya Airways", code: "KQ", region: "International" },
  { name: "RwandAir", code: "WB", region: "International" },
  { name: "Egyptair", code: "MS", region: "International" },
  { name: "Saudia", code: "SV", region: "International" },
  { name: "Virgin Atlantic", code: "VS", region: "International" },
  { name: "Delta Air Lines", code: "DL", region: "International" },
  { name: "United Airlines", code: "UA", region: "International" },
  { name: "American Airlines", code: "AA", region: "International" },
  { name: "Singapore Airlines", code: "SQ", region: "International" },
  { name: "Etihad Airways", code: "EY", region: "International" }
];

function AirlineLogo({ code, size = 40 }) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className="shrink-0 rounded-xl bg-white flex items-center justify-center overflow-hidden"
      style={{ width: size, height: size }}
    >
      {!failed ? (
        <img
          src={`https://images.kiwi.com/airlines/${size}/${code}.png`}
          alt={`${code} airline logo`}
          className="w-full h-full object-contain p-1"
          onError={() => setFailed(true)}
        />
      ) : (
        <Plane className="text-blue-600" size={size * 0.55} />
      )}
    </div>
  );
}
export default function FlightTracking() {
  const [airports, setAirports] = useState([]);

  useEffect(() => {
    fetch("/airports.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load airports");
        return res.json();
      })
      .then((data) => setAirports(data))
      .catch((err) => console.error("Airport data error:", err));
  }, []);

  const [form, setForm] = useState({
    flightNumber: "",
    date: ""
  });

  const [airlineQuery, setAirlineQuery] = useState("");
  const [selectedAirline, setSelectedAirline] = useState(null);
  const [showAirlines, setShowAirlines] = useState(false);

  const [flight, setFlight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const filteredAirlines = useMemo(() => {
    const query = airlineQuery.trim().toLowerCase();

    if (!query) return AIRLINES;

    return AIRLINES.filter((airline) =>
      airline.name.toLowerCase().includes(query) ||
      airline.code.toLowerCase().includes(query)
    );
  }, [airlineQuery]);

  const selectAirline = (airline) => {
    setSelectedAirline(airline);
    setAirlineQuery(airline.name);
    setShowAirlines(false);
    setError("");
  };

  const handleAirlineChange = (value) => {
    setAirlineQuery(value);
    setSelectedAirline(null);
    setShowAirlines(true);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSearch = async (e) => {
    e.preventDefault();

    setError("");
    setFlight(null);

    // Also allow passengers to enter an IATA code directly.
    const typedCode = airlineQuery.trim().toUpperCase();

    const airline =
      selectedAirline ||
      AIRLINES.find((item) => item.code === typedCode);

    if (!airline) {
      setError("Please select an airline from the suggestions or enter a valid airline code.");
      return;
    }

    if (!form.flightNumber.trim() || !form.date) {
      setError("Please enter your flight number and departure date.");
      return;
    }

    setLoading(true);

    try {
      const params = new URLSearchParams({
        carrierCode: airline.code,
        flightNumber: form.flightNumber.trim(),
        date: form.date
      });

      const response = await fetch(
        `/api/flight-tracking/status?${params.toString()}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Unable to retrieve flight information."
        );
      }

      if (!result.flights?.length) {
        throw new Error("No matching flight was found.");
      }

      setFlight(result.flights[0]);

    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getAirportDetails = (airportValue) => {
    if (!airportValue) return null;

    const value = String(airportValue).trim();

    return airports.find(
      (airport) =>
        airport.iata?.toUpperCase() === value.toUpperCase() ||
        airport.airport?.toLowerCase() === value.toLowerCase()
    ) || null;
  };

  const departureAirport = getAirportDetails(flight?.departure?.airport);
  const arrivalAirport = getAirportDetails(flight?.arrival?.airport);
  const status = flight?.status || "Status unavailable";

  const statusColor = status.toLowerCase().includes("cancel")
    ? "bg-red-500/10 text-red-400 border-red-500/20"
    : status.toLowerCase().includes("delay")
    ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
    : status.toLowerCase().includes("land") ||
      status.toLowerCase().includes("arriv")
    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
    : "bg-blue-500/10 text-blue-400 border-blue-500/20";

  return (
    <main className="min-h-screen bg-[#07111f] text-white">

      {/* Background decoration */}
      <div className="absolute top-0 left-0 right-0 h-[450px] bg-gradient-to-b from-blue-950/60 via-blue-950/20 to-transparent pointer-events-none" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-20">

        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-blue-500/20 bg-blue-500/10 text-blue-300 text-sm mb-6">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            FLIGHT INFORMATION CENTER
          </div>

          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-700 flex items-center justify-center shadow-xl shadow-blue-900/40 rotate-[-5deg]">
              <Plane size={38} className="text-white rotate-[-5deg]" />
            </div>
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-5">
            Track Your
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
              Flight Live
            </span>
          </h1>

          <p className="text-slate-400 text-base md:text-lg leading-relaxed">
            Stay informed throughout your journey. Check departure,
            arrival and flight status information in one place.
          </p>
        </div>

        {/* Search card */}
        <div className="max-w-4xl mx-auto">

          <form
            onSubmit={handleSearch}
            className="bg-[#101e31] border border-slate-700/70 rounded-3xl p-5 md:p-9 shadow-2xl shadow-black/30"
          >

            <div className="flex items-center gap-3 mb-7">
              <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Search className="text-blue-400" size={22} />
              </div>

              <div>
                <h2 className="font-bold text-lg">Find your flight</h2>
                <p className="text-slate-500 text-sm">
                  Enter your flight details below
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

              {/* Airline selector */}
              <div className="relative">
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Airline
                </label>

                <div className="relative">
                  <Plane className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />

                  <input
                    type="text"
                    value={airlineQuery}
                    onChange={(e) => handleAirlineChange(e.target.value)}
                    onFocus={() => setShowAirlines(true)}
                    placeholder="Search airline..."
                    autoComplete="off"
                    className="w-full bg-[#071526] border border-slate-700 rounded-xl pl-11 pr-10 py-4 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowAirlines(!showAirlines)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                  >
                    <ChevronDown size={18} />
                  </button>
                </div>

                {selectedAirline && (
                  <div className="flex items-center gap-3 mt-3">
                    <AirlineLogo code={selectedAirline.code} size={38} />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {selectedAirline.name}
                      </p>
                      <p className="text-xs text-emerald-400">
                        Airline code: {selectedAirline.code}
                      </p>
                    </div>
                  </div>
               )}

                {showAirlines && (
                  <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-[#14243a] border border-slate-700 rounded-xl shadow-2xl max-h-64 overflow-y-auto">

                    {filteredAirlines.length > 0 ? (
                      <>
                        {["Nigeria", "International"].map((region) => {
                          const items = filteredAirlines.filter(
                            (airline) => airline.region === region
                          );

                          if (!items.length) return null;

                          return (
                            <div key={region}>
                              <p className="px-4 py-2 text-xs uppercase tracking-widest text-slate-500 font-bold bg-[#0d1a2b]">
                                {region} Airlines
                              </p>

                              {items.map((airline) => (
                                <button
                                  type="button"
                                  key={airline.code}
                                  onClick={() => selectAirline(airline)}
                                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-blue-500/10 transition"
                                >
                                  <div className="flex items-center gap-3">
                                    <AirlineLogo code={airline.code} size={36} />
                                    <span className="text-sm font-medium">
                                      {airline.name}
                                    </span>
                                  </div>

                                  <span className="text-xs text-blue-300 font-bold bg-blue-500/10 px-2 py-1 rounded-md">
                                    {airline.code}
                                  </span>
                                </button>
                              ))}
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <div className="p-4 text-sm text-slate-400">
                        No airline found. Try searching by airline code.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Flight number */}
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Flight Number
                </label>

                <div className="relative">
                  <Navigation className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />

                  <input
                    type="text"
                    name="flightNumber"
                    value={form.flightNumber}
                    onChange={handleChange}
                    placeholder="e.g. 7190"
                    className="w-full bg-[#071526] border border-slate-700 rounded-xl pl-11 pr-4 py-4 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition"
                  />
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Departure Date
                </label>

                <div className="relative">
                  <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" size={18} />

                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    className="w-full bg-[#071526] border border-slate-700 rounded-xl pl-11 pr-3 py-4 text-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition [color-scheme:dark]"
                  />
                </div>
              </div>

            </div>

            {error && (
              <div className="mt-5 flex items-start gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-300 text-sm">
                <AlertCircle size={19} className="shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-7 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 rounded-xl py-4 font-bold flex items-center justify-center gap-3 shadow-lg shadow-blue-900/30 transition-all duration-300 hover:-translate-y-0.5"
            >
              {loading ? (
                <>
                  <RefreshCw size={20} className="animate-spin" />
                  Retrieving Flight Information...
                </>
              ) : (
                <>
                  <Search size={20} />
                  Track My Flight
                  <ArrowRight size={19} />
                </>
              )}
            </button>

            <p className="text-center text-xs text-slate-500 mt-4">
              Select your airline by name. We'll automatically use its airline code.
            </p>

          </form>
        </div>

        {/* Flight results */}
        {flight && (
          <section className="max-w-4xl mx-auto mt-10">

            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-blue-400 text-xs font-bold tracking-widest uppercase mb-1">
                  Search Results
                </p>
                <h2 className="text-2xl font-bold">
                  Flight Details
                </h2>
              </div>

              <div className="w-11 h-11 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Plane className="text-blue-400" size={22} />
              </div>
            </div>

            <div className="bg-[#101e31] border border-slate-700/70 rounded-3xl overflow-hidden shadow-xl">

              {/* Result header */}
              <div className="p-5 md:p-7 border-b border-slate-700/70 flex flex-wrap items-center justify-between gap-4">

                <div>
                  <p className="text-slate-500 text-xs uppercase tracking-widest mb-2">
                    Flight Information
                  </p>

                  <div className="flex items-center gap-3">
  <AirlineLogo
    code={selectedAirline?.code || "P4"}
    size={52}
  />

  <div>
    <h3 className="text-xl md:text-2xl font-black">
      {flight.airline || selectedAirline?.name || "Airline"}
    </h3>

    <p className="text-sm text-blue-300 font-semibold">
      {flight.flightNumber}
    </p>
  </div>
</div>

                  <p className="text-slate-400 text-sm mt-1">
                    {flight.date || form.date}
                  </p>
                </div>

                <div className={`flex items-center gap-2 border px-4 py-2 rounded-full text-sm font-bold ${statusColor}`}>
                  <span className="w-2 h-2 rounded-full bg-current" />
                  {status}
                </div>

              </div>

              {/* Journey timeline */}
              <div className="p-5 md:p-8">

                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-6">

                  {/* Departure */}
                  <div>
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-3">
                      <PlaneTakeoff size={17} className="text-blue-400" />
                      Departure
                    </div>

                    <h3 className="text-3xl md:text-4xl font-black tracking-tight">
                      {departureAirport?.iata || flight.departure?.airport || "--"}
                    </h3>

                      {departureAirport && (
                      <div className="mt-2">
                        <p className="text-sm text-slate-300 font-medium">
                          {departureAirport.airport}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {departureAirport.city}
                          {departureAirport.country && `, ${departureAirport.country}`}
                         </p>
                       </div>
                      )}

                    <p className="text-slate-300 mt-3 text-sm">
                      {flight.departure?.scheduledTime || "--"}
                    </p>

                    <p className="text-slate-500 text-xs mt-1">
                      {flight.departure?.scheduledDate || flight.date || ""}
                    </p>
                  </div>

                  {/* Flight path */}
                  <div className="flex flex-col items-center min-w-[65px] md:min-w-[110px]">
                    <Plane size={23} className="text-blue-400 mb-3" />

                    <div className="w-full flex items-center">
                      <div className="h-[2px] flex-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
                      <div className="w-2 h-2 rounded-full bg-cyan-400" />
                    </div>

                    <p className="text-[10px] text-slate-500 mt-3 uppercase tracking-widest">
                      Flight Route
                    </p>
                  </div>

                  {/* Arrival */}
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-2 text-slate-400 text-sm mb-3">
                      Arrival
                      <PlaneLanding size={17} className="text-emerald-400" />
                    </div>

                    <h3 className="text-3xl md:text-4xl font-black tracking-tight">
                      {arrivalAirport?.iata || flight.arrival?.airport || "--"}
                    </h3>

                    {arrivalAirport && (
                      <div className="mt-2">
                        <p className="text-sm text-slate-300 font-medium">
                          {arrivalAirport.airport}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {arrivalAirport.city}
                          {arrivalAirport.country && `, ${arrivalAirport.country}`}
                        </p>
                      </div>
                    )}
                    <p className="text-slate-300 mt-3 text-sm">
                      {flight.arrival?.scheduledTime || "--"}
                    </p>

                    <p className="text-slate-500 text-xs mt-1">
                      {flight.arrival?.scheduledDate || flight.date || ""}
                    </p>
                  </div>

                </div>

                {/* Actual flight times */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-9">

                  <div className="bg-[#091729] rounded-2xl p-5 border border-slate-800">
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-3">
                      <PlaneTakeoff size={17} />
                      Actual Departure
                    </div>

                    <p className="text-xl font-bold text-emerald-400">
                      {flight.departure?.actualTakeoff || "Not available"}
                    </p>
                  </div>

                  <div className="bg-[#091729] rounded-2xl p-5 border border-slate-800">
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-3">
                      <PlaneLanding size={17} />
                      Actual Arrival
                    </div>

                    <p className="text-xl font-bold text-emerald-400">
                      {flight.arrival?.actualTouchdown || "Not available"}
                    </p>
                  </div>

                </div>

                {/* Last updated */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-7 pt-5 border-t border-slate-700/70">

                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <Clock3 size={16} />
                    Last updated
                  </div>

                  <p className="text-sm font-semibold text-slate-300">
                    {flight.lastUpdated || "Not available"}
                  </p>

                </div>

              </div>
            </div>
          </section>
        )}

        {/* Information footer */}
        <div className="max-w-4xl mx-auto mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">

          <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
            <CheckCircle2 className="text-emerald-400 mb-3" size={23} />
            <h3 className="font-bold mb-1">Flight Status</h3>
            <p className="text-slate-500 text-sm">
              Check available departure and arrival updates.
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
            <MapPin className="text-blue-400 mb-3" size={23} />
            <h3 className="font-bold mb-1">Flight Information</h3>
            <p className="text-slate-500 text-sm">
              View the departure and arrival airports.
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
            <Clock3 className="text-cyan-400 mb-3" size={23} />
            <h3 className="font-bold mb-1">Latest Updates</h3>
            <p className="text-slate-500 text-sm">
              See the latest update provided by the tracking service.
            </p>
          </div>

        </div>

        <p className="text-center text-xs text-slate-600 mt-10">
          Flight information is subject to availability and updates from the tracking provider.
        </p>

      </div>

      {/* Close airline dropdown when clicking outside is intentionally
          left to the user selecting an airline or submitting the form. */}
    </main>
  );
}