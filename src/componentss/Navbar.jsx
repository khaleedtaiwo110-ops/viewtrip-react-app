
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, UserRound } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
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

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 100);
    };

    window.addEventListener("scroll", onScroll);

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menu whenever the route changes
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Prevent background scrolling while mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const textColor = isHome
    ? scrolled
      ? "text-gray-700"
      : "text-white"
    : "text-gray-700";

  const socialLinks = [
    {
      name: "Facebook",
      icon: <FaFacebookF />,
      url: "https://web.facebook.com/viewtriptravels",
    },
    {
      name: "Instagram",
      icon: <FaInstagram />,
      url: "https://www.instagram.com/viewtriptravels/",
    },
    {
      name: "X",
      icon: <FaXTwitter />,
      url: "YOUR_X_URL",
    },
  ];

  return (
    <header className="fixed top-0 left-0 w-full z-[1000]">

      {/* MOBILE HEADER - SAME ON EVERY PAGE */}
      <div className="md:hidden relative bg-white shadow-md">
        <div className="h-[68px] px-4 flex items-center justify-between">

          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className="text-2xl font-extrabold text-gray-900 tracking-tight"
          >
            ViewTrip
            <span className="text-orange-500">Travels</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-gray-100 text-gray-900 hover:bg-orange-50 hover:text-orange-500 transition-colors"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
          >
            {isOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {/* MOBILE MENU */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="absolute top-full left-0 w-full bg-white shadow-xl border-t border-gray-100 overflow-hidden"
            >
              <div className="max-h-[calc(100dvh-68px)] overflow-y-auto overscroll-contain">

                <nav className="px-5 py-4">
                  <ul className="flex flex-col">

                    {navLinks.map((link) => {
                      const active =
                        location.pathname === link.path;

                      return (
                        <li key={link.name}>
                          <Link
                            to={link.path}
                            onClick={() => setIsOpen(false)}
                            className={`block py-3.5 px-3 border-b border-gray-100 rounded-lg transition-colors ${
                              active
                                ? "text-orange-500 bg-orange-50 font-bold"
                                : "text-gray-700 font-medium hover:text-orange-500 hover:bg-gray-50"
                            }`}
                          >
                            {link.name}
                          </Link>
                        </li>
                      );
                    })}

                    <li className="mt-4">
                      <Link
                        to="/account"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white py-3.5 rounded-xl font-bold transition-colors"
                      >
                        <UserRound size={19} />
                        My Account
                      </Link>
                    </li>

                  </ul>
                </nav>

                {/* CONTACT INFORMATION */}
                <div className="mx-5 mb-5 p-4 rounded-2xl bg-gray-50 border border-gray-100">

                  <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                    Contact ViewTrip
                  </p>

                  <a
                    href="tel:08023236840"
                    className="block text-gray-800 font-bold mb-2"
                  >
                    📞 08023236840
                  </a>

                  <a
                    href="mailto:info@viewtriptravels.com"
                    className="block text-sm text-gray-600 break-all"
                  >
                    ✉️ info@viewtriptravels.com
                  </a>

                  <p className="text-xs text-gray-500 mt-3">
                    We're open 24/7
                  </p>

                  {/* SOCIAL LINKS */}
                  <div className="flex items-center gap-5 mt-5 pt-4 border-t border-gray-200">

                    {socialLinks.map((social) => (
                      <a
                        key={social.name}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.name}
                        className="text-gray-600 text-lg hover:text-orange-500 transition-colors"
                      >
                        {social.icon}
                      </a>
                    ))}

                  </div>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* DESKTOP TOP BAR - NON-HOMEPAGE */}
      {!isHome && (
        <div className="hidden md:flex px-6 py-2 bg-black/40 text-white text-sm justify-between items-center">
          <div className="flex items-center gap-6">
            <span>📞 09134490422</span>
            <span>✉️ info@viewtriptravels.com</span>
          </div>

          <div className="flex items-center gap-5 text-lg">
            {socialLinks.map((social) => (
              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
                className="hover:text-orange-400 transition-colors"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* DESKTOP HOMEPAGE BRAND HEADER */}
      {isHome && (
        <div
          className={`hidden md:block transition-all duration-500 ${
            scrolled
              ? "bg-white shadow-sm"
              : "bg-white/10 backdrop-blur-md"
          }`}
        >
          <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">

            <Link
              to="/"
              className={`text-3xl font-extrabold ${
                scrolled ? "text-gray-900" : "text-white"
              }`}
            >
              ViewTrip
              <span className="text-orange-400">Travels</span>
            </Link>

            <div
              className={`flex flex-col text-right ${
                scrolled ? "text-gray-700" : "text-white"
              }`}
            >
              <span className="text-sm opacity-90">📞 Call Us</span>
              <span className="font-bold text-lg">08023236840</span>
              <span className="text-xs opacity-80">
                We're open 24/7
              </span>
            </div>

          </div>
        </div>
      )}

      {/* DESKTOP NAVIGATION */}
      <nav
        className={`hidden md:block w-full transition-all duration-500 ${
          scrolled
            ? "bg-white shadow-md"
            : isHome
            ? "bg-white/20 backdrop-blur-md"
            : "bg-white shadow-sm"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-3">

          <ul className="flex items-center justify-center gap-7 text-base font-medium">

            {navLinks.map((link) => {
              const active = location.pathname === link.path;

              return (
                <li key={link.name}>
                  <Link
                    to={link.path}
                    className={`${textColor} transition-all duration-300 ${
                      active
                        ? "text-orange-500 border-b-2 border-orange-500 pb-1"
                        : "hover:text-orange-500"
                    }`}
                  >
                    {link.name}
                  </Link>
                </li>
              );
            })}

            <li>
              <Link
                to="/account"
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-full transition-all shadow-sm"
              >
                <UserRound size={17} />
                My Account
              </Link>
            </li>

          </ul>
        </div>
      </nav>

    </header>
  );
};

export default Navbar;
