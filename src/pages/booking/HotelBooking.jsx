
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Hotel, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import API_URL from "../../config/api";

const HotelBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);

  const [hotel, setHotel] = useState(
    params.get("hotel") || location.state?.hotel?.name || ""
  );
  const [checkIn, setCheckIn] = useState(params.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(params.get("checkOut") || "");
  const [guests, setGuests] = useState(Number(params.get("guests") || 1));
  const [rooms, setRooms] = useState(1);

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

    if (!hotel.trim() || !name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("Please select valid check-in and check-out dates.");
      return;
    }

    if (Number(guests) < 1 || Number(rooms) < 1) {
      setError("Guests and rooms must be at least one.");
      return;
    }

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      type: "hotel",
      itemName: hotel.trim(),
      checkIn,
      checkOut,
      guests: Number(guests),
      rooms: Number(rooms),
      totalPrice: params.get("price") || null,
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
        throw new Error(data.message || "Could not submit hotel request.");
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
            Your hotel request has been received. Our team will contact you to confirm availability and pricing.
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
          <Hotel className="text-blue-700 mb-3" size={30} />
          <h1 className="text-3xl font-black text-slate-900">Hotel booking</h1>
          <p className="text-slate-500 mt-2">Tell us where and when you need accommodation.</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm space-y-7">

          <div>
            <h2 className="font-black text-lg mb-4">Accommodation details</h2>
            <label className="block text-sm font-bold mb-2">Hotel name or destination</label>
            <input required value={hotel} onChange={(e) => setHotel(e.target.value)} placeholder="Hotel name or city" className="w-full border rounded-xl p-3" />
          </div>

          <div>
            <h2 className="font-black text-lg mb-4">Stay details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="text-sm font-bold">
                Check-in
                <input required type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-full border rounded-xl p-3 mt-2" />
              </label>

              <label className="text-sm font-bold">
                Check-out
                <input required type="date" min={checkIn || undefined} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-full border rounded-xl p-3 mt-2" />
              </label>

              <label className="text-sm font-bold">
                Guests
                <input required type="number" min="1" value={guests} onChange={(e) => setGuests(e.target.value)} className="w-full border rounded-xl p-3 mt-2" />
              </label>

              <label className="text-sm font-bold">
                Rooms
                <input required type="number" min="1" value={rooms} onChange={(e) => setRooms(e.target.value)} className="w-full border rounded-xl p-3 mt-2" />
              </label>
            </div>
          </div>

          <div>
            <h2 className="font-black text-lg mb-4">Your contact information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="border rounded-xl p-3" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="border rounded-xl p-3" />
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="border rounded-xl p-3 sm:col-span-2" />
            </div>
          </div>

          <div>
            <label className="font-bold text-sm">Additional requests</label>
            <textarea rows="3" value={requests} onChange={(e) => setRequests(e.target.value)} placeholder="Room preferences, accessibility needs, etc." className="w-full border rounded-xl p-3 mt-2" />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2">
            {loading ? <><Loader2 className="animate-spin" size={18} /> Submitting...</> : "Submit hotel booking request"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default HotelBooking;
