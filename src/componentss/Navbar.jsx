
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, UserRound, Plane } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
} from "react-icons/fa6";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const location = useLocation();
  const isHome = location.pathname === "/";

  const navLinks = [
    { name: "Flights", path: "/flight-offers" },
    { name: "Hotels", path: "/Trendinghotels" },
    { name: "Tours", path: "/tours" },
    { name: "Flight Tracking", path: "/flight-tracking" },
    { name: "Visas", path: "/visas" },
    { name: "Travel Blog", path: "/blog" },
    { name: "About", path: "/about-us" },
    { name: "Contact", path: "/contact" },
  ];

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

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", onScroll);
    onScroll();

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const activeLink = (path) => location.pathname === path;

  return (
    <header className="fixed top-0 left-0 w-full z-[1000] pointer-events-none">

      {/* MOBILE NAVIGATION */}
      <div className="md:hidden pointer-events-auto relative">

        <div className="bg-white shadow-md">
          <div className="h-[68px] px-5 flex items-center justify-between">

            <Link to="/" className="text-2xl font-extrabold text-gray-900">
              ViewTrip
              <span className="text-orange-500">Travels</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-gray-100 text-gray-900"
              aria-label={isOpen ? "Close menu" : "Open menu"}
            >
              {isOpen ? <X size={25} /> : <Menu size={25} />}
            </button>

          </div>
        </div>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="absolute top-full left-0 w-full bg-white shadow-xl overflow-hidden"
            >
              <div className="max-h-[calc(100dvh-68px)] overflow-y-auto">

                <nav className="px-5 py-4">
                  {navLinks.map((link) => (
                    <Link
                      key={link.name}
                      to={link.path}
                      className={`block py-3 px-3 border-b border-gray-100 rounded-lg ${
                        activeLink(link.path)
                          ? "text-orange-500 bg-orange-50 font-bold"
                          : "text-gray-700 font-medium"
                      }`}
                    >
                      {link.name}
                    </Link>
                  ))}

                  <Link
                    to="/account"
                    className="mt-4 flex items-center justify-center gap-2 bg-orange-500 text-white py-3 rounded-xl font-bold"
                  >
                    <UserRound size={19} />
                    My Account
                  </Link>
                </nav>

                <div className="mx-5 mb-5 p-4 rounded-2xl bg-gray-50">
                  <p className="font-bold text-gray-800 mb-3">
                    Contact ViewTrip
                  </p>

                  <a href="tel:08023236840" className="block mb-2 text-gray-800">
                    08023236840
                  </a>

                  <a
                    href="mailto:info@viewtriptravels.com"
                    className="block text-sm text-gray-600"
                  >
                    info@viewtriptravels.com
                  </a>

                  <div className="flex gap-5 mt-5 text-gray-600">
                    {socialLinks.map((social) => (
                      <a
                        key={social.name}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.name}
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

      {/* DESKTOP HOMEPAGE NAVIGATION */}
      {isHome && (
        <div className="hidden md:block pointer-events-auto">
          <nav
            className={`max-w-7xl mx-auto mt-6 px-6 py-3 rounded-full border transition-all duration-500 ${
              scrolled
                ? "bg-white/95 backdrop-blur-xl border-gray-200 shadow-xl"
                : "bg-white/10 backdrop-blur-xl border-white/30 shadow-lg"
            }`}
          >
            <div className="flex items-center justify-between gap-5">

              {/* BRAND */}
              <Link to="/" className="flex items-center gap-2 shrink-0">
                <div className="w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center">
                  <Plane size={19} className="text-white" />
                </div>

                <span
                  className={`text-xl font-extrabold tracking-tight ${
                    scrolled ? "text-gray-900" : "text-white"
                  }`}
                >
                  ViewTrip
                  <span className="text-orange-400">Travels</span>
                </span>
              </Link>

              {/* NAV LINKS */}
              <div className="flex items-center gap-5 xl:gap-7">
                {[
                  { name: "Flights", path: "/flight-offers" },
                  { name: "Hotels", path: "/Trendinghotels" },
                  { name: "Tours", path: "/tours" },
                  { name: "Tracking", path: "/flight-tracking" },
                  { name: "Visas", path: "/visas" },
                  { name: "Blog", path: "/blog" },
                  { name: "About", path: "/about-us" },
                  { name: "Contact", path: "/contact" },
                ].map((link) => (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`text-xs xl:text-sm font-medium whitespace-nowrap transition-colors ${
                      scrolled
                        ? "text-gray-700 hover:text-orange-500"
                        : "text-white/95 hover:text-orange-300"
                    }`}
                  >
                    {link.name}
                  </Link>
                ))}
              </div>

              {/* ACCOUNT */}
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/account"
                  className={`px-5 py-2 rounded-full text-sm font-semibold border transition-all ${
                    scrolled
                      ? "border-gray-300 text-gray-800 hover:bg-gray-100"
                      : "border-white/60 text-white hover:bg-white/10"
                  }`}
                >
                  Sign in
                </Link>

                <Link
                  to="/account"
                  className="px-5 py-2 rounded-full text-sm font-bold bg-orange-500 hover:bg-orange-600 text-white shadow-md transition-all"
                >
                  My Account
                </Link>
              </div>

            </div>
          </nav>
        </div>
      )}

      {/* OTHER PAGES NAVIGATION */}
      {!isHome && (
        <div className="hidden md:block pointer-events-auto">

          <div className="bg-gray-950 text-white/80 text-xs px-8 py-2 flex justify-between">
            <div className="flex gap-6">
              <span>Call: 08023236840</span>
              <span>info@viewtriptravels.com</span>
            </div>

            <div className="flex gap-5">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          <nav className="bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">

              <Link to="/" className="text-2xl font-extrabold text-gray-900">
                ViewTrip
                <span className="text-orange-500">Travels</span>
              </Link>

              <div className="flex items-center gap-6">
                {navLinks.map((link) => (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`text-sm font-medium transition-colors ${
                      activeLink(link.path)
                        ? "text-orange-500"
                        : "text-gray-700 hover:text-orange-500"
                    }`}
                  >
                    {link.name}
                  </Link>
                ))}

                <Link
                  to="/account"
                  className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-full text-sm font-bold"
                >
                  My Account
                </Link>
              </div>

            </div>
          </nav>
        </div>
      )}

    </header>
  );
};

export default Navbar;
