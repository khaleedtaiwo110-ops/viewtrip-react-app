
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  MapPin,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  CalendarDays,
  Users,
  Clock,
  Headset,
  ChevronRight,
  Plane,
  ImageIcon,
  BadgeCheck,
  FileText
} from "lucide-react";
import API_URL from "../../config/api";

const TourBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);

  const tourId = params.get("tourId");

  const [tour, setTour] = useState(location.state?.tour || null);
  const [tourName, setTourName] = useState(
    params.get("tour") || location.state?.tour?.title || ""
  );

  const [travelDate, setTravelDate] = useState("");
  const [travelers, setTravelers] = useState(1);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [requests, setRequests] = useState("");

  const [loadingTour, setLoadingTour] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!tourId) return;

    const loadTour = async () => {
      try {
        setLoadingTour(true);

        const response = await fetch(
          `${API_URL}/api/destinations/${tourId}`
        );

        if (!response.ok) {
          throw new Error("Could not load this tour.");
        }

        const data = await response.json();
        const selected = data.destination || data.dest || data;

        setTour(selected);
        setTourName(selected.title || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingTour(false);
      }
    };

    loadTour();
  }, [tourId]);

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
        console.error(err);
      }
    };

    loadCustomer();
  }, []);

  const rawPrice = tour?.price ?? params.get("price");

  const unitPrice =
    rawPrice !== null &&
    rawPrice !== undefined &&
    String(rawPrice).trim() !== "" &&
    Number.isFinite(Number(rawPrice)) &&
    Number(rawPrice) >= 0
      ? Number(rawPrice)
      : null;

  const totalPrice =
    unitPrice !== null ? unitPrice * Number(travelers || 1) : null;

  const currency = tour?.currency || "NGN";

  const formatPrice = (amount) => {
    if (amount === null || amount === undefined) {
      return "Price to be confirmed";
    }

    try {
      return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency,
        maximumFractionDigits: 0
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  };

  const formattedDate = travelDate
    ? new Date(`${travelDate}T00:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
      })
    : "Not selected";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !tourName.trim() ||
      !name.trim() ||
      !email.trim() ||
      !phone.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (
      !Number.isInteger(Number(travelers)) ||
      Number(travelers) < 1 ||
      Number(travelers) > 20
    ) {
      setError("Enter a valid number of travellers (1–20).");
      return;
    }

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      type: "tour",
      itemName: tourName.trim(),
      tourId: tour?._id || tourId || null,
      travelDate,
      travelers: Number(travelers),
      totalPrice,
      specialRequests: requests.trim()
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
        throw new Error(
          data.message || "Could not submit tour request."
        );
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
      <section className="min-h-screen bg-[#f5f7fb] flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-9 max-w-lg w-full text-center shadow-sm border border-slate-100">

          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={42} className="text-green-600" />
          </div>

          <p className="text-xs font-bold tracking-widest text-green-600 uppercase mb-3">
            Request received
          </p>

          <h1 className="text-3xl font-black text-slate-900">
            Your adventure starts here!
          </h1>

          <p className="text-slate-500 mt-4 leading-7">
            Your booking request for {tourName} has been received.
            Our travel team will contact you to confirm availability,
            payment details and the next steps.
          </p>

          <div className="bg-slate-50 rounded-2xl p-5 mt-7 text-left">
            <p className="text-xs text-slate-500">Selected experience</p>
            <p className="font-bold text-slate-900 mt-1">{tourName}</p>

            <div className="border-t border-slate-200 my-4" />

            <div className="flex justify-between gap-3">
              <span className="text-sm text-slate-500">Travellers</span>
              <span className="font-bold text-slate-900">{travelers}</span>
            </div>

            <div className="flex justify-between gap-3 mt-3">
              <span className="text-sm text-slate-500">Travel date</span>
              <span className="font-bold text-slate-900">{formattedDate}</span>
            </div>
          </div>

          <button
            onClick={() => navigate("/")}
            className="mt-7 w-full bg-blue-950 hover:bg-blue-900 text-white rounded-xl px-6 py-4 font-bold"
          >
            Back to homepage
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#f5f7fb] pb-16">

      {/* Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-5">
          <div className="flex items-center justify-between gap-4">

            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-slate-500 hover:text-blue-900 font-semibold text-sm"
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <div className="flex items-center gap-2 text-sm font-bold text-blue-950">
              <ShieldCheck size={19} className="text-green-600" />
              Secure booking
            </div>

          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-9">

        {/* Heading */}
        <div className="mb-9">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-500 mb-3">
            <span>ViewTrip Travels</span>
            <ChevronRight size={14} />
            <span>Tour packages</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-slate-950">
            Complete your tour booking
          </h1>

          <p className="text-slate-500 mt-3 max-w-2xl leading-7">
            You're almost there. Review your selected experience,
            choose your travel date and provide your booking details.
          </p>
        </div>

        {loadingTour && (
          <div className="bg-white rounded-xl p-4 mb-6 flex items-center gap-3 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin text-blue-700" />
            Loading selected tour details...
          </div>
        )}

        <div className="grid lg:grid-cols-[1fr_370px] gap-7 items-start">

          {/* LEFT: Booking form */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Selected tour */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-7">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                  <MapPin className="text-blue-800" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Selected experience
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Your chosen tour package
                  </p>
                </div>
              </div>

              <label className="text-sm font-bold text-slate-700">
                Tour or package name *
              </label>

              <input
                required
                value={tourName}
                onChange={(e) => setTourName(e.target.value)}
                placeholder="Enter tour or package name"
                className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />

              {tour?.location && (
                <div className="flex items-center gap-2 text-sm text-slate-500 mt-4">
                  <MapPin size={16} className="text-orange-500" />
                  {tour.location}
                </div>
              )}

              {tour?.description && (
                <p className="text-sm text-slate-500 mt-4 leading-7">
                  {tour.description}
                </p>
              )}

            </div>

            {/* Travel details */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-7">
                <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                  <CalendarDays className="text-orange-600" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Travel details
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    When would you like to travel?
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Preferred travel date
                  </label>

                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Number of travellers *
                  </label>

                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={travelers}
                    onChange={(e) => setTravelers(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

              </div>
            </div>

            {/* Contact information */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-7">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Users className="text-blue-800" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Contact information
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Who should we contact about this booking?
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">

                <div className="sm:col-span-2">
                  <label className="text-sm font-bold text-slate-700">
                    Full name *
                  </label>

                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Email address *
                  </label>

                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Phone number *
                  </label>

                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234..."
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

              </div>
            </div>

            {/* Additional requests */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
                  <FileText className="text-slate-700" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Special requests
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Let us know your preferences
                  </p>
                </div>
              </div>

              <textarea
                rows="4"
                value={requests}
                onChange={(e) => setRequests(e.target.value)}
                placeholder="Dietary requirements, accommodation preferences, accessibility needs or other requests..."
                className="w-full border border-slate-200 rounded-xl p-4 outline-none resize-y focus:border-blue-700"
              />

            </div>

            {/* Submission */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">

              <div className="flex gap-3 items-start mb-5">
                <ShieldCheck className="text-green-600 shrink-0 mt-0.5" size={20} />
                <p className="text-xs text-slate-500 leading-6">
                  Submitting this request does not automatically confirm
                  your tour reservation. Our team will verify availability
                  and contact you regarding payment and confirmation.
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm mb-5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || loadingTour}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={19} />
                    Submitting request...
                  </>
                ) : (
                  <>
                    Submit tour booking request
                    <ChevronRight size={19} />
                  </>
                )}
              </button>

            </div>

          </form>

          {/* RIGHT: Booking summary */}
          <aside className="lg:sticky lg:top-6 space-y-5">

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

              {/* Summary header */}
              <div className="bg-blue-950 p-6 text-white">

                <div className="flex items-center justify-between mb-5">
                  <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
                    Booking summary
                  </span>
                  <Plane size={21} className="text-orange-400" />
                </div>

                <p className="text-sm text-blue-200 mb-1">
                  Your selected experience
                </p>

                <h2 className="text-2xl font-black leading-tight">
                  {tourName || "Your selected tour"}
                </h2>

                {tour?.location && (
                  <div className="flex items-center gap-2 mt-4 text-sm text-blue-100">
                    <MapPin size={16} className="text-orange-400" />
                    {tour.location}
                  </div>
                )}

              </div>

              {/* Tour image */}
              <div className="p-5 pb-0">

                <div className="h-48 rounded-xl overflow-hidden bg-slate-100 relative">

                  {tour?.image ? (
                    <img
                      src={tour.image}
                      alt={tourName || "Selected tour"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <ImageIcon size={35} />
                      <span className="text-xs mt-2">Tour image unavailable</span>
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur rounded-lg px-3 py-2 flex items-center gap-2 text-xs font-bold text-slate-800">
                    <BadgeCheck size={15} className="text-green-600" />
                    Selected package
                  </div>

                </div>

              </div>

              {/* Summary details */}
              <div className="p-6">

                <h3 className="font-black text-slate-900 mb-5">
                  Your trip details
                </h3>

                <div className="space-y-5">

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <MapPin size={18} className="text-slate-400 shrink-0" />
                      <span className="text-sm text-slate-500">Destination</span>
                    </div>

                    <span className="text-sm font-bold text-slate-900 text-right max-w-[150px]">
                      {tour?.location || "To be confirmed"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Clock size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">Duration</span>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      {tour?.duration || "To be confirmed"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CalendarDays size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">Travel date</span>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      {formattedDate}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Users size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">Travellers</span>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      {travelers || 1}
                    </span>
                  </div>

                </div>

                <div className="border-t border-dashed border-slate-200 my-6" />

                {/* Price breakdown */}
                <h3 className="font-black text-slate-900 mb-4">
                  Price breakdown
                </h3>

                <div className="flex justify-between gap-3 text-sm mb-3">
                  <span className="text-slate-500">Price per traveller</span>
                  <span className="font-semibold text-slate-800">
                    {formatPrice(unitPrice)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm mb-4">
                  <span className="text-slate-500">Travellers</span>
                  <span className="font-semibold text-slate-800">
                    × {travelers || 1}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-slate-900">
                      Estimated total
                    </span>

                    <span className="text-lg font-black text-blue-950 text-right">
                      {formatPrice(totalPrice)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 mt-3 leading-5">
                    Final availability and price will be verified by our
                    travel team before booking confirmation.
                  </p>
                </div>

              </div>
            </div>

            {/* Support */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">

              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                  <Headset className="text-orange-600" size={21} />
                </div>

                <div>
                  <h3 className="font-black text-slate-900 text-sm">
                    Need help with your trip?
                  </h3>
                  <p className="text-xs text-slate-500">
                    ViewTrip travel assistance
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-6">
                Our team can help with your tour arrangements,
                travel planning and booking enquiries.
              </p>

            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 py-2">
              <ShieldCheck size={16} />
              Secure booking information
            </div>

          </aside>

        </div>
      </div>
    </section>
  );
};

export default TourBooking;
