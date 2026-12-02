
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plane,
  Hotel,
  MapPin,
  Globe
} from "lucide-react";

import FlightBooking from "./booking/FlightBooking";
import HotelBooking from "./booking/HotelBooking";
import TourBooking from "./booking/TourBooking";
import VisaBooking from "./booking/VisaBooking";

const Booking = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);

  const flight = location.state?.flight;

  const type =
    params.get("type") ||
    (flight ? "flight" : null) ||
    (params.get("hotel") ? "hotel" : null) ||
    (params.get("tour") || params.get("tourId") ? "tour" : null) ||
    (params.get("country") ? "visa" : null);

  if (type === "flight") {
    return <FlightBooking />;
  }

  if (type === "hotel") {
    return <HotelBooking />;
  }

  if (type === "tour") {
    return <TourBooking />;
  }

  if (type === "visa") {
    return <VisaBooking />;
  }

  const options = [
    {
      type: "flight",
      title: "Book a Flight",
      description: "Search and request domestic or international flights.",
      icon: Plane
    },
    {
      type: "hotel",
      title: "Book a Hotel",
      description: "Arrange accommodation for your next trip.",
      icon: Hotel
    },
    {
      type: "tour",
      title: "Book a Tour",
      description: "Explore destinations and holiday packages.",
      icon: MapPin
    },
    {
      type: "visa",
      title: "Visa Assistance",
      description: "Request assistance with your visa application.",
      icon: Globe
    }
  ];

  return (
    <section className="min-h-screen bg-slate-50 py-16 px-4">
      <div className="max-w-5xl mx-auto">

        <div className="text-center mb-10">
          <p className="text-blue-700 font-bold uppercase tracking-widest text-xs mb-3">
            ViewTrip Travels
          </p>

          <h1 className="text-3xl md:text-4xl font-black text-slate-900">
            What would you like to book?
          </h1>

          <p className="text-slate-500 mt-3">
            Select a service to continue with your booking request.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {options.map((option) => {
            const Icon = option.icon;

            return (
              <button
                key={option.type}
                type="button"
                onClick={() =>
                  navigate(`/booking?type=${option.type}`)
                }
                className="bg-white border border-slate-200 hover:border-blue-500 hover:shadow-lg rounded-2xl p-6 text-left transition"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                  <Icon size={25} />
                </div>

                <h2 className="font-black text-xl text-slate-900">
                  {option.title}
                </h2>

                <p className="text-sm text-slate-500 mt-2">
                  {option.description}
                </p>

                <span className="inline-block mt-5 text-blue-700 font-bold text-sm">
                  Continue →
                </span>
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default Booking;
