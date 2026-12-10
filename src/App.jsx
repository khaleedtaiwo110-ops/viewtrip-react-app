
import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import Navbar from "./componentss/Navbar";
import Footer from "./componentss/Footer";
import ScrollToTop from "./components/ScrollToTop";

import Home from "./pages/Home";
import Destinations from "./pages/Destinations";
import Tours from "./pages/Tours";
import Gallery from "./pages/Gallery";
import Testimonials from "./pages/Testimonials";
import Contact from "./pages/Contact";
import Booking from "./pages/Booking";
import FlightOffers from "./pages/FlightOffers";
import VisaSection from "./pages/visa";
import Blog from "./pages/Blog";
import TrendingHotels from "./pages/TrendingHotels";
import AboutUs from "./pages/AboutUs";
import Disclaimer from "./pages/Disclaimer";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import AITravelPlanner from "./pages/AITravelPlanner";
import DestinationDetail from "./components/DestinationDetail";
import FlightTracking from "./pages/FlightTracking";
import Account from "./pages/Account";
import CustomerDashboard from "./pages/CustomerDashboard";
import CustomerBookings from "./pages/CustomerBookings";
import BookingManagement from "./admin/BookingManagement";

// Admin components
import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import AdminLayout from "./admin/AdminLayout";
import VisaManagement from "./admin/VisaManagement";
import TourManagement from "./admin/TourManagement";
import CustomerManagement from "./admin/CustomerManagement"; 
import SupportManagement from "./admin/SupportManagement";

function App() {
  const location = useLocation();

  const isHomePage = location.pathname === "/";
  const isAdminRoute = location.pathname.startsWith("/admin");

  // Admin pages have their own layout.
  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="visas" element={<VisaManagement />} />
          <Route path="tours" element={<TourManagement />} />
          <Route path="bookings" element={<BookingManagement />} />
          <Route path="customers" element={<CustomerManagement />} />
          <Route path="support" element={<SupportManagement />} />
        </Route>
      </Routes>
    );
  }

  // Public website layout.
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 text-gray-800 relative">
      <Navbar />
      <ScrollToTop />

      <main
        className={`flex-grow transition-all duration-300 ${
          isHomePage ? "pt-0" : "pt-24 md:pt-28"
        }`}
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/tours" element={<Tours />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/testimonials" element={<Testimonials />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/flight-offers" element={<FlightOffers />} />
          <Route path="/visas" element={<VisaSection />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/Trendinghotels" element={<TrendingHotels />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsAndConditions />} />
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/disclaimer" element={<Disclaimer />} />
          <Route path="/ai-travel-planner" element={<AITravelPlanner />} />
          <Route path="/destination/:id" element={<DestinationDetail />} />
          <Route path="/flight-tracking" element={<FlightTracking />} />
          <Route path="/account/dashboard" element={<CustomerDashboard />} />
          <Route path="/account" element={<Account />} />
          <Route path="/account/bookings" element={<CustomerBookings />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}

export default App;
