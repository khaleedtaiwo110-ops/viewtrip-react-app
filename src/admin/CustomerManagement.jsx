
import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  Mail,
  Phone,
  Calendar,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  ClipboardList
} from "lucide-react";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://view-trip-travels-app.onrender.com";

function CustomerManagement() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedCustomer, setExpandedCustomer] = useState(null);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/admin/customers`, {
        credentials: "include"
      });

      const data = await response.json();

      if (response.status === 401) {
        throw new Error("Your admin session has expired. Please log in again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load customers.");
      }

      setCustomers(data.customers || []);
    } catch (err) {
      console.error("Admin customers error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.email,
        customer.phone
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [customers, search]);

  const totalBookings = customers.reduce(
    (total, customer) => total + (customer.bookingCount || 0),
    0
  );

  const formatDate = (date) => {
    if (!date) return "Not provided";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };
  const formatNaira = (amount = 0) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(amount);
  };

  const statusStyle = (status) => {
    const styles = {
      Pending: "bg-amber-100 text-amber-700",
      Processing: "bg-blue-100 text-blue-700",
      Confirmed: "bg-green-100 text-green-700",
      Cancelled: "bg-red-100 text-red-700"
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <Loader2 className="animate-spin text-blue-800" size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border rounded-xl p-8 text-center">
        <p className="text-red-600 mb-5">{error}</p>
        <button
          onClick={loadCustomers}
          className="bg-blue-900 text-white px-5 py-2.5 rounded-lg"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Customer Management
          </h1>
          <p className="text-gray-500 mt-2">
            View registered customers and their booking history.
          </p>
        </div>

        <button
          onClick={loadCustomers}
          className="flex items-center justify-center gap-2 border bg-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
  <div className="bg-white border rounded-xl p-6 shadow-sm">
    <p className="text-sm text-gray-500">Total Customers</p>
    <h2 className="text-3xl font-bold mt-3 text-gray-900">
      {customers.length}
    </h2>
  </div>

  <div className="bg-white border rounded-xl p-6 shadow-sm">
    <p className="text-sm text-gray-500">Registered Customers</p>
    <h2 className="text-3xl font-bold mt-3 text-gray-900">
      {customers.filter((customer) => customer.isRegistered).length}
    </h2>
  </div>

  <div className="bg-white border rounded-xl p-6 shadow-sm">
    <p className="text-sm text-gray-500">Guest Customers</p>
    <h2 className="text-3xl font-bold mt-3 text-gray-900">
      {customers.filter((customer) => !customer.isRegistered).length}
    </h2>
  </div>

  <div className="bg-white border rounded-xl p-6 shadow-sm">
    <p className="text-sm text-gray-500">Total Booking Requests</p>
    <h2 className="text-3xl font-bold mt-3 text-gray-900">
      {totalBookings}
    </h2>
  </div>
</div>

      <div className="bg-white border rounded-xl p-4">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email or phone..."
            className="w-full border rounded-lg py-3 pl-11 pr-4 outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filteredCustomers.length === 0 ? (
          <div className="bg-white border rounded-xl p-10 text-center">
            <Users size={36} className="mx-auto text-gray-300 mb-3" />
            <h3 className="font-semibold text-gray-800">
              No customers found
            </h3>
            <p className="text-sm text-gray-500 mt-2">
              {search
                ? "Try a different search."
                : "Registered customers will appear here."}
            </p>
          </div>
        ) : (
          filteredCustomers.map((customer) => {
            const isExpanded = expandedCustomer === customer._id;

            return (
              <div
                key={customer._id}
                className="bg-white border rounded-xl shadow-sm overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-900 flex items-center justify-center font-bold text-lg shrink-0">
                        {customer.name?.charAt(0)?.toUpperCase() || "C"}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
  <h3 className="font-semibold text-gray-900 text-lg">
    {customer.name}
  </h3>

  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
    customer.isRegistered
      ? "bg-blue-100 text-blue-700"
      : "bg-gray-100 text-gray-700"
  }`}>
    {customer.isRegistered ? "Registered" : "Guest"}
  </span>

  {customer.bookingCount > 1 && (
    <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium">
      Repeat Customer
    </span>
  )}
</div>

                        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-4 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-2">
                            <Mail size={15} />
                            {customer.email}
                          </span>

                          <span className="flex items-center gap-2">
                            <Phone size={15} />
                            {customer.phone || "No phone provided"}
                          </span>

                          <span className="flex items-center gap-2">
                            <Calendar size={15} />
                            Joined {formatDate(customer.createdAt)}
                          </span>

                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-5">
                      <div className="text-left lg:text-right">
                        <p className="text-2xl font-bold text-gray-900">
                          {customer.bookingCount || 0}
                        </p>
                        <p className="text-xs text-gray-500">
                           Bookings
                        </p>

                        <p className="text-sm font-semibold text-green-700 mt-2">
                          {formatNaira(customer.totalBookingValue)}
                        </p>
                        <p className="text-xs text-gray-400">
                          Estimated booking value
                        </p>
                      </div>

                      <button
                        onClick={() =>
                          setExpandedCustomer(
                            isExpanded ? null : customer._id
                          )
                        }
                        className="flex items-center gap-2 bg-blue-50 text-blue-900 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-100"
                      >
                        {isExpanded ? "Hide History" : "View History"}
                        {isExpanded ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t bg-gray-50 p-5">
                    <h4 className="font-semibold text-gray-800 mb-4">
                      Booking History
                    </h4>

                    {!customer.bookings?.length ? (
                      <p className="text-sm text-gray-500">
                        This customer has not made any bookings yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {customer.bookings.map((booking) => (
                          <div
                            key={booking._id}
                            className="bg-white border rounded-lg p-4"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {booking.itemName}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  {booking.bookingReference}
                                </p>
                                <p className="text-sm text-gray-500 mt-2 capitalize">
                                  {booking.type} · Submitted{" "}
                                  {formatDate(booking.createdAt)}
                                </p>
                                {booking.travelDate && (
                                  <p className="text-sm text-gray-500 mt-1">
                                    Travel date: {formatDate(booking.travelDate)}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2">
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusStyle(booking.status)}`}>
                                  {booking.status}
                                </span>

                                {booking.totalPrice && (
                                  <span className="text-sm font-semibold text-gray-800">
                                    {booking.totalPrice}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default CustomerManagement;
