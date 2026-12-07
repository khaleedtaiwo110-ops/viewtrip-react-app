
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Globe,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  CalendarDays,
  Users,
  FileText,
  MapPin,
  Plane,
  Headset,
  ChevronRight,
  Clock,
  BadgeCheck
} from "lucide-react";
import API_URL from "../../config/api";

const VisaBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);

  const [country, setCountry] = useState(
    params.get("country") || location.state?.country || ""
  );
  const [nationality, setNationality] = useState("Nigerian");
  const [travelDate, setTravelDate] = useState("");
  const [visaType, setVisaType] = useState("Tourism");
  const [applicants, setApplicants] = useState(1);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [requests, setRequests] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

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

    if (!country.trim() || !name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (Number(applicants) < 1 || !Number.isInteger(Number(applicants))) {
      setError("Enter a valid number of applicants.");
      return;
    }

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      type: "visa",
      itemName: country.trim(),
      country: country.trim(),
      nationality,
      travelDate,
      visaType,
      applicants: Number(applicants),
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
          data.message || "Could not submit visa assistance request."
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
      <section className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-10 max-w-lg w-full text-center shadow-sm border border-slate-100">
          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={42} className="text-green-600" />
          </div>

          <p className="text-xs font-bold tracking-widest text-green-600 uppercase mb-3">
            Request received
          </p>

          <h1 className="text-3xl font-black text-slate-900">
            You're one step closer!
          </h1>

          <p className="text-slate-500 mt-4 leading-7">
            Your visa assistance request for {country} has been submitted.
            Our travel team will contact you to discuss the requirements,
            applicable fees and next steps.
          </p>

          <div className="bg-slate-50 rounded-2xl p-5 mt-7 text-left">
            <p className="text-sm text-slate-500">Destination</p>
            <p className="font-bold text-slate-900">{country}</p>

            <div className="border-t border-slate-200 my-4" />

            <p className="text-sm text-slate-500">Applicants</p>
            <p className="font-bold text-slate-900">{applicants}</p>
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

        {/* Page heading */}
        <div className="mb-9">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-500 mb-3">
            <span>ViewTrip Travels</span>
            <ChevronRight size={14} />
            <span>Visa services</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-slate-950">
            Visa assistance
          </h1>

          <p className="text-slate-500 mt-3 max-w-2xl leading-7">
            Complete your travel details below. Our visa assistance team
            will review your application and guide you through the process.
          </p>
        </div>

        {/* Main layout */}
        <div className="grid lg:grid-cols-[1fr_370px] gap-7 items-start">

          {/* LEFT: Form */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Destination */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-7">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Globe className="text-blue-800" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Travel information
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Where are you travelling to?
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">

                <div className="sm:col-span-2">
                  <label className="text-sm font-bold text-slate-700">
                    Destination country *
                  </label>

                  <div className="relative mt-2">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="e.g. United Kingdom"
                      className="w-full border border-slate-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Nationality *
                  </label>
                  <input
                    required
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="e.g. Nigerian"
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Visa purpose *
                  </label>
                  <select
                    value={visaType}
                    onChange={(e) => setVisaType(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 bg-white outline-none focus:border-blue-700"
                  >
                    <option value="Tourism">Tourism / Holiday</option>
                    <option value="Business">Business</option>
                    <option value="Study">Study</option>
                    <option value="Work">Work</option>
                    <option value="Transit">Transit</option>
                    <option value="Family Visit">Family Visit</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    Expected travel date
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
                    Number of applicants *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={applicants}
                    onChange={(e) => setApplicants(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

              </div>
            </div>

            {/* Contact details */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-7">
                <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center">
                  <Users className="text-orange-600" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Applicant contact details
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Who should we contact about this request?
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

            {/* Additional information */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">

              <div className="flex items-center gap-3 mb-5">
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
                  <FileText className="text-slate-700" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Additional information
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Anything else we should know?
                  </p>
                </div>
              </div>

              <textarea
                rows="4"
                value={requests}
                onChange={(e) => setRequests(e.target.value)}
                placeholder="Tell us about your visa situation or any special assistance you require..."
                className="w-full border border-slate-200 rounded-xl p-4 outline-none resize-y focus:border-blue-700"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                {error}
              </div>
            )}

            {/* Submit */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex gap-3 items-start mb-5">
                <ShieldCheck className="text-green-600 shrink-0 mt-0.5" size={20} />
                <p className="text-xs text-slate-500 leading-6">
                  Your information will be used to process your visa assistance
                  request. Submitting this form does not guarantee visa approval.
                  Final decisions rest with the relevant embassy or immigration authority.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={19} />
                    Submitting request...
                  </>
                ) : (
                  <>
                    Submit visa assistance request
                    <ChevronRight size={19} />
                  </>
                )}
              </button>
            </div>

          </form>

          {/* RIGHT: Booking summary */}
          <aside className="lg:sticky lg:top-6 space-y-5">

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

              {/* Summary banner */}
              <div className="bg-blue-950 p-6 text-white">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
                    Booking summary
                  </span>
                  <Globe size={21} className="text-orange-400" />
                </div>

                <p className="text-sm text-blue-200 mb-1">
                  Visa assistance for
                </p>

                <h2 className="text-2xl font-black">
                  {country || "Your destination"}
                </h2>

                <div className="flex items-center gap-2 mt-4 text-sm text-blue-100">
                  <BadgeCheck size={17} className="text-green-400" />
                  Professional visa assistance
                </div>
              </div>

              {/* Destination preview */}
              <div className="p-6">

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <Plane className="text-blue-800" size={24} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        Service selected
                      </p>
                      <p className="font-bold text-slate-900">
                        Visa assistance
                      </p>
                      <p className="text-xs text-slate-500">
                        {visaType} visa
                      </p>
                    </div>
                  </div>
                </div>

                <h3 className="font-black text-slate-900 mb-5">
                  Your trip details
                </h3>

                <div className="space-y-5">

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Globe size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">Destination</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900 text-right max-w-[145px] break-words">
                      {country || "Not selected"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Users size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">Nationality</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {nationality || "Not selected"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <FileText size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">Visa purpose</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {visaType}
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
                      <span className="text-sm text-slate-500">Applicants</span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {applicants || 1}
                    </span>
                  </div>

                </div>

                <div className="border-t border-dashed border-slate-200 my-6" />

                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-slate-900">
                    Total price
                  </span>
                  <span className="text-sm font-black text-blue-950">
                    To be confirmed
                  </span>
                </div>

                <p className="text-xs text-slate-400 mt-3 leading-5">
                  Applicable embassy fees and ViewTrip service charges will
                  be confirmed after reviewing your request.
                </p>

              </div>
            </div>

            {/* Assistance card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                  <Headset className="text-orange-600" size={21} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">
                    Need assistance?
                  </h3>
                  <p className="text-xs text-slate-500">
                    We're here to help.
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-6">
                Our travel team can guide you through visa requirements,
                documentation and the application process.
              </p>
            </div>

            {/* Trust */}
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 py-2">
              <ShieldCheck size={16} />
              Secure information submission
            </div>

          </aside>

        </div>
      </div>
    </section>
  );
};

export default VisaBooking;
