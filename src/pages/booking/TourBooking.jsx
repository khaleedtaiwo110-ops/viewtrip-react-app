
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MapPin, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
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

        const response = await fetch(`${API_URL}/api/destinations/${tourId}`);
        if (!response.ok) throw new Error("Could not load this tour.");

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!tourName.trim() || !name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (Number(travelers) < 1) {
      setError("Enter at least one traveller.");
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
      totalPrice: tour?.price ?? params.get("price") ?? null,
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
        throw new Error(data.message || "Could not submit tour request.");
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
            Your tour request has been received. Our team will contact you with the next steps.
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
          <MapPin className="text-blue-700 mb-3" size={30} />
          <h1 className="text-3xl font-black text-slate-900">Tour booking</h1>
          <p className="text-slate-500 mt-2">Choose your travel date and tell us who is travelling.</p>
        </div>

        {loadingTour && <p className="text-slate-500 mb-4">Loading tour details...</p>}

        {tour?.image && (
          <img src={tour.image} alt={tour.title || "Selected tour"} className="w-full h-56 object-cover rounded-2xl mb-6" />
        )}

        {tour?.description && (
          <p className="text-slate-600 mb-6">{tour.description}</p>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm space-y-7">

          <div>
            <h2 className="font-black text-lg mb-4">Selected tour</h2>
            <input required value={tourName} onChange={(e) => setTourName(e.target.value)} placeholder="Tour or package name" className="w-full border rounded-xl p-3" />
            {tour?.location && <p className="text-sm text-slate-500 mt-2">Location: {tour.location}</p>}
            {tour?.duration && <p className="text-sm text-slate-500 mt-1">Duration: {tour.duration}</p>}
          </div>

          <div>
            <h2 className="font-black text-lg mb-4">Travel details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="text-sm font-bold">
                Preferred travel date
                <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="w-full border rounded-xl p-3 mt-2" />
              </label>

              <label className="text-sm font-bold">
                Number of travellers
                <input type="number" min="1" value={travelers} onChange={(e) => setTravelers(e.target.value)} className="w-full border rounded-xl p-3 mt-2" />
              </label>
            </div>
          </div>

          <div>
            <h2 className="font-black text-lg mb-4">Contact information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="border rounded-xl p-3" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="border rounded-xl p-3" />
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="border rounded-xl p-3 sm:col-span-2" />
            </div>
          </div>

          <div>
            <label className="font-bold text-sm">Additional requests</label>
            <textarea rows="3" value={requests} onChange={(e) => setRequests(e.target.value)} placeholder="Tell us about your preferences..." className="w-full border rounded-xl p-3 mt-2" />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button disabled={loading || loadingTour} className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2">
            {loading ? <><Loader2 className="animate-spin" size={18} /> Submitting...</> : "Submit tour booking request"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default TourBooking;
