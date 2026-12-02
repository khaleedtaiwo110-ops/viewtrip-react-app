
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Globe, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!country.trim() || !name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (Number(applicants) < 1) {
      setError("Enter at least one applicant.");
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
        throw new Error(data.message || "Could not submit visa assistance request.");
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
        <div className="bg-white rounded-3xl p-9 max-w-lg w-full text-center shadow-sm">
          <CheckCircle2 size={48} className="text-green-600 mx-auto mb-4" />
          <h1 className="text-3xl font-black">Request submitted</h1>
          <p className="text-slate-500 mt-3">
            Your visa assistance request has been received. Our team will contact you to discuss the requirements and next steps.
          </p>
          <button onClick={() => navigate("/")} className="mt-7 bg-blue-700 text-white rounded-xl px-6 py-3 font-bold">
            Back to homepage
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">

        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 mb-7">
          <ArrowLeft size={18} /> Back
        </button>

        <div className="mb-8">
          <Globe className="text-blue-700 mb-3" size={30} />
          <h1 className="text-3xl font-black text-slate-900">Visa assistance</h1>
          <p className="text-slate-500 mt-2">
            Tell us about your destination and the visa assistance you need.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm space-y-7">

          <div>
            <h2 className="font-black text-lg mb-4">Travel information</h2>

            <div className="grid sm:grid-cols-2 gap-4">

              <label className="text-sm font-bold sm:col-span-2">
                Destination country
                <input
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. United Kingdom"
                  className="w-full border rounded-xl p-3 mt-2"
                />
              </label>

              <label className="text-sm font-bold">
                Nationality
                <input
                  required
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full border rounded-xl p-3 mt-2"
                />
              </label>

              <label className="text-sm font-bold">
                Visa purpose
                <select
                  value={visaType}
                  onChange={(e) => setVisaType(e.target.value)}
                  className="w-full border rounded-xl p-3 mt-2"
                >
                  <option value="Tourism">Tourism / Holiday</option>
                  <option value="Business">Business</option>
                  <option value="Study">Study</option>
                  <option value="Work">Work</option>
                  <option value="Transit">Transit</option>
                  <option value="Family Visit">Family Visit</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="text-sm font-bold">
                Expected travel date
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full border rounded-xl p-3 mt-2"
                />
              </label>

              <label className="text-sm font-bold">
                Number of applicants
                <input
                  type="number"
                  min="1"
                  value={applicants}
                  onChange={(e) => setApplicants(e.target.value)}
                  className="w-full border rounded-xl p-3 mt-2"
                />
              </label>

            </div>
          </div>

          <div>
            <h2 className="font-black text-lg mb-4">Your contact information</h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="border rounded-xl p-3"
              />

              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="border rounded-xl p-3"
              />

              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number"
                className="border rounded-xl p-3 sm:col-span-2"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-sm">Additional information</label>
            <textarea
              rows="4"
              value={requests}
              onChange={(e) => setRequests(e.target.value)}
              placeholder="Tell us about your visa situation or any assistance you require..."
              className="w-full border rounded-xl p-3 mt-2"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Submitting...
              </>
            ) : (
              "Submit visa assistance request"
            )}
          </button>

          <p className="text-xs text-slate-400">
            Submitting this form does not guarantee visa approval.
            Visa decisions are made by the relevant embassy or immigration authority.
          </p>

        </form>
      </div>
    </section>
  );
};

export default VisaBooking;
