
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ticket,
  ArrowLeft,
  CalendarDays,
  Plane,
  Hotel,
  MapPin,
  FileText,
  Loader2,
  RefreshCw
} from "lucide-react";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://view-trip-travels-app.onrender.com";

const formatDate = (date) => {
  if (!date) return "To be confirmed";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
};

const statusStyle = {
  Pending: "bg-amber-50 text-amber-700",
  Processing: "bg-blue-50 text-blue-700",
  Confirmed: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700"
};

const getBookingIcon = (type) => {
  switch (type) {
    case "flight":
      return Plane;
    case "hotel":
      return Hotel;
    case "tour":
      return MapPin;
    default:
      return FileText;
  }
};

export default function CustomerBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/customer/bookings`, {
        credentials: "include"
      });

      const data = await response.json();

      if (response.status === 401) {
        navigate("/account", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings || []);
    } catch (err) {
      console.error("Bookings error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 px-4 sm:px-6 pt-10 pb-16">
      <div className="max-w-6xl mx-auto">

        <button
          onClick={() => navigate("/account/dashboard")}
          className="flex items-center gap-2 text-gray-500 hover:text-orange-500 font-semibold mb-8 transition"
        >
          <ArrowLeft size={18} />
          Back to dashboard
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">
          <div>
            <p className="text-orange-500 uppercase tracking-wider text-sm font-bold mb-2">
              Your travel account
            </p>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900">
              My Bookings
            </h1>

            <p className="text-gray-500 mt-2">
              View and track all your ViewTrip booking requests.
            </p>
          </div>

          <button
            onClick={loadBookings}
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 px-5 py-3 rounded-xl font-semibold text-gray-700 hover:border-orange-300 transition disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-sm text-gray-500 mb-2">Total bookings</p>
            <h2 className="text-3xl font-extrabold text-gray-900">
              {loading ? "..." : bookings.length}
            </h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-sm text-gray-500 mb-2">Pending requests</p>
            <h2 className="text-3xl font-extrabold text-amber-600">
              {loading ? "..." : bookings.filter(b => b.status === "Pending").length}
            </h2>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-5">
            <p className="text-sm text-gray-500 mb-2">Confirmed bookings</p>
            <h2 className="text-3xl font-extrabold text-green-600">
              {loading ? "..." : bookings.filter(b => b.status === "Confirmed").length}
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-16 flex justify-center">
            <Loader2 className="animate-spin text-orange-500" size={38} />
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl p-10 text-center">
            <p className="text-red-500 mb-5">{error}</p>
            <button
              onClick={loadBookings}
              className="bg-orange-500 text-white px-6 py-3 rounded-xl font-bold"
            >
              Try again
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mb-5">
              <Ticket size={30} />
            </div>

            <h2 className="text-xl font-bold text-gray-900 mb-2">
              No bookings found
            </h2>

            <p className="text-gray-500 max-w-md mx-auto mb-6">
              Your booking requests will appear here when you book a flight,
              hotel, tour or visa service while logged in.
            </p>

            <button
              onClick={() => navigate("/")}
              className="bg-orange-500 hover:bg-orange-600 text-white px-7 py-3 rounded-xl font-bold"
            >
              Explore ViewTrip
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {bookings.map((booking) => {
              const Icon = getBookingIcon(booking.type);

              return (
                <div
                  key={booking._id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-7"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                        <Icon size={23} />
                      </div>

                      <div>
                        <p className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">
                          {booking.type} booking
                        </p>

                        <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                          {booking.itemName}
                        </h2>

                        <p className="text-sm text-gray-500 mt-2">
                          Reference: <span className="font-semibold text-gray-700">{booking.bookingReference}</span>
                        </p>
                      </div>
                    </div>

                    <span className={`text-xs font-bold px-4 py-2 rounded-full w-fit ${statusStyle[booking.status] || statusStyle.Pending}`}>
                      {booking.status || "Pending"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 border-t border-gray-100 mt-6 pt-6">
                    <div className="flex items-center gap-3">
                      <CalendarDays className="text-orange-500" size={20} />
                      <div>
                        <p className="text-xs text-gray-400">Travel date</p>
                        <p className="text-sm font-semibold text-gray-800">
                          {formatDate(booking.travelDate || booking.checkIn)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Ticket className="text-orange-500" size={20} />
                      <div>
                        <p className="text-xs text-gray-400">Booking type</p>
                        <p className="text-sm font-semibold text-gray-800 capitalize">
                          {booking.type}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <FileText className="text-orange-500" size={20} />
                      <div>
                        <p className="text-xs text-gray-400">Request submitted</p>
                        <p className="text-sm font-semibold text-gray-800">
                          {formatDate(booking.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {booking.checkOut && (
                    <p className="text-sm text-gray-500 mt-5">
                      Check-out: <span className="font-semibold text-gray-800">{formatDate(booking.checkOut)}</span>
                    </p>
                  )}

                  {booking.totalPrice && (
                    <div className="border-t border-gray-100 mt-6 pt-5 flex justify-between items-center">
                      <span className="text-sm text-gray-500">Estimated price</span>
                      <span className="font-extrabold text-gray-900">
                        {booking.totalPrice}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
