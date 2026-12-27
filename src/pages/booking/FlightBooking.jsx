
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Plane,
  Clock,
  Luggage,
  Armchair,
  Shield,
  Car,
  Utensils,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  Loader2,
  MapPin,
  CalendarDays,
  Info
} from "lucide-react";

import API_URL from "../../config/api";

// ==========================================
// OPTIONAL BOOKING EXTRAS
// ==========================================

const ADDONS = [
  {
    id: "extra_baggage",
    name: "Extra Baggage",
    description: "Request additional checked baggage.",
    icon: Luggage
  },
  {
    id: "seat_selection",
    name: "Preferred Seat",
    description: "Request a window or aisle seat.",
    icon: Armchair
  },
  {
    id: "travel_insurance",
    name: "Travel Insurance",
    description: "Request insurance options.",
    icon: Shield
  },
  {
    id: "airport_transfer",
    name: "Airport Transfer",
    description: "Request airport pickup and drop-off.",
    icon: Car
  },
  {
    id: "airport_lounge",
    name: "Airport Lounge",
    description: "Request lounge access.",
    icon: Plane
  },
  {
    id: "special_meal",
    name: "Special Meal",
    description: "Request a special meal where available.",
    icon: Utensils
  }
];

// ==========================================
// FORMATTERS
// ==========================================

