import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, MapPin, ArrowRight } from "lucide-react";
import API_URL from "../config/api";

const API_BASE = `${API_URL}`.replace(/\/+$/, "");
const ROTATE_MS = 60000;
const SCROLL_MS = 5000;

const getHotelImage = (hotel) => {
  const images = Array.isArray(hotel?.images) ? hotel.images : [];
  const sorted = [...images].sort(
    (a, b) => (a.visualOrder ?? 999) - (b.visualOrder ?? 999)
  );
  const path = sorted.find((item) => item?.path)?.path;

  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;

  return `https://photos.hotelbeds.com/giata/${path.replace(/^\/+/, "")}`;
};

export default function HomeTrendingHotels() {
  const navigate = useNavigate();
  const carouselRef = useRef(null);

  const [destinations, setDestinations] = useState([]);
  const [destinationIndex, setDestinationIndex] = useState(0);
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const currentDestination = destinations[destinationIndex];

  const loadDestinations = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE}/api/hotels/destinations?countryCode=NG`
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load hotel destinations.");
      }

      setDestinations(
        (data.destinations || [])
          .filter((item) => item.destinationCode)
          .map((item) => ({
            code: item.destinationCode,
            name: item.name || item.destinationCode,
            countryCode: item.countryCode || "NG",
            hotelCount: item.hotelCount || 0
          }))
      );
    } catch (err) {
      console.error("Homepage hotel destinations:", err);
      setError(err.message);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDestinations();
  }, [loadDestinations]);

  useEffect(() => {
    if (!currentDestination) return;

    let cancelled = false;

    const loadHotels = async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          destinationCode: currentDestination.code,
          countryCode: currentDestination.countryCode,
          page: "1",
          limit: "15"
        });

        const response = await fetch(
          `${API_BASE}/api/hotels/search?${params.toString()}`
        );
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load hotels.");
        }

        if (!cancelled) {
          setHotels(data.hotels || []);
        }
      } catch (err) {
        console.error("Homepage hotel catalogue:", err);
        if (!cancelled) {
          setHotels([]);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadHotels();

    return () => {
      cancelled = true;
    };
  }, [currentDestination]);

  // Rotate only when MongoDB has more than one cached destination.
  useEffect(() => {
    if (destinations.length < 2) return;

    const interval = setInterval(() => {
      setDestinationIndex((current) => (current + 1) % destinations.length);
    }, ROTATE_MS);

    return () => clearInterval(interval);
  }, [destinations]);

  // Move the hotel carousel every five seconds when it has overflow.
  useEffect(() => {
    const interval = setInterval(() => {
      const container = carouselRef.current;
      if (!container || container.scrollWidth <= container.clientWidth) return;

      const card = container.firstElementChild;
      if (!card) return;

      const distance = card.getBoundingClientRect().width + 16;
      const atEnd =
        container.scrollLeft + container.clientWidth >=
        container.scrollWidth - 10;

      container.scrollBy({
        left: atEnd ? -container.scrollWidth : distance,
        behavior: "smooth"
      });
    }, SCROLL_MS);

    return () => clearInterval(interval);
  }, [hotels]);

  const scrollCarousel = (direction) => {
    const container = carouselRef.current;
    if (!container) return;

    container.scrollBy({
      left: direction * container.clientWidth * 0.8,
      behavior: "smooth"
    });
  };

  const handleBook = (hotel) => {
    navigate(
      `/booking?type=hotel&hotel=${encodeURIComponent(
        hotel.name || ""
      )}&hotelCode=${encodeURIComponent(
        hotel.providerCode || ""
      )}&destinationCode=${encodeURIComponent(
        hotel.destinationCode || currentDestination?.code || ""
      )}&countryCode=${encodeURIComponent(
        hotel.countryCode || currentDestination?.countryCode || "NG"
      )}`
    );
  };

  if (!loading && !hotels.length && !error) return null;

  return (
    <section className="w-full bg-white py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              Find your stay
            </p>

            <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
              Trending Hotels
            </h2>

            <p className="text-gray-500 mt-2">
              Explore hotels available in our cached destinations.
            </p>

            {currentDestination && (
              <p className="flex items-center gap-1 text-sm text-gray-600 mt-3">
                <MapPin size={15} />
                {currentDestination.name}
                <span className="text-gray-400">
                  ({currentDestination.hotelCount} hotels)
                </span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label="Previous hotels"
              className="p-2 rounded-full border border-gray-300 hover:bg-gray-100"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label="Next hotels"
              className="p-2 rounded-full border border-gray-300 hover:bg-gray-100"
            >
              <ChevronRight size={20} />
            </button>

            <button
              type="button"
              onClick={() => navigate("/Trendinghotels")}
              className="ml-2 flex items-center gap-2 text-indigo-600 font-semibold hover:text-indigo-800"
            >
              View all <ArrowRight size={17} />
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 mb-4">{error}</p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-72 rounded-xl bg-gray-100 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            ref={carouselRef}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4"
          >
            {hotels.map((hotel) => {
              const image = getHotelImage(hotel);

              return (
                <article
                  key={hotel._id || hotel.providerCode}
                  className="flex-none w-[85%] sm:w-[45%] md:w-[30%] lg:w-[calc((100%-4rem)/5)] min-w-0 snap-start rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
                >
                  <div className="h-48 bg-gray-100">
                    {image ? (
                      <img
                        src={image}
                        alt={hotel.name || "Hotel"}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm text-gray-400">
                        Image unavailable
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 line-clamp-2 min-h-12">
                      {hotel.name}
                    </h3>

                    <p className="text-sm text-gray-500 mt-2">
                      {hotel.city || currentDestination?.name}
                    </p>

                    <p className="text-xs text-gray-500 mt-2">
                      {hotel.starCategory || hotel.categoryCode || "Hotel"}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleBook(hotel)}
                      className="w-full mt-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 text-sm font-semibold transition"
                    >
                      Request Booking
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && hotels.length > 0 && (
          <p className="text-xs text-gray-400 mt-2">
            Hotel catalogue information. Availability and prices are checked separately when you request a booking.
          </p>
        )}
      </div>
    </section>
  );
}
