
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, UserRound } from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
  FaGlobe
} from "react-icons/fa6";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const toggleMenu = () => setIsOpen(!isOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 100);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const isHome = location.pathname === "/";

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Tours", path: "/tours" },
    { name: "About", path: "/about-us" },
    { name: "Contact", path: "/contact" },
    { name: "Search Flights", path: "/flight-offers" },
    { name: "Flight Tracking", path: "/flight-tracking" },
    { name: "Visas", path: "/visas" },
    { name: "Travel Blog", path: "/blog" },
    { name: "Trending Hotels", path: "/Trendinghotels" },
  ];

  const textColor = isHome
    ? scrolled
      ? "text-gray-700"
      : "text-white"
    : "text-gray-700";

  return (
    <header className="fixed top-0 left-0 w-full z-[1000]">

      {!isHome && (
        <div className="px-6 py-2 bg-black/40 text-white text-sm flex justify-between transition-all duration-500">
          <div className="flex items-center gap-6">
            <span>📞 09134490422</span>
            <span>✉️ info@viewtriptravels.com</span>
          </div>

          <div className="flex items-center gap-5 text-lg">
            <a href="YOUR_WEBSITE_URL" target="_blank" rel="noopener noreferrer" aria-label="Website" className="hover:text-orange-400 transition-colors">
              <FaGlobe />
            </a>
            <a href="YOUR_FACEBOOK_URL" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-orange-400 transition-colors">
              <FaFacebookF />
            </a>
            <a href="YOUR_INSTAGRAM_URL" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-orange-400 transition-colors">
              <FaInstagram />
            </a>
            <a href="YOUR_X_URL" target="_blank" rel="noopener noreferrer" aria-label="X" className="hover:text-orange-400 transition-colors">
              <FaXTwitter />
            </a>
          </div>
        </div>
      )}

      {!scrolled && isHome && (
        <div className="px-6 py-4 bg-white/10 backdrop-blur-md transition-all duration-500">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <Link to="/" className="text-3xl font-extrabold text-white">
              ViewTrip<span className="text-orange-400">Travels</span>
            </Link>

            <div className="hidden md:flex flex-col text-right text-white">
              <span className="text-sm opacity-90">📞 Call Us</span>
              <span className="font-bold text-lg">08023236840</span>
              <span className="text-xs opacity-80">We're open 24/7</span>
            </div>

            <button onClick={toggleMenu} className="md:hidden text-white p-2">
              {isOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
      )}

      {scrolled && isHome && (
        <div className="px-6 py-2 bg-white shadow-sm">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <Link to="/" className="text-2xl font-bold text-gray-900">
              ViewTrip<span className="text-orange-500">Travels</span>
            </Link>

            <button onClick={toggleMenu} className="md:hidden text-gray-900 p-2">
              {isOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
      )}

      <nav
        className={`w-full transition-all duration-500 ${
          scrolled
            ? "bg-white shadow-md"
            : isHome
            ? "bg-white/20 backdrop-blur-md"
            : "bg-white shadow-sm"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-3">

          {/* Desktop menu */}
          <ul className="hidden md:flex items-center justify-center gap-7 text-base font-medium">
            {navLinks.map((link) => {
              const active = location.pathname === link.path;

              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`${textColor} transition-all duration-300 ${
                    active
                      ? "text-orange-500 border-b-2 border-orange-500 pb-1"
                      : "hover:text-orange-500"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            <Link
              to="/account"
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-full transition-all shadow-sm"
            >
              <UserRound size={17} />
              My Account
            </Link>
          </ul>

          {/* Mobile menu */}
          {isOpen && (
            <div className="md:hidden absolute left-0 w-full bg-white shadow-xl border-t p-5 animate-slide-down z-[99999]">
              <ul className="flex flex-col gap-5 text-gray-800 font-semibold text-lg">
                {navLinks.map((link) => (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setIsOpen(false)}
                    className="hover:text-orange-500"
                  >
                    {link.name}
                  </Link>
                ))}
              </ul>

              <Link
                to="/account"
                onClick={() => setIsOpen(false)}
                className="mt-6 flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl font-bold"
              >
                <UserRound size={19} />
                My Account
              </Link>

              <div className="mt-6 pt-5 border-t text-center">
                <p className="text-xl font-bold text-blue-700">📞 08023236840</p>
                <p className="text-sm text-gray-600">We're open 24/7</p>
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
