
import React, { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Ticket,
  CalendarDays,
  UserRound,
  Loader2,
  ChevronDown,
  ChevronUp,
  Plane,
  Hotel,
  MapPin,
  Globe,
  Users,
  Phone,
  Mail,
  CreditCard
} from "lucide-react";

import API_URL from "../config/api";

const STATUSES = ["Pending", "Processing", "Confirmed", "Cancelled"];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700",
  Processing: "bg-blue-50 text-blue-700",
  Confirmed: "bg-green-50 text-green-700",
  Cancelled: "bg-red-50 text-red-700"
};

const typeIcons = {
  flight: Plane,
  hotel: Hotel,
  tour: MapPin,
  visa: Globe
};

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

const formatLabel = (value) => {
  return String(value)
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (character) => character.toUpperCase());
};

const displayValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return "Details unavailable";
    }
  }

  return String(value);
};

function Detail({ label, value }) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return (
    <div className="min-w-0">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-sm font-medium text-gray-800 break-words">
        {displayValue(value)}
      </p>
    </div>
  );
}

function DetailSection({ title, icon: Icon, children }) {
  return (
    <div className="border-t border-gray-100 pt-4 mt-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-4">
        {Icon && <Icon size={16} className="text-orange-500" />}
        {title}
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children}
      </div>
    </div>
  );
}

function FlightDetails({ booking }) {
  const flight = booking.flightDetails;

  return (
    <>
      <DetailSection title="Flight information" icon={Plane}>
        <Detail label="Flight / Route" value={booking.itemName} />
        <Detail label="Departure date" value={formatDate(booking.travelDate)} />
        <Detail label="Return date" value={formatDate(booking.returnDate)} />
        <Detail label="Trip type" value={booking.tripType} />
        <Detail label="Passengers" value={booking.passengers} />
        <Detail label="Travel class" value={booking.travelClass} />
        <Detail label="Currency" value={booking.currency} />

        {flight && typeof flight === "object" && (
          <>
            {Object.entries(flight)
              .filter(([key, value]) =>
                value !== null &&
                value !== undefined &&
                value !== "" &&
                !["_id", "__v"].includes(key)
              )
              .slice(0, 15)
              .map(([key, value]) => (
                <Detail
                  key={key}
                  label={formatLabel(key)}
                  value={value}
                />
              ))}
          </>
        )}
      </DetailSection>

      {booking.selectedAddons?.length > 0 && (
        <DetailSection title="Selected extras">
          {booking.selectedAddons.map((addon, index) => (
            <Detail
              key={addon.id || index}
              label={`Extra ${index + 1}`}
              value={addon.name}
            />
          ))}
        </DetailSection>
      )}
    </>
  );
}

function HotelDetails({ booking }) {
  return (
    <DetailSection title="Hotel information" icon={Hotel}>
      <Detail label="Hotel" value={booking.itemName} />
      <Detail label="Check-in" value={formatDate(booking.checkIn)} />
      <Detail label="Check-out" value={formatDate(booking.checkOut)} />
      <Detail label="Guests" value={booking.guests} />
      <Detail label="Rooms" value={booking.rooms} />
      <Detail label="Currency" value={booking.currency} />
    </DetailSection>
  );
}

function TourDetails({ booking }) {
  return (
    <DetailSection title="Tour information" icon={MapPin}>
      <Detail label="Tour" value={booking.itemName} />
      <Detail label="Tour ID" value={booking.tourId} />
      <Detail label="Travel date" value={formatDate(booking.travelDate)} />
      <Detail label="Travelers" value={booking.travelers} />
      <Detail label="Currency" value={booking.currency} />
    </DetailSection>
  );
}

function VisaDetails({ booking }) {
  return (
    <DetailSection title="Visa information" icon={Globe}>
      <Detail label="Destination country" value={booking.country} />
      <Detail label="Nationality" value={booking.nationality} />
      <Detail label="Visa type" value={booking.visaType} />
      <Detail label="Applicants" value={booking.applicants} />
      <Detail label="Travel date" value={formatDate(booking.travelDate)} />
    </DetailSection>
  );
}

