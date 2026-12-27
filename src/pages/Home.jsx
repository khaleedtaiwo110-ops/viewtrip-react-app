
import React, { useState } from "react";
import API_URL from "../config/api";
import {
  Plane,
  BedDouble,
  ArrowLeftRight,
  Calendar,
  User,
  ShieldCheck,
  Headphones,
  Compass,
  Briefcase,
  FileText,
  ChevronDown,
  MapPin,
  Search,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import HomeTrendingHotels from "../componentss/HomeTrendingHotels";
import Tours from "./Tours";
import { useNavigate } from "react-router-dom";
import AirplaneLoader from "../componentss/AirplaneLoader";
import { AirportSelector } from "./AirportSelector";
import AdventureActivities from "./AdventureActivities";
import WhyBookWithUs from "./WhyBookWithUs";
import FloatingTravelAssistant from "../components/FloatingTravelAssistant";

export default function Home() {
  const navigate = useNavigate();

  const [tab, setTab] = useState("flights");
  const [tripType, setTripType] = useState("round");
  const [loading, setLoading] = useState(false);
  const [showHomePaxDropdown, setShowHomePaxDropdown] = useState(false);

  const [flightForm, setFlightForm] = useState({
    origin: "",
    destination: "",
    date: "",
    returnDate: "",
    passengers: {
      adults: 1,
      children: 0,
      infants: 0,
    },
    travelClass: "ECONOMY",
    originLabel: "",
    destinationLabel: "",
  });

  // MULTI-CITY FLIGHT LEGS
  const [multiCityLegs, setMultiCityLegs] = useState([
    { origin: "", destination: "", date: "" },
    { origin: "", destination: "", date: "" },
  ]);

  const [hotelForm, setHotelForm] = useState({
    destination: "",
    checkInDate: "",
    checkOutDate: "",
    guests: 1,
    rooms: 1,
  });

  const totalPassengers =
    flightForm.passengers.adults +
    flightForm.passengers.children +
    flightForm.passengers.infants;

  const today = new Date().toISOString().split("T")[0];

  // ==========================================
  // PASSENGERS
  // ==========================================

  const updatePassenger = (type, amount) => {
    setFlightForm((prev) => ({
      ...prev,
      passengers: {
        ...prev.passengers,
        [type]: Math.max(
          type === "adults" ? 1 : 0,
          prev.passengers[type] + amount
        ),
      },
    }));
  };

  // ==========================================
  // MULTI-CITY FUNCTIONS
  // ==========================================

  const updateMultiCityLeg = (index, field, value) => {
    setMultiCityLegs((prev) =>
      prev.map((leg, i) =>
        i === index
          ? { ...leg, [field]: value }
          : leg
      )
    );
  };

  const addMultiCityLeg = () => {
    if (multiCityLegs.length >= 6) return;

    setMultiCityLegs((prev) => {
      const lastLeg = prev[prev.length - 1];

      return [
        ...prev,
        {
          origin: lastLeg.destination || "",
          destination: "",
          date: lastLeg.date || "",
        },
      ];
    });
  };

  const removeMultiCityLeg = (index) => {
    if (multiCityLegs.length <= 2) return;

    setMultiCityLegs((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // ==========================================
  // SWAP AIRPORTS
  // ==========================================

  const handleSwapAirports = () => {
    setFlightForm((prev) => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
      originLabel: prev.destinationLabel,
      destinationLabel: prev.originLabel,
    }));
  };

  // ==========================================
  // FLIGHT SEARCH
  // ==========================================

  const handleFlightSearch = () => {
    const { passengers, travelClass } = flightForm;

    if (tripType === "multicity") {
      if (multiCityLegs.length < 2 || multiCityLegs.length > 6) {
        alert("Multi-city requires between 2 and 6 flight legs.");
        return;
      }

      for (let i = 0; i < multiCityLegs.length; i++) {
        const leg = multiCityLegs[i];

        if (!leg.origin || !leg.destination || !leg.date) {
          alert(`Please complete all fields for flight ${i + 1}.`);
          return;
        }

        if (
          !/^[A-Z]{3}$/i.test(leg.origin) ||
          !/^[A-Z]{3}$/i.test(leg.destination)
        ) {
          alert(`Please select valid airports for flight ${i + 1}.`);
          return;
        }

        if (leg.origin.toUpperCase() === leg.destination.toUpperCase()) {
          alert(`Flight ${i + 1} cannot have the same departure and arrival airport.`);
          return;
        }

        if (leg.date < today) {
          alert(`Flight ${i + 1} cannot have a past departure date.`);
          return;
        }

        if (i > 0) {
          const previousLeg = multiCityLegs[i - 1];

          if (
            leg.origin.toUpperCase() !==
            previousLeg.destination.toUpperCase()
          ) {
            alert(
              `Flight ${i + 1} must depart from the previous flight's arrival airport.`
            );
            return;
          }

          if (leg.date < previousLeg.date) {
            alert(`Flight ${i + 1} cannot be earlier than the previous flight.`);
            return;
          }
        }
      }

      navigate("/flight-offers", {
        state: {
          tripType: "multicity",
          legs: multiCityLegs.map((leg) => ({
            origin: leg.origin.toUpperCase().trim(),
            destination: leg.destination.toUpperCase().trim(),
            date: leg.date,
          })),
          adults: passengers.adults,
          children: passengers.children,
          infants: passengers.infants,
          travelClass,
        },
      });

      return;
    }

    const {
      origin,
      destination,
      date,
      returnDate,
    } = flightForm;

    if (!origin || !destination || !date) {
      alert("Please fill in all flight fields.");
      return;
    }

    if (origin === destination) {
      alert("Departure and arrival airports cannot be the same.");
      return;
    }

    if (date < today) {
      alert("Departure date cannot be in the past.");
      return;
    }

    if (tripType === "round") {
      if (!returnDate) {
        alert("Please select a return date.");
        return;
      }

      if (returnDate <= date) {
        alert("Return date must be after departure date.");
        return;
      }
    }

    navigate("/flight-offers", {
      state: {
        origin,
        destination,
        date,
        returnDate: tripType === "round" ? returnDate : undefined,
        adults: passengers.adults,
        children: passengers.children,
        infants: passengers.infants,
        travelClass,
        tripType: tripType === "round" ? "return" : "oneway",
      },
    });
  };

  // ==========================================
  // HOTEL SEARCH
  // ==========================================

  const handleHotelSearch = async () => {
    const { destination, checkInDate, checkOutDate, guests } = hotelForm;

    if (!destination || !checkInDate || !checkOutDate) {
      alert("Please fill in all hotel fields.");
      return;
    }

    if (checkInDate < today) {
      alert("Check-in date cannot be in the past.");
      return;
    }

    if (checkOutDate <= checkInDate) {
      alert("Check-out date must be after check-in date.");
      return;
    }

    setLoading(true);

    try {
      const params = new URLSearchParams({
        cityCode: destination.slice(0, 3).toUpperCase(),
        checkInDate,
        checkOutDate,
        adults: guests,
      });

      const res = await fetch(`${API_URL}/api/hotels?${params}`);

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();

      const hotelsWithPrices = (data.data || []).map((h) => ({
        ...h,
        price: h.offers?.[0]?.price?.total || "N/A",
        images: h.hotel?.images || ["/images/default-hotel.jpg"],
        rating: h.hotel?.rating || null,
      }));

      navigate("/Trendinghotels", {
        state: {
          destination,
          checkInDate,
          checkOutDate,
          guests,
          rooms: hotelForm.rooms,
          results: hotelsWithPrices,
        },
      });
    } catch (e) {
      console.error("Hotel search error:", e);
      alert("Hotel search failed. Check your city code or backend API.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // STYLES
  // ==========================================

  const inputClass =
    "w-full min-w-0 bg-transparent text-white text-sm font-semibold outline-none placeholder:text-white/50";

  const fieldClass =
    "min-w-0 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 transition hover:border-orange-400/70 focus-within:border-orange-400";

  const labelClass =
    "block text-[9px] font-bold text-white/55 uppercase tracking-widest mb-1.5";

  const tabClass = (active) =>
    `flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
      active
        ? "bg-orange-500 text-white shadow-lg shadow-orange-950/30"
        : "text-white/75 hover:bg-white/10 hover:text-white"
    }`;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <>
      {loading && <AirplaneLoader />}

      <div className="flex flex-col w-full">

        {/* HERO */}

        <section className="relative isolate w-full min-h-[760px] lg:min-h-[100svh] flex flex-col justify-center overflow-hidden bg-gray-950 text-white">

          {/* BACKGROUND */}

          <div
            className="absolute inset-0 -z-20 bg-cover bg-center"
            style={{
              backgroundImage: "url('/images/viewtrip.jfif')",
              backgroundPosition: "center 45%",
            }}
          />

          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/45 via-black/40 to-black/75" />
          <div className="absolute inset-0 -z-10 bg-black/15" />

          {/* HERO CONTENT */}

          <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-8 lg:pt-24 lg:pb-7">

            {/* HEADLINE */}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="text-center max-w-4xl mx-auto mb-5"
            >
              <div className="inline-flex items-center gap-2 border border-white/25 bg-black/25 backdrop-blur-md rounded-full px-3.5 py-1.5 mb-3 text-[11px] sm:text-xs text-white/90">
                <Plane size={14} className="text-orange-400" />
                Discover more. Travel better.
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                The World Is{" "}
                <span className="text-orange-400">Closer</span>{" "}
                To You
              </h1>

              <p className="text-white/85 text-xs sm:text-sm md:text-base max-w-xl mx-auto mt-2.5 leading-relaxed">
                Flights, hotels and unforgettable experiences.
                Your next journey starts with ViewTrip.
              </p>
            </motion.div>

            {/* TRUST INDICATORS */}

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.6 }}
              className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mb-5"
            >
              {[
                { icon: <Plane size={15} />, title: "Flight Booking" },
                { icon: <Headphones size={15} />, title: "Human Support" },
                { icon: <ShieldCheck size={15} />, title: "IATA Accredited" },
              ].map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 bg-black/30 backdrop-blur-md border border-white/15 rounded-full px-3 py-2"
                >
                  <span className="text-orange-400">{item.icon}</span>
                  <span className="text-[10px] sm:text-xs font-semibold text-white/90">
                    {item.title}
                  </span>
                </div>
              ))}
            </motion.div>

            {/* CATEGORY TABS */}

            <div className="flex justify-center mb-3">
              <div className="flex items-center gap-1 p-1 rounded-full bg-black/55 backdrop-blur-xl border border-white/20 shadow-xl">

                <button
                  onClick={() => setTab("flights")}
                  className={tabClass(tab === "flights")}
                >
                  <Plane size={15} />
                  Flights
                </button>

                <button
                  onClick={() => setTab("hotels")}
                  className={tabClass(tab === "hotels")}
                >
                  <BedDouble size={15} />
                  Hotels
                </button>

                <button
                  onClick={() => navigate("/tours")}
                  className={tabClass(false)}
                >
                  <Compass size={15} />
                  Tours
                </button>

              </div>
            </div>

            {/* SEARCH PANEL */}

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="w-full max-w-6xl mx-auto bg-gray-950/75 backdrop-blur-2xl border border-white/20 rounded-2xl p-3 sm:p-4 md:p-5 shadow-2xl"
            >

              {tab === "flights" ? (

                <div className="space-y-3">

                  {/* TRIP TYPE */}

                  <div className="flex items-center justify-between gap-3 flex-wrap">

                    <div className="flex flex-wrap gap-1 p-1 rounded-full bg-white/10 border border-white/10">

                      {[
                        { id: "oneway", label: "One-way" },
                        { id: "round", label: "Return trip" },
                        { id: "multicity", label: "Multi-city" },
                      ].map((type) => (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => setTripType(type.id)}
                          className={`px-3 sm:px-4 py-2 rounded-full text-[11px] font-bold transition ${
                            tripType === type.id
                              ? "bg-orange-500 text-white"
                              : "text-white/70 hover:text-white"
                          }`}
                        >
                          {type.label}
                        </button>
                      ))}

                    </div>

                    <span className="hidden sm:block text-[11px] text-white/50">
                      Where would you like to go?
                    </span>

                  </div>

                  {/* FLIGHT SEARCH GRID */}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-2.5">

                    {/* MULTI-CITY OR NORMAL AIRPORTS */}

                    {tripType === "multicity" ? (

                      <div className="lg:col-span-9 space-y-3">

                        {multiCityLegs.map((leg, index) => (

                          <div
                            key={index}
                            className="relative grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl border border-white/15 bg-white/5"
                          >

                            <div className="sm:col-span-3 flex items-center justify-between">

                              <span className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400">
                                <Plane size={12} className="inline mr-1" />
                                Flight {index + 1}
                              </span>

                              {multiCityLegs.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeMultiCityLeg(index)}
                                  className="flex items-center gap-1 text-red-400 hover:text-red-300 text-xs font-bold"
                                >
                                  <X size={13} />
                                  Remove
                                </button>
                              )}

                            </div>

                            {/* FROM */}

                            <div className={fieldClass}>
                              <label className={labelClass}>From</label>

                              <AirportSelector
                                label="DEPARTURE"
                                value={leg.origin}
                                placeholder="Select city"
                                onChange={(iata) =>
                                  updateMultiCityLeg(index, "origin", iata)
                                }
                                airportsUrl="/airports.json"
                              />
                            </div>

                            {/* TO */}

                            <div className={fieldClass}>
                              <label className={labelClass}>To</label>

                              <AirportSelector
                                label="ARRIVAL"
                                value={leg.destination}
                                placeholder="Select city"
                                onChange={(iata) =>
                                  updateMultiCityLeg(index, "destination", iata)
                                }
                                airportsUrl="/airports.json"
                              />
                            </div>

                            {/* DATE */}

                            <div className={fieldClass}>
                              <label className={labelClass}>
                                Departure date
                              </label>

                              <div className="flex items-center gap-2">
                                <Calendar
                                  size={15}
                                  className="text-orange-400 shrink-0"
                                />

                                <input
                                  type="date"
                                  value={leg.date}
                                  min={
                                    index > 0
                                      ? multiCityLegs[index - 1].date || today
                                      : today
                                  }
                                  onChange={(e) =>
                                    updateMultiCityLeg(
                                      index,
                                      "date",
                                      e.target.value
                                    )
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>

                          </div>

                        ))}

                        {/* ADD CITY */}

                        {multiCityLegs.length < 6 && (
                          <button
                            type="button"
                            onClick={addMultiCityLeg}
                            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-dashed border-orange-400/50 text-orange-400 hover:bg-orange-500/10 hover:border-orange-400 transition text-xs font-extrabold"
                          >
                            <Plus size={15} />
                            Add Another City
                          </button>
                        )}

                        <p className="text-[10px] text-white/45">
                          Add between 2 and 6 flight segments. Each flight
                          must connect to the previous destination.
                        </p>

                      </div>

                    ) : (

                      <>

                        {/* NORMAL AIRPORT SELECTORS */}

                        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative">

                          <div className={fieldClass}>
                            <label className={labelClass}>From</label>

                            <AirportSelector
                              label="DEPARTURE"
                              value={flightForm.origin}
                              placeholder="Select city"
                              onChange={(iata, labelText) =>
                                setFlightForm((prev) => ({
                                  ...prev,
                                  origin: iata,
                                  originLabel: labelText,
                                }))
                              }
                              airportsUrl="/airports.json"
                            />

                            <p className="text-[9px] text-white/45 mt-1 truncate">
                              {flightForm.originLabel || "Departure airport"}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={handleSwapAirports}
                            title="Swap airports"
                            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-orange-500 border-[3px] border-gray-950 text-white flex items-center justify-center shadow-lg hover:bg-orange-600 transition"
                          >
                            <ArrowLeftRight size={13} />
                          </button>

                          <div className={fieldClass}>
                            <label className={labelClass}>To</label>

                            <AirportSelector
                              label="ARRIVAL"
                              value={flightForm.destination}
                              placeholder="Select city"
                              onChange={(iata, labelText) =>
                                setFlightForm((prev) => ({
                                  ...prev,
                                  destination: iata,
                                  destinationLabel: labelText,
                                }))
                              }
                              airportsUrl="/airports.json"
                            />

                            <p className="text-[9px] text-white/45 mt-1 truncate">
                              {flightForm.destinationLabel || "Arrival airport"}
                            </p>
                          </div>

                        </div>

                        {/* NORMAL DATES */}

                        <div
                          className={`lg:col-span-4 grid ${
                            tripType === "round"
                              ? "grid-cols-2"
                              : "grid-cols-1"
                          } gap-2.5`}
                        >

                          <div className={fieldClass}>
                            <label className={labelClass}>Departure</label>

                            <div className="flex items-center gap-2">
                              <Calendar
                                size={15}
                                className="text-orange-400 shrink-0"
                              />

                              <input
                                type="date"
                                value={flightForm.date}
                                min={today}
                                onChange={(e) =>
                                  setFlightForm((prev) => ({
                                    ...prev,
                                    date: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                          </div>

                          {tripType === "round" && (
                            <div className={fieldClass}>
                              <label className={labelClass}>Return</label>

                              <div className="flex items-center gap-2">
                                <Calendar
                                  size={15}
                                  className="text-orange-400 shrink-0"
                                />

                                <input
                                  type="date"
                                  value={flightForm.returnDate}
                                  min={flightForm.date || today}
                                  onChange={(e) =>
                                    setFlightForm((prev) => ({
                                      ...prev,
                                      returnDate: e.target.value,
                                    }))
                                  }
                                  className={inputClass}
                                />
                              </div>
                            </div>
                          )}

                        </div>

                      </>

                    )}

                    {/* PASSENGERS */}

                    <div className={`lg:col-span-3 ${fieldClass} relative`}>

                      <label className={labelClass}>Passengers</label>

                      <button
                        type="button"
                        onClick={() =>
                          setShowHomePaxDropdown(!showHomePaxDropdown)
                        }
                        className="w-full flex items-center justify-between min-h-[23px]"
                      >

                        <div className="flex items-center gap-2">
                          <User size={15} className="text-orange-400" />

                          <span className="text-xs font-bold text-white">
                            {totalPassengers}{" "}
                            {totalPassengers === 1
                              ? "Passenger"
                              : "Passengers"}
                          </span>
                        </div>

                        <ChevronDown size={15} className="text-white/60" />

                      </button>

                      <AnimatePresence>

                        {showHomePaxDropdown && (

                          <>
                            <div
                              className="fixed inset-0 z-20"
                              onClick={() =>
                                setShowHomePaxDropdown(false)
                              }
                            />

                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute right-0 top-full mt-2 w-72 bg-gray-950 border border-white/20 rounded-2xl shadow-2xl p-4 z-30 text-white space-y-4"
                            >

                              {[
                                {
                                  key: "adults",
                                  label: "Adults",
                                  age: "12+ years",
                                },
                                {
                                  key: "children",
                                  label: "Children",
                                  age: "2–11 years",
                                },
                                {
                                  key: "infants",
                                  label: "Infants",
                                  age: "Under 2 years",
                                },
                              ].map((person) => (

                                <div
                                  key={person.key}
                                  className="flex justify-between items-center"
                                >

                                  <div>
                                    <p className="text-sm font-bold">
                                      {person.label}
                                    </p>

                                    <p className="text-[11px] text-white/50">
                                      {person.age}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-3">

                                    <button
                                      type="button"
                                      disabled={
                                        flightForm.passengers[person.key] <=
                                        (person.key === "adults" ? 1 : 0)
                                      }
                                      onClick={() =>
                                        updatePassenger(person.key, -1)
                                      }
                                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center"
                                    >
                                      <Minus size={14} />
                                    </button>

                                    <span className="w-4 text-center font-bold">
                                      {flightForm.passengers[person.key]}
                                    </span>

                                    <button
                                      type="button"
                                      disabled={totalPassengers >= 9}
                                      onClick={() =>
                                        updatePassenger(person.key, 1)
                                      }
                                      className="w-8 h-8 rounded-full bg-orange-500 hover:bg-orange-600 disabled:opacity-30 flex items-center justify-center"
                                    >
                                      <Plus size={14} />
                                    </button>

                                  </div>

                                </div>

                              ))}

                              <button
                                type="button"
                                onClick={() => setShowHomePaxDropdown(false)}
                                className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-xl text-sm font-bold"
                              >
                                Apply
                              </button>

                            </motion.div>
                          </>

                        )}

                      </AnimatePresence>

                    </div>

                  </div>

                  {/* CLASS AND SEARCH BUTTON */}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">

                    <div className="flex items-center gap-3 border border-white/20 rounded-xl px-3 py-2.5 bg-white/5">

                      <span className="text-[10px] font-bold text-white/50">
                        CLASS
                      </span>

                      <select
                        value={flightForm.travelClass}
                        onChange={(e) =>
                          setFlightForm((prev) => ({
                            ...prev,
                            travelClass: e.target.value,
                          }))
                        }
                        className="bg-transparent text-white text-xs font-semibold outline-none cursor-pointer"
                      >
                        <option className="text-gray-900" value="ECONOMY">
                          Economy
                        </option>
                        <option className="text-gray-900" value="PREMIUM_ECONOMY">
                          Premium Economy
                        </option>
                        <option className="text-gray-900" value="BUSINESS">
                          Business
                        </option>
                        <option className="text-gray-900" value="FIRST">
                          First Class
                        </option>
                      </select>

                    </div>

                    <button
                      type="button"
                      onClick={handleFlightSearch}
                      className="flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-extrabold px-8 py-3 rounded-xl shadow-lg shadow-orange-950/30 transition-all active:scale-[0.98]"
                    >
                      <Search size={17} />
                      Search Flights
                    </button>

                  </div>

                </div>

              ) : (

                /* HOTEL SEARCH */

                <div className="space-y-3">

                  <div className="flex items-center justify-between">

                    <div>
                      <h2 className="text-base font-bold text-white">
                        Find your perfect stay
                      </h2>

                      <p className="text-[11px] text-white/50 mt-0.5">
                        Discover hotels around the world.
                      </p>
                    </div>

                    <BedDouble className="text-orange-400" size={23} />

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-2.5">

                    {/* DESTINATION */}

                    <div className={`lg:col-span-4 ${fieldClass}`}>
                      <label className={labelClass}>Destination</label>

                      <div className="flex items-center gap-2">
                        <MapPin size={15} className="text-orange-400 shrink-0" />

                        <input
                          placeholder="City (e.g. Dubai)"
                          value={hotelForm.destination}
                          onChange={(e) =>
                            setHotelForm((prev) => ({
                              ...prev,
                              destination: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {/* HOTEL DATES */}

                    <div className="lg:col-span-4 grid grid-cols-2 gap-2.5">

                      <div className={fieldClass}>
                        <label className={labelClass}>Check-in</label>

                        <div className="flex items-center gap-2">
                          <Calendar size={15} className="text-orange-400 shrink-0" />

                          <input
                            type="date"
                            value={hotelForm.checkInDate}
                            min={today}
                            onChange={(e) =>
                              setHotelForm((prev) => ({
                                ...prev,
                                checkInDate: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className={fieldClass}>
                        <label className={labelClass}>Check-out</label>

                        <div className="flex items-center gap-2">
                          <Calendar size={15} className="text-orange-400 shrink-0" />

                          <input
                            type="date"
                            value={hotelForm.checkOutDate}
                            min={hotelForm.checkInDate || today}
                            onChange={(e) =>
                              setHotelForm((prev) => ({
                                ...prev,
                                checkOutDate: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                    </div>

                    {/* GUESTS AND ROOMS */}

                    <div className="lg:col-span-4 grid grid-cols-2 gap-2.5">

                      <div className={fieldClass}>
                        <label className={labelClass}>Guests</label>

                        <select
                          value={hotelForm.guests}
                          onChange={(e) =>
                            setHotelForm((prev) => ({
                              ...prev,
                              guests: Number(e.target.value),
                            }))
                          }
                          className={inputClass}
                        >
                          {[1, 2, 3, 4, 5, 6].map((num) => (
                            <option
                              key={num}
                              value={num}
                              className="text-gray-900"
                            >
                              {num} {num > 1 ? "Guests" : "Guest"}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className={fieldClass}>
                        <label className={labelClass}>Rooms</label>

                        <select
                          value={hotelForm.rooms}
                          onChange={(e) =>
                            setHotelForm((prev) => ({
                              ...prev,
                              rooms: Number(e.target.value),
                            }))
                          }
                          className={inputClass}
                        >
                          {[1, 2, 3, 4].map((num) => (
                            <option
                              key={num}
                              value={num}
                              className="text-gray-900"
                            >
                              {num} {num > 1 ? "Rooms" : "Room"}
                            </option>
                          ))}
                        </select>
                      </div>

                    </div>

                  </div>

                  <div className="flex justify-end pt-1">

                    <button
                      type="button"
                      onClick={handleHotelSearch}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-extrabold px-8 py-3 rounded-xl shadow-lg shadow-orange-950/30 transition-all active:scale-[0.98]"
                    >
                      <Search size={17} />
                      Search Hotels
                    </button>

                  </div>

                </div>

              )}

            </motion.div>

            {/* EXTRA LINKS */}

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-4 text-[11px] sm:text-xs text-white/75">

              <button
                onClick={() => navigate("/packages")}
                className="flex items-center gap-1.5 hover:text-orange-400 transition"
              >
                <Briefcase size={13} />
                Holiday Packages
              </button>

              <button
                onClick={() => navigate("/visa")}
                className="flex items-center gap-1.5 hover:text-orange-400 transition"
              >
                <FileText size={13} />
                Visa Assistance
              </button>

              <button
                onClick={() => navigate("/flight-tracking")}
                className="flex items-center gap-1.5 hover:text-orange-400 transition"
              >
                <Plane size={13} />
                Flight Tracking
              </button>

            </div>

          </div>

        </section>

        {/* REST OF HOMEPAGE */}

        <WhyBookWithUs />

        <HomeTrendingHotels />

        <AdventureActivities />

        <Tours preview />

        <FloatingTravelAssistant />

      </div>
    </>
  );
}
