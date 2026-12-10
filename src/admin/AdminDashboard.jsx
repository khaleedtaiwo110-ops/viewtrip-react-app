
import React from "react";
import { Link } from "react-router-dom";

function AdminDashboard() {
  const sections = [
    {
      title: "Booking Management",
      description: "View customer bookings, search requests and update booking statuses.",
      icon: "📋",
      path: "/admin/bookings",
      available: true,
    },
    {
      title: "Visa Management",
      description: "Add, edit and manage visa information.",
      icon: "🛂",
      path: "/admin/visas",
      available: true,
    },
    {
      title: "Tour Packages",
      description: "Manage tour packages displayed on your website.",
      icon: "🌍",
      path: "/admin/tours",
      available: true,
    },
    {
      title: "Destinations",
      description: "Manage travel destinations and their details.",
      icon: "📍",
      path: "/admin/destinations",
      available: false,
    },
    {
      title: "Flight Information",
      description: "Manage additional flight-related content.",
      icon: "✈️",
      path: "/admin/flights",
      available: false,
    },
    {
      title: "Customer Management",
      description: "View registered customers, contact details and booking histories.",
      icon: "👥",
      path: "/admin/customers",
      available: true,
    },
    {
      title: "Customer Support",
      description: "Read customer support requests, reply to messages and resolve conversations.",
      icon: "💬",
      path: "/admin/support",
      available: true,
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Dashboard Overview
        </h1>
        <p className="text-gray-500 mt-2">
          Welcome to your ViewTrip content management system.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <p className="text-sm text-gray-500">Management Sections</p>
          <h2 className="text-3xl font-bold mt-2">{sections.length}</h2>

        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border">
          <p className="text-sm text-gray-500">Admin Account</p>
          <h2 className="text-xl font-bold mt-2 text-green-600">
            Active
          </h2>
        </div>
      </div>

      <h2 className="text-lg font-semibold text-gray-800 mb-4">
        Content Management
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {sections.map((section) => {
          const content = (
            <div className="bg-white border rounded-xl p-6 shadow-sm h-full transition-all duration-200 hover:shadow-md hover:border-blue-300">
              <div className="flex items-center gap-4 mb-4">
                <div className="text-3xl">{section.icon}</div>
                <h3 className="font-semibold text-gray-900">
                  {section.title}
                </h3>
              </div>

              <p className="text-sm text-gray-500 mb-5">
                {section.description}
              </p>

              <p className={`text-sm font-medium ${
                section.available ? "text-blue-700" : "text-gray-400"
              }`}>
                {section.available ? "Open Management →" : "Coming soon"}
              </p>
            </div>
          );

          return section.available ? (
            <Link
              to={section.path}
              key={section.title}
              className="block"
            >
              {content}
            </Link>
          ) : (
            <div key={section.title}>
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AdminDashboard;
