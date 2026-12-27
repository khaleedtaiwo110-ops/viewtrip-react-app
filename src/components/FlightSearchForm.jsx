
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight,
  Calendar,
  Users,
  Briefcase,
  MapPin,
  Search,
  ChevronDown,
  Plus,
  Trash2,
  Sparkles,
  Plane
} from "lucide-react";

export default function FlightSearchForm({
  tripType,
  setTripType,
  origin,
  setOrigin,
  destination,
  setDestination,
  date,
  setDate,
  returnDate,
  setReturnDate,
  travelClass,
  setTravelClass,
  adults,
  setAdults,
  children,
  setChildren,
  infants,
  setInfants,
  showPaxDropdown,
  setShowPaxDropdown,
  setActiveModal,
  selectedOriginName,
  selectedDestName,
  setSelectedOriginName,
  setSelectedDestName,
  handleSearch,
  loading,
  legs = [],
  setLegs = () => {},
  flexibleDates = false,
  setFlexibleDates = () => {}
}) {
  const totalPassengersCount = adults + children + infants;
  const today = new Date().toISOString().split("T")[0];

  const fieldClass =
    "min-w-0 rounded-xl border border-white/20 bg-white/10 px-3 py-3 transition hover:border-orange-400/70 focus-within:border-orange-400";

  const labelClass =
    "block text-[9px] font-bold text-white/55 uppercase tracking-widest mb-1.5";

  const inputClass =
    "w-full min-w-0 bg-transparent text-white text-sm font-semibold outline-none placeholder:text-white/50";

  const updateLeg = (index, field, value) => {
    setLegs(prev =>
      prev.map((leg, i) =>
        i === index ? { ...leg, [field]: value } : leg
      )
    );
  };

  const addLeg = () => {
    if (legs.length >= 5) return;

    const previous = legs[legs.length - 1];

    setLegs([
      ...legs,
      {
        origin: previous?.destination || "",
        destination: "",
        date: previous?.date || ""
      }
    ]);
  };

  const removeLeg = index => {
    setLegs(prev => prev.filter((_, i) => i !== index));
  };

  const changeTripType = type => {
    setTripType(type);

    if (type === "multicity") {
      setLegs([
        {
          origin: origin || "",
          destination: destination || "",
          date: date || ""
        },
        {
          origin: destination || "",
          destination: "",
          date: ""
        }
      ]);
    }
  };

  return (
    <div className="relative w-full rounded-2xl bg-gray-950/75 backdrop-blur-2xl border border-white/20 shadow-2xl">

      <form onSubmit={handleSearch} className="p-3 sm:p-4 md:p-5 space-y-5">

        {/* TOP CONTROLS */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              Find your next flight
            </h2>
            <p className="text-xs text-white/50 mt-1">
              Search flights from destinations around the world.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap bg-white/10 border border-white/10 p-1 rounded-xl">
              {[
                ["oneway", "One Way"],
                ["return", "Round Trip"],
                ["multicity", "Multi City"]
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeTripType(value)}
                  className={`px-3 py-2 text-xs font-bold rounded-lg transition ${
                    tripType === value
                      ? "bg-orange-500 text-white shadow-lg"
                      : "text-white/65 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* PASSENGERS AND CLASS */}
        <div className="flex flex-wrap items-center gap-3">

          <div className="relative">

            <button
              type="button"
              onClick={() => setShowPaxDropdown(!showPaxDropdown)}
              className="flex items-center gap-2 px-3 py-3 rounded-xl bg-white/10 border border-white/20 text-xs font-bold text-white hover:border-orange-400/70 transition"
            >
              <Users className="w-4 h-4 text-orange-400" />
              {totalPassengersCount} Traveler{totalPassengersCount !== 1 ? "s" : ""}
              <ChevronDown className="w-3.5 h-3.5 text-white/60" />
            </button>

            <AnimatePresence>
              {showPaxDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setShowPaxDropdown(false)}
                  />

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute left-0 top-full mt-2 bg-gray-950 border border-white/20 rounded-2xl shadow-2xl p-5 w-72 z-40 space-y-5"
                  >
                    {[
                      ["Adults", "Age 12+", adults, setAdults, 1],
                      ["Children", "Age 2–11", children, setChildren, 0],
                      ["Infants", "Under 2", infants, setInfants, 0]
                    ].map(([label, description, value, setter, minimum]) => (
                      <div key={label} className="flex justify-between items-center">
                        <div>
                          <p className="text-sm font-bold text-white">{label}</p>
                          <p className="text-xs text-white/45">{description}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={value <= minimum}
                            onClick={() => setter(Math.max(minimum, value - 1))}
                            className="w-8 h-8 rounded-lg bg-white/10 text-white font-bold disabled:opacity-30 hover:bg-white/20"
                          >
                            −
                          </button>

                          <span className="font-black text-white w-4 text-center">
                            {value}
                          </span>

                          <button
                            type="button"
                            disabled={totalPassengersCount >= 9}
                            onClick={() => setter(value + 1)}
                            className="w-8 h-8 rounded-lg bg-white/10 text-white font-bold disabled:opacity-30 hover:bg-white/20"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => setShowPaxDropdown(false)}
                      className="w-full py-2.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs transition"
                    >
                      Apply
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-2 px-3 py-3 rounded-xl bg-white/10 border border-white/20">
            <Briefcase className="w-4 h-4 text-orange-400" />
            <select
              value={travelClass}
              onChange={e => setTravelClass(e.target.value)}
              className="bg-transparent text-xs font-bold text-white outline-none"
            >
              <option className="bg-gray-950" value="ECONOMY">Economy</option>
              <option className="bg-gray-950" value="PREMIUM_ECONOMY">Premium Economy</option>
              <option className="bg-gray-950" value="BUSINESS">Business Class</option>
              <option className="bg-gray-950" value="FIRST">First Class</option>
            </select>
          </div>

        </div>

        {/* ONE WAY / RETURN SEARCH */}
        {tripType !== "multicity" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 items-stretch">

            {/* ORIGIN */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveModal("origin")}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveModal("origin");
                }
              }}
              className={`${fieldClass} cursor-pointer lg:col-span-3`}
            >
              <label className={labelClass}>From</label>
              <div className="flex items-center gap-3">
                <MapPin className="text-orange-400 w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-black text-white">
                    {origin || "Select Airport"}
                  </p>
                  <p className="text-xs text-white/45 truncate">
                    {selectedOriginName || "Departure airport"}
                  </p>
                </div>
              </div>
            </div>

            {/* SWAP */}
            <div className="hidden lg:flex justify-center items-center lg:col-span-1">
              <button
                type="button"
                onClick={() => {
                  const oldOrigin = origin;
                  const oldName = selectedOriginName;

                  setOrigin(destination);
                  setSelectedOriginName(selectedDestName);
                  setDestination(oldOrigin);
                  setSelectedDestName(oldName);
                }}
                className="w-10 h-10 rounded-full bg-white/10 border border-white/20 text-orange-400 hover:bg-orange-500 hover:text-white transition"
              >
                <ArrowLeftRight className="w-4 h-4 mx-auto" />
              </button>
            </div>

            {/* DESTINATION */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveModal("destination")}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveModal("destination");
                }
              }}
              className={`${fieldClass} cursor-pointer lg:col-span-3`}
            >
              <label className={labelClass}>To</label>
              <div className="flex items-center gap-3">
                <MapPin className="text-orange-400 w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-lg sm:text-xl font-black text-white">
                    {destination || "Select Airport"}
                  </p>
                  <p className="text-xs text-white/45 truncate">
                    {selectedDestName || "Arrival airport"}
                  </p>
                </div>
              </div>
            </div>

            {/* DEPARTURE DATE */}
            <div className={`${fieldClass} lg:col-span-2`}>
              <label className={labelClass}>Departure</label>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-orange-400 shrink-0" />
                <input
                  type="date"
                  required
                  min={today}
                  value={date}
                  onChange={e => {
                    const nextDate = e.target.value;
                    setDate(nextDate);

                    if (returnDate && returnDate < nextDate) {
                      setReturnDate("");
                    }
                  }}
                  className={inputClass}
                />
              </div>
            </div>

            {/* RETURN DATE */}
            {tripType === "return" && (
              <div className={`${fieldClass} lg:col-span-3`}>
                <label className={labelClass}>Return</label>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-orange-400 shrink-0" />
                  <input
                    type="date"
                    required
                    min={date || today}
                    value={returnDate}
                    onChange={e => setReturnDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

          </div>
        )}

        {/* MULTI-CITY SEARCH */}
        {tripType === "multicity" && (
          <div className="space-y-4">

            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-white">Your flight itinerary</h3>
                <p className="text-xs text-white/45 mt-1">
                  Add up to five flight legs.
                </p>
              </div>

              <span className="text-xs font-bold text-orange-400">
                {legs.length}/5 legs
              </span>
            </div>

            {legs.map((leg, index) => (
              <div
                key={index}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 sm:p-4 rounded-2xl bg-white/5 border border-white/15"
              >
                <div className="md:col-span-1 flex items-center">
                  <span className="w-8 h-8 flex items-center justify-center rounded-full bg-orange-500/15 border border-orange-400/30 text-orange-400 font-black text-xs">
                    {index + 1}
                  </span>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveModal(`leg-origin-${index}`)}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveModal(`leg-origin-${index}`);
                    }
                  }}
                  className="md:col-span-3 p-3 rounded-xl bg-white/10 border border-white/15 cursor-pointer hover:border-orange-400/70"
                >
                  <label className={labelClass}>From</label>
                  <p className="font-black text-white mt-1">
                    {leg.origin || "Select airport"}
                  </p>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveModal(`leg-destination-${index}`)}
                  onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveModal(`leg-destination-${index}`);
                    }
                  }}
                  className="md:col-span-3 p-3 rounded-xl bg-white/10 border border-white/15 cursor-pointer hover:border-orange-400/70"
                >
                  <label className={labelClass}>To</label>
                  <p className="font-black text-white mt-1">
                    {leg.destination || "Select airport"}
                  </p>
                </div>

                <div className="md:col-span-3 p-3 rounded-xl bg-white/10 border border-white/15">
                  <label className={labelClass}>Departure date</label>
                  <input
                    type="date"
                    min={index === 0 ? today : legs[index - 1]?.date || today}
                    required
                    value={leg.date}
                    onChange={e => updateLeg(index, "date", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="md:col-span-2 flex items-center justify-end">
                  {legs.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeLeg(index)}
                      className="p-3 rounded-xl text-red-400 hover:bg-red-500/10 transition"
                      title="Remove leg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            <button
              type="button"
              disabled={legs.length >= 5}
              onClick={addLeg}
              className="flex items-center gap-2 text-sm font-bold text-orange-400 hover:text-orange-300 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" />
              Add another flight
            </button>

          </div>
        )}

        {/* FLEXIBLE DATES */}
        {tripType !== "multicity" && (
          <label className="flex items-center gap-3 cursor-pointer w-fit group">
            <input
              type="checkbox"
              checked={flexibleDates}
              onChange={e => setFlexibleDates(e.target.checked)}
              className="w-4 h-4 accent-orange-500"
            />
            <Sparkles className="w-4 h-4 text-orange-400" />
            <span className="text-xs font-bold text-white/75 group-hover:text-white">
              My dates are flexible
            </span>
            <span className="text-[10px] text-white/40">±3 days</span>
          </label>
        )}

        {/* SEARCH BUTTON */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/15">

          <p className="text-xs text-white/50">
            <Plane className="inline w-4 h-4 mr-1 text-orange-400" />
            Search available flights with ViewTrip.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-black text-sm shadow-lg shadow-orange-500/20 flex items-center justify-center gap-3 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Search className="w-4 h-4" />
            {loading ? "Searching flights..." : "Search Flights"}
          </button>

        </div>

      </form>
    </div>
  );
}
