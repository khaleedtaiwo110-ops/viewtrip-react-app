
import React, { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Ticket,
  CalendarDays,
  UserRound,
  Loader2,
  ChevronDown
} from "lucide-react";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://view-trip-travels-app.onrender.com";

const STATUSES = ["Pending", "Processing", "Confirmed", "Cancelled"];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700",
  Processing: "bg-blue-50 text-blue-700",
  Confirmed: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700"
};

export default function BookingManagement() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);

  const loadBookings = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/admin/bookings`, {
        credentials: "include"
      });

      const data = await response.json();

      if (response.status === 401) {
        setError("Your admin session has expired. Please log in again.");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings || []);
    } catch (err) {
      console.error("Admin bookings error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const updateStatus = async (bookingId, status) => {
    setUpdatingId(bookingId);

    try {
      const response = await fetch(
        `${API_URL}/api/admin/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Status update failed.");
      }

      setBookings((previous) =>
        previous.map((booking) =>
          booking._id === bookingId
            ? { ...booking, status: data.booking.status }
            : booking
        )
      );
    } catch (err) {
      console.error("Status update error:", err);
      window.alert(err.message || "Could not update booking status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      booking.name?.toLowerCase().includes(searchText) ||
      booking.email?.toLowerCase().includes(searchText) ||
      booking.bookingReference?.toLowerCase().includes(searchText) ||
      booking.itemName?.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" || booking.status === statusFilter;

    const matchesType =
      typeFilter === "All" || booking.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const formatDate = (date) => {
    if (!date) return "Not specified";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-orange-500 mb-2">
            Reservations
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Booking Management
          </h1>
          <p className="text-gray-500 mt-2">
            Review customer requests and manage their booking statuses.
          </p>
        </div>

        <button
          onClick={loadBookings}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-white border border-gray-200 rounded-xl px-5 py-3 font-semibold text-gray-700 hover:border-orange-300 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {[
          { label: "All bookings", count: bookings.length },
          { label: "Pending", count: bookings.filter(b => b.status === "Pending").length },
          { label: "Processing", count: bookings.filter(b => b.status === "Processing").length },
          { label: "Confirmed", count: bookings.filter(b => b.status === "Confirmed").length }
        ].map((item) => (
          <div key={item.label} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-2">
              {loading ? "..." : item.count}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-4 mb-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or reference..."
              className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-3 outline-none focus:border-orange-400"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-orange-400"
          >
            <option value="All">All statuses</option>
            {STATUSES.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-orange-400 capitalize"
          >
            <option value="All">All booking types</option>
            {["flight", "hotel", "tour", "visa"].map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-16 flex justify-center">
          <Loader2 className="animate-spin text-orange-500" size={36} />
        </div>
      ) : error ? (
        <div className="bg-white rounded-xl p-10 text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={loadBookings}
            className="bg-orange-500 text-white px-5 py-3 rounded-lg font-semibold"
          >
            Try again
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-gray-100">
          <Ticket className="mx-auto text-gray-300 mb-4" size={38} />
          <h2 className="font-bold text-gray-900 text-lg">No bookings found</h2>
          <p className="text-gray-500 text-sm mt-2">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <div
              key={booking._id}
              className="bg-white border border-gray-100 rounded-xl p-5 sm:p-6 shadow-sm"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                      {booking.type}
                    </span>
                    <span className="text-xs text-gray-400">
                      {booking.bookingReference}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-gray-900">
                    {booking.itemName}
                  </h2>

                  <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3 mt-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <UserRound size={16} className="text-gray-400" />
                      {booking.name}
                    </div>
                    <div className="text-sm text-gray-600 break-all">
                      {booking.email}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <CalendarDays size={16} className="text-gray-400" />
                      {formatDate(booking.travelDate || booking.checkIn)}
                    </div>
                    <div className="text-sm text-gray-600">
                      Submitted: {formatDate(booking.createdAt)}
                    </div>
                  </div>

                  {booking.phone && (
                    <p className="text-sm text-gray-500 mt-3">
                      Phone: {booking.phone}
                    </p>
                  )}

                  {booking.specialRequests && (
                    <div className="mt-4 bg-slate-50 rounded-lg p-3">
                      <p className="text-xs font-bold text-gray-500 mb-1">
                        SPECIAL REQUESTS
                      </p>
                      <p className="text-sm text-gray-700">
                        {booking.specialRequests}
                      </p>
                    </div>
                  )}
                </div>

                <div className="lg:min-w-44">
                  <label className="block text-xs font-bold text-gray-500 mb-2">
                    BOOKING STATUS
                  </label>

                  <div className="relative">
                    <select
                      value={booking.status || "Pending"}
                      disabled={updatingId === booking._id}
                      onChange={(e) => updateStatus(booking._id, e.target.value)}
                      className={`w-full appearance-none rounded-lg px-4 py-3 pr-9 text-sm font-bold outline-none disabled:opacity-60 ${
                        statusStyles[booking.status] || statusStyles.Pending
                      }`}
                    >
                      {STATUSES.map(status => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                  </div>

                  {updatingId === booking._id && (
                    <p className="text-xs text-gray-400 mt-2">
                      Updating status...
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-gray-400 mt-5">
        Showing {filteredBookings.length} of {bookings.length} bookings.
      </p>
    </div>
  );
}
