
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plane,
  User,
  Mail,
  Phone,
  Clock,
  Luggage,
  Armchair,
  Shield,
  Car,
  Utensils,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  Loader2
} from "lucide-react";

import API_URL from "../../config/api";

const ADDONS = [
  { id: "extra_baggage", name: "Extra Baggage", description: "Request additional checked baggage.", icon: Luggage },
  { id: "seat_selection", name: "Preferred Seat", description: "Request a window or aisle seat.", icon: Armchair },
  { id: "travel_insurance", name: "Travel Insurance", description: "Request insurance options.", icon: Shield },
  { id: "airport_transfer", name: "Airport Transfer", description: "Request airport pickup and drop-off.", icon: Car },
  { id: "airport_lounge", name: "Airport Lounge", description: "Request lounge access.", icon: Plane },
  { id: "special_meal", name: "Special Meal", description: "Request a special meal where available.", icon: Utensils }
];

const formatMoney = (amount, currency = "NGN") => {
  if (amount === null || amount === undefined || amount === "") {
    return "Fare unavailable";
  }

  const value = Number(amount);

  if (!Number.isFinite(value)) return "Fare unavailable";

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

const FlightBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);
  const flight = location.state?.flight || null;

  const origin = location.state?.origin || "";
  const destination = location.state?.destination || "";
  const date = location.state?.date || "";
  const returnDate = location.state?.returnDate || "";
  const tripType = location.state?.tripType || "oneway";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [travelDate, setTravelDate] = useState(date);
  const [passengers, setPassengers] = useState(
    location.state?.passengers || 1
  );
  const [travelClass, setTravelClass] = useState(
    location.state?.travelClass || "ECONOMY"
  );

  const [requests, setRequests] = useState("");
  const [selectedAddons, setSelectedAddons] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [timeLeft, setTimeLeft] = useState(1200);
  const [quoteExpired, setQuoteExpired] = useState(false);

  const amount = Number(flight?.price?.total);
  const currency = flight?.price?.currency || "NGN";

  const validPrice =
    flight?.price?.total !== null &&
    flight?.price?.total !== undefined &&
    flight?.price?.total !== "" &&
    Number.isFinite(amount);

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

  useEffect(() => {
    const loadCustomer = async () => {
      try {
        const response = await fetch(`${API_URL}/api/customer/me`, {
          credentials: "include"
        });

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

  const toggleAddon = (addon) => {
    setSelectedAddons((current) =>
      current.some((item) => item.id === addon.id)
        ? current.filter((item) => item.id !== addon.id)
        : [...current, { id: addon.id, name: addon.name }]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete your contact information.");
      return;
    }

    if (flight && quoteExpired) {
      setError("Your quote countdown has expired. Please return to flight search and check the fare again.");
      return;
    }

    if (flight && !validPrice) {
      setError("The selected flight does not have a valid fare. Please search again.");
      return;
    }

    if (!Number.isInteger(Number(passengers)) || Number(passengers) < 1) {
      setError("Enter a valid passenger count.");
      return;
    }

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      type: "flight",
      itemName: `${origin} to ${destination}`,
      totalPrice: validPrice ? amount : null,
      currency,
      travelDate,
      returnDate,
      tripType,
      passengers: Number(passengers),
      travelClass,
      flightDetails: flight,
      selectedAddons,
      specialRequests: requests.trim(),
      quoteCountdownExpired: quoteExpired
    };

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/send-booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(info)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not submit your booking request.");
      }

      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <section className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
        <div className="bg-white max-w-lg w-full rounded-3xl p-8 text-center shadow-sm">
          <CheckCircle2 size={50} className="text-green-600 mx-auto mb-5" />
          <h1 className="text-3xl font-black text-slate-900">Request submitted</h1>
          <p className="text-slate-500 mt-3">
            Your flight booking request has been received. Our team will contact you to confirm availability and the final fare.
          </p>
          <button onClick={() => navigate("/")} className="mt-7 bg-blue-700 text-white rounded-xl px-6 py-3 font-bold">
            Back to homepage
          </button>
        </div>
      </section>
    );
  }

  const minutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const seconds = String(timeLeft % 60).padStart(2, "0");

  return (
    <section className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-5xl mx-auto">

        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 mb-7">
          <ArrowLeft size={18} /> Back
        </button>

        <div className="mb-8">
          <p className="text-blue-700 text-xs font-bold uppercase tracking-widest">ViewTrip Travels</p>
          <h1 className="text-3xl font-black text-slate-900 mt-2">Flight booking</h1>
          <p className="text-slate-500 mt-2">Complete your passenger information and submit your request.</p>
        </div>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-7">

          <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 space-y-7 shadow-sm">

            <div>
              <h2 className="font-black text-lg mb-4">Contact information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="border rounded-xl p-3 w-full" />
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="border rounded-xl p-3 w-full" />
                <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="border rounded-xl p-3 w-full sm:col-span-2" />
              </div>
            </div>

            <div>
              <h2 className="font-black text-lg mb-4">Flight information</h2>
              {flight && (
                <div className="bg-blue-50 rounded-2xl p-4 mb-4">
                  <div className="flex items-center gap-2 text-blue-800 font-bold">
                    <Plane size={18} /> {origin} → {destination}
                  </div>
                  <p className="text-sm text-slate-600 mt-2">
                    {flight?.airlineName || flight?.carrier || flight?.airline || "Selected airline"}
                  </p>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="text-sm font-semibold">
                  Departure date
                  <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="border rounded-xl p-3 w-full mt-2" />
                </label>

                <label className="text-sm font-semibold">
                  Passengers
                  <input type="number" min="1" max="9" value={passengers} onChange={(e) => setPassengers(e.target.value)} className="border rounded-xl p-3 w-full mt-2" />
                </label>

                <label className="text-sm font-semibold sm:col-span-2">
                  Travel class
                  <select value={travelClass} onChange={(e) => setTravelClass(e.target.value)} className="border rounded-xl p-3 w-full mt-2">
                    <option value="ECONOMY">Economy</option>
                    <option value="PREMIUM_ECONOMY">Premium Economy</option>
                    <option value="BUSINESS">Business</option>
                    <option value="FIRST">First Class</option>
                  </select>
                </label>
              </div>
            </div>

            <div>
              <h2 className="font-black text-lg mb-2">Optional travel extras</h2>
              <p className="text-sm text-slate-500 mb-4">Select any services you would like us to arrange.</p>

              <div className="grid sm:grid-cols-2 gap-3">
                {ADDONS.map((addon) => {
                  const Icon = addon.icon;
                  const selected = selectedAddons.some((item) => item.id === addon.id);

                  return (
                    <button
                      type="button"
                      key={addon.id}
                      onClick={() => toggleAddon(addon)}
                      aria-pressed={selected}
                      className={`border-2 rounded-xl p-4 text-left ${selected ? "border-orange-500 bg-orange-50" : "border-slate-200"}`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <Icon size={18} /> {addon.name}
                      </div>
                      <p className="text-xs text-slate-500 mt-2">{addon.description}</p>
                      <p className="text-xs text-orange-600 font-bold mt-2">
                        Price to be confirmed
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="font-bold text-sm">Additional requests</label>
              <textarea rows="3" value={requests} onChange={(e) => setRequests(e.target.value)} placeholder="Any other travel requirements?" className="border rounded-xl p-3 w-full mt-2" />
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 rounded-xl p-4 text-sm flex gap-2">
                <AlertCircle size={18} /> {error}
              </div>
            )}

            <button disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex justify-center items-center gap-2">
              {loading ? <><Loader2 className="animate-spin" size={19} /> Submitting...</> : "Submit flight booking request"}
            </button>
          </div>

          <aside className="bg-white rounded-3xl p-6 shadow-sm h-fit">
            <h2 className="font-black text-xl mb-5">Booking summary</h2>

            <p className="text-sm text-slate-500">Selected route</p>
            <p className="font-bold text-slate-900 mt-1">{origin || "Origin"} → {destination || "Destination"}</p>

            <div className="border-t my-5 pt-5">
              <p className="text-sm text-slate-500">Flight fare</p>
              <p className="text-2xl font-black text-blue-700 mt-1">
                {validPrice ? formatMoney(amount, currency) : "Fare unavailable"}
              </p>
            </div>

            {flight && (
              <div className={`rounded-xl p-4 mb-5 ${quoteExpired ? "bg-red-50" : "bg-orange-50"}`}>
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Clock size={17} /> {quoteExpired ? "Quote expired" : "Quote review countdown"}
                </div>
                <p className="text-2xl font-black mt-2">{minutes}:{seconds}</p>
                <p className="text-xs text-slate-500 mt-2">
                  This is a reminder only, not an airline fare hold. Fare and availability must be reconfirmed.
                </p>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Optional extras are not included in the displayed flight fare. Our team will confirm their availability and prices.
            </p>
          </aside>

        </form>
      </div>
    </section>
  );
};

export default FlightBooking;
