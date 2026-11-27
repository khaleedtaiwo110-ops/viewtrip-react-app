
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plane, Hotel, MapPin, Globe, User, Mail, Phone,
  Calendar, Users, ArrowLeft, CheckCircle2, ShieldCheck,
  ClipboardList, Loader2
} from "lucide-react";
import AdBanner from "../componentss/adsgoogle";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://view-trip-travels-app.onrender.com";

const Booking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);

  const preselectedFlight = queryParams.get("flight") || "";
  const preselectedHotel = queryParams.get("hotel") || "";
  const preselectedTour = queryParams.get("tour") || "";
  const tourId = queryParams.get("tourId") || "";
  const preselectedCountry = queryParams.get("country") || "";
  const preselectedPrice = queryParams.get("price") || "";
  const checkInParam = queryParams.get("checkIn") || "";
  const checkOutParam = queryParams.get("checkOut") || "";
  const guestsParam = queryParams.get("guests") || 1;

  const initialType = preselectedFlight ? "flight"
    : preselectedHotel ? "hotel"
    : (preselectedTour || tourId) ? "tour"
    : preselectedCountry ? "visa"
    : "";

  const initialItem = preselectedFlight || preselectedHotel ||
    preselectedTour || preselectedCountry;

  const [bookingType, setBookingType] = useState(initialType);
  const [itemName, setItemName] = useState(initialItem);
  const [price, setPrice] = useState(preselectedPrice);
  const [selectedTour, setSelectedTour] = useState(null);
  const [tourLoading, setTourLoading] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [travelDate, setTravelDate] = useState("");
  const [checkIn, setCheckIn] = useState(checkInParam);
  const [checkOut, setCheckOut] = useState(checkOutParam);
  const [passengers, setPassengers] = useState(1);
  const [guests, setGuests] = useState(guestsParam);
  const [travelClass, setTravelClass] = useState("ECONOMY");
  const [travelers, setTravelers] = useState(1);
  const [nationality, setNationality] = useState("Nigerian");
  const [specialRequests, setSpecialRequests] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Load customer information if the customer is logged in.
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
        console.log("No customer session found.");
      }
    };

    loadCustomer();
  }, []);

  useEffect(() => {
    if (!tourId) return;

    const fetchSelectedTour = async () => {
      try {
        setTourLoading(true);

        const response = await fetch(
          `${API_URL}/api/destinations/${tourId}`
        );

        if (!response.ok) {
          throw new Error("Could not load selected tour.");
        }

        const data = await response.json();
        const tour = data.destination || data.dest || data;

        setSelectedTour(tour);
        setItemName(tour.title || "");
        setPrice(String(tour.price ?? ""));
      } catch (error) {
        console.error("Tour loading error:", error);
      } finally {
        setTourLoading(false);
      }
    };

  fetchSelectedTour();
}, [tourId]);

  const bookingOptions = [
    { value: "flight", label: "Flight", icon: Plane },
    { value: "hotel", label: "Hotel", icon: Hotel },
    { value: "tour", label: "Tour", icon: MapPin },
    { value: "visa", label: "Visa", icon: Globe }
  ];

  const handleTypeChange = (type) => {
    setBookingType(type);
    setItemName("");
    setPrice("");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!bookingType || !itemName.trim()) {
      setError("Please select a booking type and enter the service you want.");
      return;
    }

    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete your contact information.");
      return;
    }

    if (bookingType === "hotel" && checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      type: bookingType,
      itemName: itemName.trim(),
      totalPrice: price,
      specialRequests
    };

    if (bookingType === "flight") {
      info.travelDate = travelDate;
      info.passengers = Number(passengers);
      info.travelClass = travelClass;
    }

    if (bookingType === "hotel") {
      info.checkIn = checkIn;
      info.checkOut = checkOut;
      info.guests = Number(guests);
    }

    if (bookingType === "tour") {
      info.travelDate = travelDate;
      info.travelers = Number(travelers);
    }

    if (bookingType === "visa") {
      info.travelDate = travelDate;
      info.nationality = nationality;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/send-booking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(info)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Booking submission failed. Please try again.");
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (err) {
      console.error("Booking error:", err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const numericPrice = Number(
    String(price).replace(/[₦,\s]/g, "")
  );

  const formattedPrice = price && Number.isFinite(numericPrice)
    ? `₦${numericPrice.toLocaleString("en-NG")}`
    : "To be confirmed";

  if (submitted) {
    return (
      <section className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-16">
        <div className="bg-white max-w-xl w-full rounded-3xl shadow-xl p-8 md:p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={42} />
          </div>

          <p className="text-sm font-bold text-green-600 uppercase tracking-widest mb-3">
            Request received
          </p>

          <h1 className="text-3xl font-black text-slate-900 mb-4">
            Thank you, {name.split(" ")[0]}!
          </h1>

          <p className="text-slate-600 leading-relaxed mb-8">
            Your {bookingType} booking request for <strong>{itemName}</strong> has been submitted successfully.
            Our team will review your request and contact you using the details provided.
          </p>

          <div className="bg-slate-50 rounded-2xl p-5 text-left mb-8 space-y-3">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Service</span>
              <strong className="text-slate-800 text-right">{bookingType}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Selection</span>
              <strong className="text-slate-800 text-right">{itemName}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Price</span>
              <strong className="text-slate-800">{formattedPrice}</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Email</span>
              <strong className="text-slate-800 text-right break-all">{email}</strong>
            </div>
          </div>

          <p className="text-xs text-slate-500 mb-6">
            This is a booking request, not a confirmed ticket, hotel reservation or visa approval.
          </p>

          <button
            onClick={() => navigate("/")}
            className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-4 rounded-xl transition"
          >
            Back to homepage
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-slate-50 py-12 md:py-20">
      <div className="max-w-6xl mx-auto px-4">

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-blue-700 font-semibold mb-8"
        >
          <ArrowLeft size={18} />
          Go back
        </button>

        <div className="grid lg:grid-cols-3 gap-8 items-start">

          {/* Main booking form */}
          <div className="lg:col-span-2">
            <div className="mb-8">
              <p className="text-blue-700 font-bold uppercase tracking-widest text-xs mb-2">
                ViewTrip Travels
              </p>
              <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">
                Complete your booking
              </h1>
              <p className="text-slate-500">
                Provide your details and our team will help arrange your travel.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-8">

              {/* Booking type */}
              <div>
                <h2 className="font-black text-lg text-slate-900 mb-4 flex items-center gap-2">
                  <ClipboardList className="text-blue-700" size={20} />
                  What are you booking?
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {bookingOptions.map((option) => {
                    const Icon = option.icon;
                    const active = bookingType === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleTypeChange(option.value)}
                        className={`border rounded-2xl p-4 flex flex-col items-center gap-2 transition ${
                          active
                            ? "border-blue-700 bg-blue-50 text-blue-700 ring-2 ring-blue-100"
                            : "border-slate-200 text-slate-500 hover:border-blue-300"
                        }`}
                      >
                        <Icon size={23} />
                        <span className="font-bold text-sm">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Contact information */}
              <div>
                <h2 className="font-black text-lg text-slate-900 mb-4 flex items-center gap-2">
                  <User className="text-blue-700" size={20} />
                  Your information
                </h2>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Full name</label>
                    <div className="relative">
                      <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        required
                        className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Email address</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Phone number</label>
                    <div className="relative">
                      <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Your contact number"
                        required
                        className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Selected service */}
              <div>
                <h2 className="font-black text-lg text-slate-900 mb-4 flex items-center gap-2">
                  <MapPin className="text-blue-700" size={20} />
                  Travel details
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      {bookingType === "flight" ? "Flight / Route" :
                       bookingType === "hotel" ? "Hotel name / Location" :
                       bookingType === "tour" ? "Tour / Package name" :
                       bookingType === "visa" ? "Destination country" :
                       "What would you like to book?"}
                    </label>
                    <input
                      type="text"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder={
                        bookingType === "flight" ? "e.g. Lagos to London" :
                        bookingType === "hotel" ? "Enter hotel name or destination" :
                        bookingType === "tour" ? "Enter tour package" :
                        bookingType === "visa" ? "Enter destination country" :
                        "Select a booking type above"
                      }
                      required
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-600"
                    />
                  </div>

                  {bookingType === "flight" && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Travel date</label>
                        <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Passengers</label>
                        <input type="number" min="1" value={passengers} onChange={(e) => setPassengers(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-bold text-slate-700 mb-2">Travel class</label>
                        <select value={travelClass} onChange={(e) => setTravelClass(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3">
                          <option value="ECONOMY">Economy</option>
                          <option value="BUSINESS">Business</option>
                          <option value="FIRST">First class</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {bookingType === "hotel" && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Check-in</label>
                        <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Check-out</label>
                        <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-bold text-slate-700 mb-2">Number of guests</label>
                        <input type="number" min="1" value={guests} onChange={(e) => setGuests(e.target.value)} required className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                    </div>
                  )}

                  {bookingType === "tour" && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Preferred travel date</label>
                        <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Number of travellers</label>
                        <input type="number" min="1" value={travelers} onChange={(e) => setTravelers(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                    </div>
                  )}

                  {bookingType === "visa" && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Your nationality</label>
                        <input type="text" value={nationality} onChange={(e) => setNationality(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Expected travel date</label>
                        <input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-3" />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Additional requests (optional)</label>
                    <textarea
                      rows="3"
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Tell us about any preferences or special requirements..."
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-blue-600 resize-none"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl flex items-center justify-center gap-2 transition shadow-lg shadow-orange-100"
              >
                {loading ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Submitting request...
                  </>
                ) : (
                  "SUBMIT BOOKING REQUEST"
                )}
              </button>

              <p className="text-center text-xs text-slate-400">
                Submitting this form does not charge you or confirm a reservation.
              </p>
            </form>
          </div>

          {/* Booking summary */}
          <aside className="lg:sticky lg:top-8 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
              <h2 className="font-black text-xl text-slate-900 mb-6">Booking summary</h2>

              <div className="bg-blue-50 rounded-2xl p-5 mb-5">
                <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">
                  Selected service
                </p>
                <p className="text-xl font-black text-slate-900 capitalize">
                  {bookingType || "Not selected"}
                </p>
                <p className="text-sm text-slate-600 mt-1 break-words">
                  {itemName || "Your selection will appear here"}
                </p>
              </div>

              {tourLoading && (
  <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
    <Loader2 size={16} className="animate-spin" />
    Loading tour details...
  </div>
)}

{selectedTour && bookingType === "tour" && (
  <div className="mb-5 space-y-3">
    {selectedTour.image && (
      <img
        src={selectedTour.image}
        alt={selectedTour.title}
        className="w-full h-44 object-cover rounded-2xl"
      />
    )}

    <div className="space-y-2">
      {selectedTour.location && (
        <p className="text-sm text-slate-600 flex items-center gap-2">
          <MapPin size={16} className="text-blue-700" />
          {selectedTour.location}
        </p>
      )}

      {selectedTour.duration && (
        <p className="text-sm text-slate-600">
          **Duration:** {selectedTour.duration}
        </p>
      )}

      {selectedTour.description && (
        <p className="text-sm text-slate-500 leading-relaxed">
          {selectedTour.description}
        </p>
      )}
    </div>
  </div>
)}

              <div className="space-y-4 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Price</span>
                  <strong className="text-slate-900">{formattedPrice}</strong>
                </div>

                {bookingType === "flight" && (
                  <>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Passengers</span>
                      <strong>{passengers}</strong>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Class</span>
                      <strong>{travelClass}</strong>
                    </div>
                  </>
                )}

                {bookingType === "hotel" && (
                  <>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Check-in</span>
                      <strong>{checkIn || "Not selected"}</strong>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Check-out</span>
                      <strong>{checkOut || "Not selected"}</strong>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Guests</span>
                      <strong>{guests}</strong>
                    </div>
                  </>
                )}

                {bookingType === "tour" && (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Travellers</span>
                    <strong>{travelers}</strong>
                  </div>
                )}

                {travelDate && bookingType !== "hotel" && (
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">Travel date</span>
                    <strong>{travelDate}</strong>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 mt-6 pt-5 flex justify-between items-center gap-3">
                <span className="font-bold text-slate-700">Estimated total</span>
                <span className="text-xl font-black text-blue-700">{formattedPrice}</span>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <ShieldCheck className="text-green-400" size={25} />
                <h3 className="font-bold">Travel with confidence</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Your request will be reviewed by the ViewTrip team. We will contact you to discuss availability, final pricing and the next steps.
              </p>
            </div>
          </aside>
        </div>

        <div className="mt-12">
          <AdBanner />
        </div>
      </div>
    </section>
  );
};

export default Booking;
