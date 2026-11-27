
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Plane,
  CalendarDays,
  Ticket,
  LogOut,
  Headphones,
  Loader2,
  ArrowRight,
  ShieldCheck,
  RefreshCw
} from "lucide-react";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://view-trip-travels-app.onrender.com";

const formatDate = (date) => {
  if (!date) return "Date to be confirmed";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const getBookingDate = (booking) =>
  booking.travelDate || booking.checkIn || "";

export default function CustomerDashboard() {
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingError, setBookingError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const customerResponse = await fetch(`${API_URL}/api/customer/me`, {
          credentials: "include"
        });

        if (!customerResponse.ok) {
          navigate("/account", { replace: true });
          return;
        }

        const customerData = await customerResponse.json();

        if (!customerData.success) {
          navigate("/account", { replace: true });
          return;
        }

        setCustomer(customerData.customer);
        setLoading(false);

        try {
          const bookingsResponse = await fetch(
            `${API_URL}/api/customer/bookings`,
            { credentials: "include" }
          );

          const bookingsData = await bookingsResponse.json();

          if (!bookingsResponse.ok || !bookingsData.success) {
            throw new Error(
              bookingsData.message || "Unable to load your bookings."
            );
          }

          setBookings(bookingsData.bookings || []);
        } catch (error) {
          console.error("Bookings loading error:", error);
          setBookingError(error.message);
        } finally {
          setBookingsLoading(false);
        }
      } catch (error) {
        console.error("Dashboard loading error:", error);
        navigate("/account", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await fetch(`${API_URL}/api/customer/logout`, {
        method: "POST",
        credentials: "include"
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      navigate("/account", { replace: true });
      window.location.reload();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-orange-500" size={40} />
      </div>
    );
  }

  if (!customer) return null;

  const firstName = customer.name?.split(" ")[0] || "Traveler";

  const upcomingBookings = bookings.filter((booking) => {
    const date = getBookingDate(booking);

    return (
      date &&
      new Date(date) >= new Date(new Date().setHours(0, 0, 0, 0)) &&
      booking.status !== "Cancelled"
    );
  });

  const dashboardCards = [
    {
      title: "My Bookings",
      description: "View and manage your travel bookings.",
      icon: Ticket,
      path: "/account/bookings",
      color: "bg-blue-50 text-blue-700"
    },
    {
      title: "My Trips",
      description: "Keep track of your upcoming journeys.",
      icon: Plane,
      path: "/account/trips",
      color: "bg-orange-50 text-orange-600"
    },
    {
      title: "My Profile",
      description: "View your personal account details.",
      icon: UserRound,
      path: "/account/profile",
      color: "bg-purple-50 text-purple-700"
    },
    {
      title: "Travel Support",
      description: "Get assistance with your travel plans.",
      icon: Headphones,
      path: "/contact",
      color: "bg-green-50 text-green-700"
    }
  ];

  const recentBookings = bookings.slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-50 pt-36 pb-16 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">
          <div>
            <p className="text-orange-500 font-bold text-sm uppercase tracking-wider mb-2">
              Customer Dashboard
            </p>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900">
              Welcome back, {firstName}!
            </h1>

            <p className="text-gray-500 mt-2">
              Manage your account and keep your travel plans organised.
            </p>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center justify-center gap-2 border border-gray-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-gray-600 px-5 py-3 rounded-xl font-semibold transition disabled:opacity-60"
          >
            <LogOut size={18} />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>

        {/* CUSTOMER PROFILE */}
        <div className="bg-gradient-to-r from-blue-950 to-blue-800 rounded-3xl p-7 sm:p-10 text-white mb-8 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 flex items-center justify-center text-orange-400">
                <UserRound size={38} />
              </div>

              <div>
                <p className="text-blue-200 text-sm mb-1">
                  Your ViewTrip account
                </p>
                <h2 className="text-xl sm:text-2xl font-bold">
                  {customer.name}
                </h2>
                <p className="text-blue-200 text-sm mt-1">
                  {customer.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-3 text-sm">
              <ShieldCheck className="text-green-400" size={20} />
              Account active
            </div>
          </div>
        </div>

        {/* QUICK STATS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-500 text-sm font-medium">
                Total bookings
              </p>
              <Ticket className="text-blue-600" size={22} />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900">
              {bookingsLoading ? "..." : bookings.length}
            </h3>
            <p className="text-xs text-gray-400 mt-2">
              All your booking requests
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-500 text-sm font-medium">
                Upcoming trips
              </p>
              <Plane className="text-orange-500" size={22} />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900">
              {bookingsLoading ? "..." : upcomingBookings.length}
            </h3>
            <p className="text-xs text-gray-400 mt-2">
              Future travel dates on your bookings
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-500 text-sm font-medium">
                Account status
              </p>
              <ShieldCheck className="text-green-600" size={22} />
            </div>
            <h3 className="text-2xl font-extrabold text-green-600">
              Active
            </h3>
            <p className="text-xs text-gray-400 mt-2">
              Your account is ready
            </p>
          </div>
        </div>

        {/* DASHBOARD MENU */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-5">
            Your account
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {dashboardCards.map((card) => {
              const Icon = card.icon;

              return (
                <button
                  key={card.title}
                  onClick={() => navigate(card.path)}
                  className="bg-white border border-gray-100 rounded-2xl p-6 text-left shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all group"
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${card.color}`}>
                    <Icon size={23} />
                  </div>

                  <h3 className="font-bold text-gray-900 mb-2">
                    {card.title}
                  </h3>

                  <p className="text-sm text-gray-500 leading-6">
                    {card.description}
                  </p>

                  <div className="flex items-center gap-2 text-orange-500 text-sm font-semibold mt-5">
                    Explore
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RECENT BOOKINGS */}
        <div className="bg-white border border-gray-100 rounded-2xl p-7 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Recent bookings
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Your latest ViewTrip booking requests.
              </p>
            </div>

            {bookings.length > 0 && (
              <button
                onClick={() => navigate("/account/bookings")}
                className="text-orange-500 font-semibold text-sm flex items-center gap-2"
              >
                View all <ArrowRight size={16} />
              </button>
            )}
          </div>

          {bookingsLoading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="animate-spin text-orange-500" size={30} />
            </div>
          ) : bookingError ? (
            <div className="text-center py-8">
              <p className="text-red-500 mb-3">{bookingError}</p>
              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 text-orange-500 font-semibold"
              >
                <RefreshCw size={16} /> Try again
              </button>
            </div>
          ) : recentBookings.length > 0 ? (
            <div className="space-y-4">
              {recentBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="border border-gray-100 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0">
                      <Ticket size={21} />
                    </div>

                    <div>
                      <h3 className="font-bold text-gray-900">
                        {booking.itemName}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1 capitalize">
                        {booking.type} · {formatDate(getBookingDate(booking))}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Reference: {booking.bookingReference}
                      </p>
                    </div>
                  </div>

                  <span className={`text-xs font-bold px-3 py-2 rounded-full w-fit ${
                    booking.status === "Confirmed"
                      ? "bg-green-50 text-green-700"
                      : booking.status === "Cancelled"
                      ? "bg-red-50 text-red-700"
                      : booking.status === "Processing"
                      ? "bg-blue-50 text-blue-700"
                      : "bg-amber-50 text-amber-700"
                  }`}>
                    {booking.status || "Pending"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center mb-5">
                <CalendarDays size={30} />
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-2">
                No bookings yet
              </h3>

              <p className="text-gray-500 max-w-lg mx-auto mb-6">
                Your booking requests will appear here once you make them
                while signed in to your ViewTrip account.
              </p>

              <button
                onClick={() => navigate("/")}
                className="bg-orange-500 hover:bg-orange-600 text-white px-7 py-3 rounded-xl font-bold transition"
              >
                Explore ViewTrip
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