export default function BookingManagement() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedBookingId, setExpandedBookingId] = useState(null);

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

    const searchableValues = [
      booking.name,
      booking.email,
      booking.phone,
      booking.bookingReference,
      booking.itemName,
      booking.country,
      booking.nationality,
      booking.tourId,
      booking.visaType
    ];

    const matchesSearch = searchableValues.some((value) =>
      String(value || "").toLowerCase().includes(searchText)
    );

    const matchesStatus =
      statusFilter === "All" || booking.status === statusFilter;

    const matchesType =
      typeFilter === "All" || booking.type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const formatPrice = (booking) => {
    if (
      booking.totalPrice === null ||
      booking.totalPrice === undefined ||
      booking.totalPrice === ""
    ) {
      return "Not specified";
    }

    return `${booking.currency || "NGN"} ${booking.totalPrice}`;
  };

  const toggleDetails = (bookingId) => {
    setExpandedBookingId((current) =>
      current === bookingId ? null : bookingId
    );
  };

  return (
    <div>
      {/* HEADER */}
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
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {[
          { label: "All bookings", count: bookings.length },
          {
            label: "Pending",
            count: bookings.filter((b) => b.status === "Pending").length
          },
          {
            label: "Processing",
            count: bookings.filter((b) => b.status === "Processing").length
          },
          {
            label: "Confirmed",
            count: bookings.filter((b) => b.status === "Confirmed").length
          }
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-2">
              {loading ? "..." : item.count}
            </p>
          </div>
        ))}
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 mb-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, reference, country..."
              className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-3 outline-none focus:border-orange-400"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-orange-400"
          >
            <option value="All">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-4 py-3 outline-none focus:border-orange-400 capitalize"
          >
            <option value="All">All booking types</option>
            {["flight", "hotel", "tour", "visa"].map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* CONTENT */}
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

          <h2 className="font-bold text-gray-900 text-lg">
            No bookings found
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const TypeIcon = typeIcons[booking.type] || Ticket;
            const isExpanded = expandedBookingId === booking._id;

            return (
              <div
                key={booking._id}
                className="bg-white border border-gray-100 rounded-xl p-5 sm:p-6 shadow-sm"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  <div className="min-w-0 flex-1">
                    {/* BOOKING HEADER */}
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-600">
                        <TypeIcon size={14} />
                        {booking.type}
                      </span>

                      <span className="text-xs text-gray-400">
                        {booking.bookingReference}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-gray-900">
                      {booking.itemName}
                    </h2>

                    {/* BASIC INFORMATION */}
                    <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3 mt-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <UserRound size={16} className="text-gray-400" />
                        {booking.name}
                      </div>

                      <div className="flex items-center gap-2 text-sm text-gray-600 break-all">
                        <Mail size={16} className="text-gray-400 shrink-0" />
                        {booking.email}
                      </div>

                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CalendarDays size={16} className="text-gray-400" />
                        {formatDate(
                          booking.travelDate || booking.checkIn
                        )}
                      </div>

                      <div className="text-sm text-gray-600">
                        Submitted: {formatDate(booking.createdAt)}
                      </div>

                      {booking.phone && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone size={16} className="text-gray-400" />
                          {booking.phone}
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-sm font-bold text-gray-800">
                        <CreditCard size={16} className="text-gray-400" />
                        {formatPrice(booking)}
                      </div>
                    </div>

                    {/* EXPAND DETAILS */}
                    <button
                      type="button"
                      onClick={() => toggleDetails(booking._id)}
                      className="flex items-center gap-2 mt-5 text-sm font-bold text-orange-600 hover:text-orange-700"
                    >
                      {isExpanded ? "Hide booking details" : "View booking details"}

                      {isExpanded ? (
                        <ChevronUp size={17} />
                      ) : (
                        <ChevronDown size={17} />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-4 bg-gray-50 rounded-xl p-4 sm:p-5">
                        {/* CUSTOMER DETAILS */}
                        <DetailSection title="Customer information" icon={UserRound}>
                          <Detail label="Name" value={booking.name} />
                          <Detail label="Email" value={booking.email} />
                          <Detail label="Phone" value={booking.phone} />
                        </DetailSection>

                        {/* TYPE-SPECIFIC DETAILS */}
                        {booking.type === "flight" && (
                          <FlightDetails booking={booking} />
                        )}

                        {booking.type === "hotel" && (
                          <HotelDetails booking={booking} />
                        )}

                        {booking.type === "tour" && (
                          <TourDetails booking={booking} />
                        )}

                        {booking.type === "visa" && (
                          <VisaDetails booking={booking} />
                        )}

                        {/* PRICE AND REQUESTS */}
                        <DetailSection title="Booking summary" icon={CreditCard}>
                          <Detail label="Total price" value={formatPrice(booking)} />
                          <Detail label="Booking reference" value={booking.bookingReference} />
                          <Detail label="Current status" value={booking.status} />
                        </DetailSection>

                        {booking.specialRequests && (
                          <div className="border-t border-gray-200 pt-4 mt-4">
                            <h3 className="text-sm font-bold text-gray-800 mb-2">
                              Special requests
                            </h3>

                            <p className="text-sm text-gray-700 whitespace-pre-wrap">
                              {booking.specialRequests}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* STATUS MANAGEMENT */}
                  <div className="lg:min-w-44">
                    <label className="block text-xs font-bold text-gray-500 mb-2">
                      BOOKING STATUS
                    </label>

                    <div className="relative">
                      <select
                        value={booking.status || "Pending"}
                        disabled={updatingId === booking._id}
                        onChange={(e) =>
                          updateStatus(booking._id, e.target.value)
                        }
                        className={`w-full appearance-none rounded-lg px-4 py-3 pr-9 text-sm font-bold outline-none disabled:opacity-60 ${
                          statusStyles[booking.status] || statusStyles.Pending
                        }`}
                      >
                        {STATUSES.map((status) => (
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
            );
          })}
        </div>
      )}

      <p className="text-xs text-gray-400 mt-5">
        Showing {filteredBookings.length} of {bookings.length} bookings.
      </p>
    </div>
  );
}