const formatMoney = (amount, currency = "NGN") => {
  if (
    amount === null ||
    amount === undefined ||
    amount === ""
  ) {
    return "Fare unavailable";
  }

  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "Fare unavailable";
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-NG")}`;
  }
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const dateOnly = String(date).slice(0, 10);
  const parsed = new Date(`${dateOnly}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return dateOnly;
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const getDateInputValue = (date) => {
  if (!date) return "";
  return String(date).slice(0, 10);
};

// ==========================================
// JOURNEY HELPERS
// ==========================================

const getJourneys = (flight) => {
  if (
    Array.isArray(flight?.journeys) &&
    flight.journeys.length > 0
  ) {
    return flight.journeys;
  }

  const segments = Array.isArray(flight?.flights)
    ? flight.flights
    : [];

  if (segments.length === 0) return [];

  return [
    {
      origin: segments[0]?.departure?.airport || "",
      destination:
        segments[segments.length - 1]?.arrival?.airport || "",
      flights: segments
    }
  ];
};

const getJourneySegments = (journey) => {
  return Array.isArray(journey?.flights)
    ? journey.flights
    : [];
};

const getJourneyRoute = (journey) => {
  const segments = getJourneySegments(journey);

  return {
    origin:
      journey?.origin ||
      segments[0]?.departure?.airport ||
      "",
    destination:
      journey?.destination ||
      segments[segments.length - 1]?.arrival?.airport ||
      "",
    date:
      segments[0]?.departure?.date ||
      ""
  };
};

const getLegLabel = (index, total, tripType) => {
  if (total <= 1) return "Flight";

  if (tripType === "return" || tripType === "round") {
    return index === 0 ? "Outbound" : "Return";
  }

  return `Journey ${index + 1}`;
};

// ==========================================
// MAIN COMPONENT
// ==========================================

const FlightBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const bookingState = location.state || {};

  const flight = bookingState.flight || null;

  const origin = bookingState.origin || "";
  const destination = bookingState.destination || "";

  const date = bookingState.date || "";
  const returnDate = bookingState.returnDate || "";

  const tripType = bookingState.tripType || "oneway";

  const flexibleDates = Boolean(
    bookingState.flexibleDates
  );

  const journeys = getJourneys(flight);

  // Prefer the original requested legs from the search form.
  // Fall back to normalized journeys when necessary.
  const bookingLegs =
    Array.isArray(bookingState.legs) &&
    bookingState.legs.length > 0
      ? bookingState.legs
      : journeys.map((journey) => getJourneyRoute(journey));

  const hasMultipleLegs = bookingLegs.length > 1;

  // ==========================================
  // FORM STATE
  // ==========================================

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [travelDate, setTravelDate] = useState(
    date || bookingLegs[0]?.date || ""
  );

  const [passengers, setPassengers] = useState(
    bookingState.passengers || 1
  );

  const [travelClass, setTravelClass] = useState(
    bookingState.travelClass || "ECONOMY"
  );

  const [requests, setRequests] = useState("");
  const [selectedAddons, setSelectedAddons] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [timeLeft, setTimeLeft] = useState(1200);
  const [quoteExpired, setQuoteExpired] = useState(false);

  // ==========================================
  // PRICE VALIDATION
  // ==========================================

  const amount = Number(flight?.price?.total);

  const currency = flight?.price?.currency || "NGN";

  const validPrice =
    flight?.price?.total !== null &&
    flight?.price?.total !== undefined &&
    flight?.price?.total !== "" &&
    Number.isFinite(amount);

  // ==========================================
  // QUOTE COUNTDOWN
  // ==========================================

  useEffect(() => {
    if (!flight) return;

    const expiry = Date.now() + 20 * 60 * 1000;

    const update = () => {
      const remaining = Math.max(
        0,
        Math.ceil((expiry - Date.now()) / 1000)
      );

      setTimeLeft(remaining);

      if (remaining === 0) {
        setQuoteExpired(true);
      }
    };

    update();

    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [flight]);

  // ==========================================
  // LOAD LOGGED-IN CUSTOMER
  // ==========================================

  useEffect(() => {
    const loadCustomer = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/customer/me`,
          {
            credentials: "include"
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (data.success && data.customer) {
          setName(data.customer.name || "");
          setEmail(data.customer.email || "");
          setPhone(data.customer.phone || "");
        }
      } catch (err) {
        console.error("Customer lookup failed:", err);
      }
    };

    loadCustomer();
  }, []);

  // ==========================================
  // ADD-ON SELECTION
  // ==========================================

  const toggleAddon = (addon) => {
    setSelectedAddons((current) =>
      current.some((item) => item.id === addon.id)
        ? current.filter((item) => item.id !== addon.id)
        : [
            ...current,
            {
              id: addon.id,
              name: addon.name
            }
          ]
    );
  };

  // ==========================================
  // BUILD BOOKING ROUTE NAME
  // ==========================================

  const getBookingItemName = () => {
    if (bookingLegs.length > 0) {
      return bookingLegs
        .map(
          (leg) =>
            `${leg.origin || "Unknown"} to ${
              leg.destination || "Unknown"
            }`
        )
        .join(" | ");
    }

    return `${origin || "Unknown"} to ${
      destination || "Unknown"
    }`;
  };

  // ==========================================
  // SUBMIT BOOKING REQUEST
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError(
        "Please complete your contact information."
      );
      return;
    }

    if (flight && quoteExpired) {
      setError(
        "Your quote countdown has expired. Please return to flight search and check the fare again."
      );
      return;
    }

    if (flight && !validPrice) {
      setError(
        "The selected flight does not have a valid fare. Please search again."
      );
      return;
    }

    if (
      !Number.isInteger(Number(passengers)) ||
      Number(passengers) < 1 ||
      Number(passengers) > 9
    ) {
      setError("Enter a valid passenger count between 1 and 9.");
      return;
    }

    if (bookingLegs.length > 0) {
      const invalidLeg = bookingLegs.some(
        (leg) =>
          !leg ||
          typeof leg.origin !== "string" ||
          typeof leg.destination !== "string" ||
          typeof leg.date !== "string" ||
          !leg.origin.trim() ||
          !leg.destination.trim() ||
          !leg.date.trim()
      );

      if (invalidLeg) {
        setError(
          "One or more flight legs have incomplete route or date information. Please return to flight search."
        );
        return;
      }
    }

    const normalizedLegs = bookingLegs.map((leg) => ({
      origin: leg.origin.trim().toUpperCase(),
      destination: leg.destination.trim().toUpperCase(),
      date: getDateInputValue(leg.date)
    }));

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),

      type: "flight",

      itemName: getBookingItemName(),

      totalPrice: validPrice ? amount : null,
      currency,

      travelDate: getDateInputValue(
        travelDate || normalizedLegs[0]?.date
      ),

      returnDate: getDateInputValue(returnDate),

      tripType,

      // Important: send every itinerary leg to the backend.
      legs: normalizedLegs,

      passengers: Number(passengers),
      travelClass,

      flightDetails: flight,

      selectedAddons,

      specialRequests: requests.trim(),

      quoteCountdownExpired: quoteExpired,

      flexibleDates
    };

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/send-booking`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify(info)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
          "Could not submit your booking request."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err.message || "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================

  if (submitted) {
    return (
      <section className="min-h-screen bg-slate-50 flex items-center justify-center p-5">

        <div className="bg-white max-w-lg w-full rounded-3xl p-8 text-center shadow-sm">

          <CheckCircle2
            size={50}
            className="text-green-600 mx-auto mb-5"
          />

          <h1 className="text-3xl font-black text-slate-900">
            Request submitted
          </h1>

          <p className="text-slate-500 mt-3">
            Your flight booking request has been received.
            Our team will contact you to confirm availability
            and the final fare.
          </p>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-7 bg-blue-700 text-white rounded-xl px-6 py-3 font-bold"
          >
            Back to homepage
          </button>

        </div>

      </section>
    );
  }

  // ==========================================
  // COUNTDOWN DISPLAY
  // ==========================================

  const minutes = String(
    Math.floor(timeLeft / 60)
  ).padStart(2, "0");

  const seconds = String(
    timeLeft % 60
  ).padStart(2, "0");

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <section className="min-h-screen bg-slate-50 py-12 px-4">

      <div className="max-w-5xl mx-auto">

        {/* BACK BUTTON */}

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 mb-7 hover:text-slate-900"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        {/* PAGE HEADER */}

        <div className="mb-8">

          <p className="text-orange-600 text-xs font-bold uppercase tracking-widest">
            ViewTrip Travels
          </p>

          <h1 className="text-3xl font-black text-slate-900 mt-2">
            Flight booking
          </h1>

          <p className="text-slate-500 mt-2">
            Complete your passenger information and submit your request.
          </p>

        </div>

        <form
          onSubmit={handleSubmit}
          className="grid lg:grid-cols-3 gap-7"
        >

          {/* ======================================
              LEFT COLUMN
          ====================================== */}

          <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 space-y-7 shadow-sm">

            {/* CONTACT INFORMATION */}

            <div>

              <h2 className="font-black text-lg mb-4">
                Contact information
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">

                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  autoComplete="name"
                  className="border border-slate-200 rounded-xl p-3 w-full outline-none focus:border-orange-500"
                />

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  autoComplete="email"
                  className="border border-slate-200 rounded-xl p-3 w-full outline-none focus:border-orange-500"
                />

                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  autoComplete="tel"
                  className="border border-slate-200 rounded-xl p-3 w-full sm:col-span-2 outline-none focus:border-orange-500"
                />

              </div>

            </div>

            {/* FLIGHT INFORMATION */}

            <div>

              <h2 className="font-black text-lg mb-4">
                Flight information
              </h2>

              {/* SELECTED AIRLINE */}

              {flight && (
                <div className="bg-blue-50 rounded-2xl p-4 mb-5">

                  <div className="flex items-center gap-2 text-blue-800 font-bold">
                    <Plane size={18} />

                    {flight?.airlineName ||
                      flight?.carrier ||
                      flight?.airline ||
                      "Selected airline"}
                  </div>

                  <p className="text-sm text-slate-600 mt-2">
                    Selected flight offer
                  </p>

                </div>
              )}

              {/* ITINERARY */}

              {bookingLegs.length > 0 && (
                <div className="space-y-3 mb-5">

                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-slate-800">
                      Your itinerary
                    </h3>

                    <span className="text-[10px] uppercase font-black bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full">
                      {tripType === "multicity"
                        ? "Multi-city"
                        : tripType === "return"
                          ? "Return trip"
                          : "One way"}
                    </span>
                  </div>

                  {bookingLegs.map((leg, index) => (
                    <div
                      key={`booking-leg-${index}`}
                      className="border border-slate-200 rounded-2xl p-4 bg-slate-50"
                    >

                      <div className="flex items-center justify-between mb-3">

                        <span className="text-[10px] font-black uppercase tracking-wider text-orange-600">
                          {getLegLabel(
                            index,
                            bookingLegs.length,
                            tripType
                          )}
                        </span>

                        <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                          <CalendarDays size={13} />
                          {formatDate(leg.date)}
                        </span>

                      </div>

                      <div className="flex items-center gap-3">

                        <div className="flex-1 min-w-0">

                          <div className="text-lg font-black text-slate-900">
                            {leg.origin || "Unknown"}
                          </div>

                          <div className="text-[10px] font-bold text-slate-400 uppercase">
                            Departure
                          </div>

                        </div>

                        <div className="flex flex-col items-center px-2">

                          <Plane
                            size={18}
                            className="text-orange-500 rotate-45"
                          />

                          <div className="w-10 border-t border-dashed border-slate-300 mt-2" />

                        </div>

                        <div className="flex-1 min-w-0 text-right">

                          <div className="text-lg font-black text-slate-900">
                            {leg.destination || "Unknown"}
                          </div>

                          <div className="text-[10px] font-bold text-slate-400 uppercase">
                            Arrival
                          </div>

                        </div>

                      </div>

                    </div>
                  ))}

                  {tripType === "return" &&
                    returnDate &&
                    bookingLegs.length < 2 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex gap-2">
                        <Info size={16} className="shrink-0" />

                        The selected offer did not provide a separate return journey. Confirm the return itinerary before proceeding.
                      </div>
                    )}

                </div>
              )}

              {/* FLIGHT DETAILS */}

              {journeys.length > 0 && (
                <div className="space-y-3 mb-5">

                  <h3 className="text-sm font-black text-slate-800">
                    Flight details
                  </h3>

                  {journeys.map((journey, index) => {
                    const segments = getJourneySegments(journey);

                    const journeyRoute = getJourneyRoute(journey);

                    return (
                      <div
                        key={`journey-details-${index}`}
                        className="border border-slate-200 rounded-xl p-4"
                      >

                        <div className="flex justify-between items-center gap-2 mb-3">

                          <span className="text-xs font-black text-slate-700">
                            {getLegLabel(
                              index,
                              journeys.length,
                              tripType
                            )}
                          </span>

                          <span className="text-[10px] text-slate-500 font-bold">
                            {formatDate(journeyRoute.date)}
                          </span>

                        </div>

                        {segments.map((segment, segmentIndex) => (
                          <div
                            key={`segment-${index}-${segmentIndex}`}
                            className="flex items-center justify-between gap-3 py-2 border-t border-slate-100"
                          >

                            <div className="min-w-0">

                              <p className="text-xs font-black text-slate-900">
                                {segment.departure?.airport || "Unknown"}
                                {" → "}
                                {segment.arrival?.airport || "Unknown"}
                              </p>

                              <p className="text-[10px] text-slate-500 mt-1">
                                {segment.airlineName ||
                                  segment.operatingAirlineName ||
                                  flight?.airlineName ||
                                  "Airline unavailable"}
                                {" "}
                                {segment.flightNumber
                                  ? `· ${segment.flightNumber}`
                                  : ""}
                              </p>

                            </div>

                            <div className="text-right shrink-0">

                              <p className="text-xs font-bold text-slate-800">
                                {segment.departure?.time || "--:--"}
                                {" – "}
                                {segment.arrival?.time || "--:--"}
                              </p>

                              <p className="text-[10px] text-slate-400">
                                {formatDate(segment.departure?.date)}
                              </p>

                            </div>

                          </div>
                        ))}

                      </div>
                    );
                  })}

                </div>
              )}

              {/* DATE / PASSENGERS / CLASS */}

              <div className="grid sm:grid-cols-2 gap-4">

                <label className="text-sm font-semibold">
                  First departure date

                  <input
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="border border-slate-200 rounded-xl p-3 w-full mt-2 outline-none focus:border-orange-500"
                  />

                </label>

                <label className="text-sm font-semibold">
                  Passengers

                  <input
                    type="number"
                    min="1"
                    max="9"
                    value={passengers}
                    onChange={(e) => setPassengers(e.target.value)}
                    className="border border-slate-200 rounded-xl p-3 w-full mt-2 outline-none focus:border-orange-500"
                  />

                </label>

                <label className="text-sm font-semibold sm:col-span-2">
                  Travel class

                  <select
                    value={travelClass}
                    onChange={(e) => setTravelClass(e.target.value)}
                    className="border border-slate-200 rounded-xl p-3 w-full mt-2 outline-none focus:border-orange-500"
                  >
                    <option value="ECONOMY">Economy</option>
                    <option value="PREMIUM_ECONOMY">
                      Premium Economy
                    </option>
                    <option value="BUSINESS">Business</option>
                    <option value="FIRST">First Class</option>
                  </select>

                </label>

              </div>

            </div>

            {/* OPTIONAL EXTRAS */}

            <div>

              <h2 className="font-black text-lg mb-2">
                Optional travel extras
              </h2>

              <p className="text-sm text-slate-500 mb-4">
                Select any services you would like us to arrange.
              </p>

              <div className="grid sm:grid-cols-2 gap-3">

                {ADDONS.map((addon) => {
                  const Icon = addon.icon;

                  const selected = selectedAddons.some(
                    (item) => item.id === addon.id
                  );

                  return (
                    <button
                      type="button"
                      key={addon.id}
                      onClick={() => toggleAddon(addon)}
                      aria-pressed={selected}
                      className={`border-2 rounded-xl p-4 text-left transition-all ${
                        selected
                          ? "border-orange-500 bg-orange-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >

                      <div className="flex items-center gap-2 font-bold text-sm">
                        <Icon size={18} />
                        {addon.name}
                      </div>

                      <p className="text-xs text-slate-500 mt-2">
                        {addon.description}
                      </p>

                      <p className="text-xs text-orange-600 font-bold mt-2">
                        Price to be confirmed
                      </p>

                    </button>
                  );
                })}

              </div>

            </div>

            {/* ADDITIONAL REQUESTS */}

            <div>

              <label className="font-bold text-sm">
                Additional requests
              </label>

              <textarea
                rows="3"
                value={requests}
                onChange={(e) => setRequests(e.target.value)}
                placeholder="Any other travel requirements?"
                className="border border-slate-200 rounded-xl p-3 w-full mt-2 outline-none focus:border-orange-500"
              />

            </div>

            {/* ERROR */}

            {error && (
              <div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm flex gap-2">
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex justify-center items-center gap-2 transition-all"
            >

              {loading ? (
                <>
                  <Loader2
                    className="animate-spin"
                    size={19}
                  />
                  Submitting...
                </>
              ) : (
                "Submit flight booking request"
              )}

            </button>

          </div>

          {/* ======================================
              RIGHT COLUMN - BOOKING SUMMARY
          ====================================== */}

          <aside className="bg-white rounded-3xl p-6 shadow-sm h-fit">

            <h2 className="font-black text-xl mb-5">
              Booking summary
            </h2>

            {/* ROUTE */}

            <p className="text-sm text-slate-500">
              Selected itinerary
            </p>

            <div className="space-y-3 mt-3">

              {bookingLegs.length > 0 ? (
                bookingLegs.map((leg, index) => (
                  <div
                    key={`summary-leg-${index}`}
                    className="text-sm"
                  >

                    <p className="text-[10px] font-black uppercase text-orange-600">
                      {getLegLabel(
                        index,
                        bookingLegs.length,
                        tripType
                      )}
                    </p>

                    <p className="font-bold text-slate-900 mt-1">
                      {leg.origin || "Origin"}
                      {" → "}
                      {leg.destination || "Destination"}
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      {formatDate(leg.date)}
                    </p>

                  </div>
                ))
              ) : (
                <p className="font-bold text-slate-900">
                  {origin || "Origin"}
                  {" → "}
                  {destination || "Destination"}
                </p>
              )}

            </div>

            {/* TRAVEL DETAILS */}

            <div className="border-t my-5 pt-5 space-y-3">

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Passengers
                </span>

                <span className="font-bold text-slate-900">
                  {passengers}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Travel class
                </span>

                <span className="font-bold text-slate-900">
                  {travelClass.replaceAll("_", " ")}
                </span>
              </div>

              {returnDate && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">
                    Return date
                  </span>

                  <span className="font-bold text-slate-900">
                    {formatDate(returnDate)}
                  </span>
                </div>
              )}

            </div>

            {/* PRICE */}

            <div className="border-t my-5 pt-5">

              <p className="text-sm text-slate-500">
                Flight fare
              </p>

              <p className="text-2xl font-black text-blue-700 mt-1">
                {validPrice
                  ? formatMoney(amount, currency)
                  : "Fare unavailable"}
              </p>

              <p className="text-[10px] text-slate-400 mt-1">
                Total selected offer fare
              </p>

            </div>

            {/* COUNTDOWN */}

            {flight && (
              <div
                className={`rounded-xl p-4 mb-5 ${
                  quoteExpired
                    ? "bg-red-50"
                    : "bg-orange-50"
                }`}
              >

                <div className="flex items-center gap-2 font-bold text-sm">

                  <Clock size={17} />

                  {quoteExpired
                    ? "Quote expired"
                    : "Quote review countdown"}

                </div>

                <p className="text-2xl font-black mt-2">
                  {minutes}:{seconds}
                </p>

                <p className="text-xs text-slate-500 mt-2">
                  This is a reminder only, not an airline fare hold.
                  Fare and availability must be reconfirmed.
                </p>

              </div>
            )}

            {/* ADD-ON SUMMARY */}

            {selectedAddons.length > 0 && (
              <div className="border-t pt-4 mb-5">

                <p className="text-sm font-black text-slate-800 mb-2">
                  Selected extras
                </p>

                <div className="space-y-2">
                  {selectedAddons.map((addon) => (
                    <div
                      key={addon.id}
                      className="text-xs text-slate-600 flex items-center gap-2"
                    >
                      <CheckCircle2
                        size={13}
                        className="text-green-600"
                      />

                      {addon.name}
                    </div>
                  ))}
                </div>

              </div>
            )}

            <p className="text-xs text-slate-500">
              Optional extras are not included in the displayed flight fare.
              Our team will confirm their availability and prices.
            </p>

          </aside>

        </form>

      </div>

    </section>
  );
};

export default FlightBooking;
