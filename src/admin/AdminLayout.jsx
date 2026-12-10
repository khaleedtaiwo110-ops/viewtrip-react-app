
import React, { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import API_URL from "../config/api";

function AdminLayout() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch(`${API_URL}/api/admin/me`, {
          method: "GET",
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          navigate("/admin/login", { replace: true });
          return;
        }

        setAdmin(data.admin);
      } catch (err) {
        setError("Unable to connect to the server. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await fetch(`${API_URL}/api/admin/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      navigate("/admin/login", { replace: true });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Checking admin session...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="bg-blue-900 text-white px-5 py-2 rounded-lg"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!admin) return null;

  const menuItems = [
    { label: "Overview", path: "/admin", icon: "📊" },
    { label: "Booking Management", path: "/admin/bookings", icon: "📋" },
    { label: "Customer Management", path: "/admin/customers", icon: "👥" },
    { label: "Visa Management", path: "/admin/visas", icon: "🛂" },
    { label: "Tour Packages", path: "/admin/tours", icon: "🌍" },
    { label: "Destinations", path: "/admin/destinations", icon: "📍" },
    { label: "Flight Information", path: "/admin/flights", icon: "✈️" },
    { label: "Support Inbox", path: "/admin/support", icon: "💬" },
    { label: "Settings", path: "/admin/settings", icon: "⚙️" },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <aside className="w-64 bg-slate-950 text-white flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-2xl font-bold">ViewTrip</h1>
          <p className="text-sm text-slate-400 mt-1">Admin Dashboard</p>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <p className="text-xs text-slate-400 mb-3">{admin.email}</p>

          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-3 rounded-lg text-red-400 hover:bg-slate-800 transition"
          >
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="bg-white border-b px-8 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Administration
            </h2>
            <p className="text-sm text-gray-500">
              Manage your ViewTrip website
            </p>
          </div>

          <span className="text-sm text-gray-600">Administrator</span>
        </header>

        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AdminLayout;
