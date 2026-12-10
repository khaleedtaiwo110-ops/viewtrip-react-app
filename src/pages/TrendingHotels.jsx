
import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import API_URL from "../config/api";

const API_BASE = `${API_URL}`.replace(/\/+$/, "");
const PAGE_SIZE = 20;
const FALLBACK_IMAGE = "/images/hotel4.webp";

// ==========================================
// HOTEL IMAGE HELPERS
// ==========================================

const getHotelImageUrl = (path) => {
  if (!path) return FALLBACK_IMAGE;

  if (/^https?:\/\//i.test(path)) return path;

  return `https://photos.hotelbeds.com/giata/${String(path).replace(/^\/+/, "")}`;
};

const getHotelImage = (hotel) => {
  const images = Array.isArray(hotel?.images) ? hotel.images : [];

  const sorted = [...images].sort(
    (a, b) => (a.visualOrder ?? 999) - (b.visualOrder ?? 999)
  );

  const image = sorted.find((item) => item?.path)?.path;

  return getHotelImageUrl(image);
};

const getHotelGalleryImages = (hotel) => {
  const images = Array.isArray(hotel?.images) ? hotel.images : [];

  return [
    ...new Set(
      images
        .filter((image) => image?.path)
        .sort(
          (a, b) => (a.visualOrder ?? 999) - (b.visualOrder ?? 999)
        )
        .map((image) => getHotelImageUrl(image.path))
    )
  ].slice(0, 8);
};

// ==========================================
// HOTEL DATA HELPERS
// ==========================================

const getFacilityLabel = (facility) => {
  if (typeof facility === "string") return facility;

  return (
    facility?.description?.content ||
    (typeof facility?.description === "string"
      ? facility.description
      : "") ||
    facility?.name?.content ||
    (typeof facility?.name === "string" ? facility.name : "") ||
    (facility?.facilityCode != null
      ? `Facility code ${facility.facilityCode}`
      : "Facility information")
  );
};

const getHotelLocation = (hotel) =>
  [hotel?.city, hotel?.countryCode].filter(Boolean).join(", ");

const getHotelCategory = (hotel) =>
  hotel?.starCategory || hotel?.categoryCode || "Category unavailable";

const getHotelDescription = (description) => {
  if (typeof description !== "string" || !description.trim()) {
    return "No hotel description is available.";
  }

  return description.length > 160
    ? `${description.slice(0, 160).trim()}...`
    : description;
};

const getHotelAddress = (hotel) =>
  hotel?.address || hotel?.street || "Address unavailable";

// ==========================================
// HOTEL IMAGE COMPONENT
// ==========================================

function HotelImage({ hotel, className = "" }) {
  const [failed, setFailed] = useState(false);

  const image = getHotelImage(hotel);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  return (
    <img
      src={failed ? FALLBACK_IMAGE : image}
      alt={hotel?.name || "Hotel"}
      className={className}
      loading="lazy"
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}

// ==========================================
// HOTEL LOADING SKELETON
// ==========================================

function HotelSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm animate-pulse">
      <div className="h-56 bg-gray-200" />

      <div className="space-y-3 p-4">
        <div className="h-5 w-3/4 rounded bg-gray-200" />
        <div className="h-3 w-1/2 rounded bg-gray-200" />
        <div className="h-4 w-full rounded bg-gray-200" />
        <div className="h-10 w-full rounded bg-gray-200" />
      </div>
    </div>
  );
}

// ==========================================
// HOTEL CARD
// ==========================================

function HotelCard({ hotel, onView, onBook }) {
  return (
    <motion.article
      layout
      whileHover={{ y: -4 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-xl"
    >
      <button
        type="button"
        onClick={() => onView(hotel)}
        className="relative block w-full overflow-hidden text-left"
      >
        <HotelImage
          hotel={hotel}
          className="h-56 w-full bg-gray-200 object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-gray-800 shadow">
          {getHotelCategory(hotel)}
        </span>

        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-sm font-semibold text-white opacity-0 transition group-hover:opacity-100">
          View hotel details
        </span>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[3.5rem] text-lg font-bold leading-snug text-gray-900">
          {hotel.name || "Unnamed Hotel"}
        </h3>

        <p className="mt-1 text-sm text-gray-500">
          {getHotelLocation(hotel) || "Location unavailable"}
        </p>

        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-gray-600">
          {getHotelDescription(hotel.description)}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onView(hotel)}
            className="rounded-lg border border-indigo-600 px-3 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            View Details
          </button>

          <button
            type="button"
            onClick={() => onBook(hotel)}
            className="rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Book Now
          </button>
        </div>
      </div>
    </motion.article>
  );
}

// ==========================================
// MAIN TRENDING HOTELS PAGE
// ==========================================

export default function TrendingHotels() {
  const navigate = useNavigate();

  const requestRef = useRef(0);

  const [destinations, setDestinations] = useState([]);
  const [currentDestination, setCurrentDestination] = useState("");

  const [hotels, setHotels] = useState([]);

  const [loading, setLoading] = useState(true);
  const [destinationLoading, setDestinationLoading] = useState(true);

  const [error, setError] = useState("");

  const [selectedHotel, setSelectedHotel] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalHotels, setTotalHotels] = useState(0);

  // ==========================================
  // CURRENT DESTINATION
  // ==========================================

  const currentCity = useMemo(
    () =>
      destinations.find(
        (destination) => destination.code === currentDestination
      ),
    [destinations, currentDestination]
  );

  // ==========================================
  // LOAD CACHED DESTINATIONS FROM MONGODB
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadDestinations = async () => {
      try {
        setDestinationLoading(true);

        const response = await fetch(
          `${API_BASE}/api/hotels/destinations`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load destinations."
          );
        }

        const available = (data.destinations || [])
          .filter((destination) => destination.destinationCode)
          .map((destination) => ({
            code: destination.destinationCode,
            city: destination.name || destination.destinationCode,
            countryCode: destination.countryCode || "",
            hotelCount: destination.hotelCount || 0
          }))
          .sort((a, b) => {
            const cityComparison = a.city.localeCompare(b.city);

            return (
              cityComparison ||
              a.countryCode.localeCompare(b.countryCode)
            );
          });

        if (cancelled) return;

        setDestinations(available);
        setCurrentDestination("");

      } catch (err) {
        console.error("Hotel destinations error:", err);

        if (!cancelled) {
          setError(err.message || "Could not load destinations.");
        }

      } finally {
        if (!cancelled) {
          setDestinationLoading(false);
        }
      }
    };

    loadDestinations();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // LOAD HOTELS
  // ==========================================

  useEffect(() => {
    const requestId = ++requestRef.current;

    const destination = destinations.find(
      (item) => item.code === currentDestination
    );

    const loadHotels = async () => {
      try {
        setLoading(true);
        setError("");

        // Handle a city search with no matching destination.
        if (searchTerm.startsWith("__NO_CITY_MATCH__")) {
          if (requestId !== requestRef.current) return;

          setHotels([]);
          setTotalHotels(0);
          setTotalPages(1);

          return;
        }

        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE)
        });

        // Specific destination filtering.
        if (destination?.countryCode) {
          params.set("countryCode", destination.countryCode);
        }

        if (currentDestination) {
          params.set("destinationCode", currentDestination);
        }

        // All destinations:
        // Do not pass destinationCode or countryCode.

        const response = await fetch(
          `${API_BASE}/api/hotels/search?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Hotel search failed."
          );
        }

        // Prevent outdated requests from updating the page.
        if (requestId !== requestRef.current) return;

        setHotels(data.hotels || []);

        const pagination = data.pagination || {};

        setTotalHotels(pagination.total || 0);

        setTotalPages(
          Math.max(1, pagination.totalPages || 1)
        );

      } catch (err) {
        if (requestId !== requestRef.current) return;

        console.error("Hotel catalogue error:", err);

        setError(err.message || "Could not load hotels.");

        setHotels([]);
        setTotalHotels(0);
        setTotalPages(1);

      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
        }
      }
    };

    loadHotels();

    return () => {
      requestRef.current++;
    };
  }, [
    currentDestination,
    destinations,
    page,
    searchTerm
  ]);

  // ==========================================
  // HOTEL BOOKING NAVIGATION
  // ==========================================

  const handleBook = (hotel) => {
    if (!hotel) {
      setError("Hotel information is missing.");
      return;
    }

    if (!hotel.providerCode) {
      setError("Hotelbeds property code is missing.");
      return;
    }

    const params = new URLSearchParams({
      type: "hotel",
      hotel: hotel.name || "Selected Hotel",
      hotelCode: String(hotel.providerCode),
      destinationCode: String(
        hotel.destinationCode || currentDestination || ""
      )
    });

    // Existing HotelBooking page reads these query parameters.
    navigate(`/booking?${params.toString()}`);
  };

  // ==========================================
  // CITY SEARCH AND FILTERS
  // ==========================================

  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchInput.trim().toLowerCase();

    if (!query) {
      setCurrentDestination("");
      setSearchTerm("");
      setPage(1);
      return;
    }

    const matchingDestination = destinations.find(
      (destination) =>
        destination.city.toLowerCase().includes(query) ||
        destination.code.toLowerCase() === query
    );

    if (matchingDestination) {
      setCurrentDestination(matchingDestination.code);
      setSearchTerm("");
      setSearchInput(matchingDestination.city);
      setPage(1);
      return;
    }

    // Do not accidentally search hotel names.
    setCurrentDestination("");
    setSearchTerm(`__NO_CITY_MATCH__${query}`);
    setPage(1);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
    setCurrentDestination("");
    setPage(1);
    setError("");
  };

  const selectDestination = (code) => {
    setCurrentDestination(code);

    const destination = destinations.find(
      (item) => item.code === code
    );

    setSearchInput(destination?.city || "");
    setSearchTerm("");
    setPage(1);
  };

  // ==========================================
  // HOTEL DETAILS
  // ==========================================

  const handleViewDetails = async (hotel) => {
    try {
      setError("");

      if (!hotel?.providerCode) {
        throw new Error(
          "Hotelbeds property code is missing."
        );
      }

      const params = new URLSearchParams({
        destinationCode:
          hotel.destinationCode || currentDestination,
        countryCode:
          hotel.countryCode || currentCity?.countryCode || "NG"
      });

      const response = await fetch(
        `${API_BASE}/api/hotels/${encodeURIComponent(
          hotel.providerCode
        )}?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success || !data.hotel) {
        throw new Error(
          data.message || "Could not load hotel details."
        );
      }

      setSelectedHotel(data.hotel);

    } catch (err) {
      console.error("Hotel details error:", err);

      setError(
        err.message || "Could not load hotel details."
      );
    }
  };

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <section className="min-h-screen w-full bg-slate-50 py-8 md:py-12">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">

        {/* PAGE HEADER */}

        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-indigo-600">
              ViewTrip curated stays
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight text-gray-950 sm:text-4xl">
              Discover Luxury Hotels
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
              Explore our hotel collection and find a stay for your next journey.
            </p>
          </div>

          {/* SEARCH AND DESTINATION FILTER */}

          <div className="flex flex-col gap-3 sm:flex-row">

            <select
              value={currentDestination}
              onChange={(event) =>
                selectDestination(event.target.value)
              }
              disabled={destinationLoading}
              aria-label="Choose hotel destination"
              className="min-w-48 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">
                {destinationLoading
                  ? "Loading destinations..."
                  : "All Destinations"}
              </option>

              {destinations.map((destination) => (
                <option
                  key={destination.code}
                  value={destination.code}
                >
                  {destination.city}
                  {destination.countryCode
                    ? ` (${destination.countryCode})`
                    : ""}
                </option>
              ))}
            </select>

            <form
              onSubmit={handleSearch}
              className="flex min-w-0 rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 sm:min-w-[360px]"
            >
              <input
                type="search"
                value={searchInput}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                placeholder="Search city (Lagos, Dubai, London)..."
                aria-label="Search hotel city"
                className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
              />

              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Search
              </button>
            </form>

          </div>
        </div>

        {/* CATALOGUE SUMMARY */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {currentCity
                ? `Hotels in ${currentCity.city}, ${currentCity.countryCode}`
                : "Hotels Across All Destinations"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {loading
                ? "Loading hotel collection..."
                : `${totalHotels.toLocaleString()} hotels available in this catalogue`}
            </p>
          </div>

          {(searchInput || currentDestination) && (
            <button
              type="button"
              onClick={clearSearch}
              className="text-sm font-semibold text-indigo-700 hover:text-indigo-900"
            >
              Clear search ×
            </button>
          )}

        </div>

        {/* HOTELBEDS INFORMATION */}

        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-900">
          Hotel information is provided by Hotelbeds. Prices and room availability are shown only after a live availability search.
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => setError("")}
              className="font-bold"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {/* HOTEL GRID */}

        {loading ? (

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: PAGE_SIZE }).map(
              (_, index) => (
                <HotelSkeleton key={index} />
              )
            )}
          </div>

        ) : hotels.length > 0 ? (

          <motion.div
            layout
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {hotels.map((hotel) => (
              <HotelCard
                key={hotel._id || hotel.providerCode}
                hotel={hotel}
                onView={handleViewDetails}
                onBook={handleBook}
              />
            ))}
          </motion.div>

        ) : (

          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">

            <h3 className="text-xl font-bold text-gray-900">
              No hotels found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              No matching destination was found. Try another city or choose a different destination.
            </p>

            {(searchInput || currentDestination) && (
              <button
                type="button"
                onClick={clearSearch}
                className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Clear search
              </button>
            )}

          </div>
        )}

        {/* PAGINATION */}

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-gray-200 pt-6 sm:flex-row">

          <p className="text-sm text-gray-500">
            {totalHotels
              ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                  page * PAGE_SIZE,
                  totalHotels
                )} of ${totalHotels}`
              : "No results"}{" "}
            · Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">

            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() =>
                setPage((value) => Math.max(1, value - 1))
              }
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((value) =>
                  Math.min(totalPages, value + 1)
                )
              }
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>

          </div>
        </div>

        {/* HOTEL DETAILS MODAL */}

        <AnimatePresence>
          {selectedHotel && (

            <motion.div
              className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/75 p-3 sm:p-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedHotel(null)}
            >

              <motion.div
                className="my-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
                initial={{ scale: 0.96, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.96, y: 20 }}
                onClick={(event) => event.stopPropagation()}
              >

                {(() => {
                  const galleryImages =
                    getHotelGalleryImages(selectedHotel);

                  const facilities = Array.isArray(
                    selectedHotel.facilities
                  )
                    ? selectedHotel.facilities
                    : [];

                  const rooms = Array.isArray(
                    selectedHotel.rooms
                  )
                    ? selectedHotel.rooms
                    : [];

                  return (
                    <>

                      {/* MAIN HOTEL IMAGE */}

                      <div className="relative bg-slate-100">

                        <HotelImage
                          hotel={selectedHotel}
                          className="h-64 w-full bg-gray-200 object-cover sm:h-[420px]"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />

                        <button
                          type="button"
                          onClick={() => setSelectedHotel(null)}
                          aria-label="Close hotel details"
                          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl text-gray-800 shadow-lg transition hover:bg-gray-100"
                        >
                          ×
                        </button>

                        <div className="absolute bottom-5 left-5 right-5 text-white">

                          <span className="inline-block rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-indigo-700">
                            {getHotelCategory(selectedHotel)}
                          </span>

                          <h2 className="mt-3 text-2xl font-extrabold sm:text-4xl">
                            {selectedHotel.name}
                          </h2>

                          <p className="mt-2 text-sm text-white/90">
                            {getHotelLocation(selectedHotel)}
                          </p>

                        </div>
                      </div>

                      {/* HOTEL GALLERY */}

                      {galleryImages.length > 1 && (

                        <div className="grid grid-cols-3 gap-2 bg-white p-3 sm:grid-cols-4 sm:p-4">

                          {galleryImages.slice(1, 5).map(
                            (image, index) => (

                              <img
                                key={`${image}-${index}`}
                                src={image}
                                alt={`${selectedHotel.name} hotel view ${index + 2}`}
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.style.display =
                                    "none";
                                }}
                                className="h-24 w-full rounded-lg bg-gray-100 object-cover sm:h-32"
                              />

                            )
                          )}

                        </div>
                      )}

                      {/* HOTEL DETAILS */}

                      <div className="p-5 sm:p-8">

                        <div className="grid gap-8 lg:grid-cols-[1fr_300px]">

                          <div>

                            {/* ABOUT */}

                            <div>
                              <h3 className="text-xl font-bold text-gray-900">
                                About this hotel
                              </h3>

                              <p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-600">
                                {selectedHotel.description ||
                                  "No hotel description is available."}
                              </p>
                            </div>

                            {/* LOCATION */}

                            <div className="mt-8">

                              <h3 className="text-xl font-bold text-gray-900">
                                Location and address
                              </h3>

                              <p className="mt-3 text-sm leading-6 text-gray-600">
                                {getHotelAddress(selectedHotel)}

                                {selectedHotel.city
                                  ? `, ${selectedHotel.city}`
                                  : ""}
                              </p>

                              {selectedHotel.coordinates?.latitude != null &&
                                selectedHotel.coordinates?.longitude != null && (

                                  <a
                                    href={`https://www.google.com/maps?q=${selectedHotel.coordinates.latitude},${selectedHotel.coordinates.longitude}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-3 inline-flex text-sm font-semibold text-indigo-700 hover:underline"
                                  >
                                    View location on Google Maps
                                  </a>

                                )}

                            </div>

                            {/* FACILITIES */}

                            <div className="mt-8">

                              <h3 className="text-xl font-bold text-gray-900">
                                Hotel facilities
                              </h3>

                              {facilities.length > 0 ? (

                                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">

                                  {facilities.slice(0, 24).map(
                                    (facility, index) => (

                                      <div
                                        key={`${facility?.facilityCode || "facility"}-${index}`}
                                        className="flex items-start gap-2 rounded-lg border border-gray-100 bg-slate-50 p-3 text-sm text-gray-700"
                                      >

                                        <span className="font-bold text-indigo-600">
                                          ✓
                                        </span>

                                        <span>
                                          {getFacilityLabel(facility)}
                                        </span>

                                      </div>

                                    )
                                  )}

                                </div>

                              ) : (

                                <p className="mt-3 text-sm text-gray-500">
                                  Facility information is not available in the cached hotel record.
                                </p>

                              )}

                            </div>

                            {/* ROOM INFORMATION */}

                            <div className="mt-8">

                              <h3 className="text-xl font-bold text-gray-900">
                                Room information
                              </h3>

                              {rooms.length > 0 ? (

                                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

                                  {rooms.map((room, index) => (

                                    <div
                                      key={`${room.roomCode || room.roomType || "room"}-${index}`}
                                      className="rounded-xl border border-gray-200 p-4"
                                    >

                                      <p className="font-semibold text-gray-900">
                                        {room.roomName ||
                                          room.name ||
                                          room.roomCode ||
                                          room.roomType ||
                                          `Room ${index + 1}`}
                                      </p>

                                      {room.roomCode && (

                                        <p className="mt-1 text-xs text-gray-500">
                                          Room code: {room.roomCode}
                                        </p>

                                      )}

                                      <p className="mt-2 text-sm text-gray-600">
                                        Maximum guests: {room.maxPax || "Not specified"}
                                      </p>

                                    </div>

                                  ))}

                                </div>

                              ) : (

                                <p className="mt-3 text-sm text-gray-500">
                                  Room information is not available in the cached hotel record.
                                </p>

                              )}

                            </div>

                          </div>

                          {/* BOOKING SIDEBAR */}

                          <aside className="h-fit rounded-2xl border border-gray-200 bg-slate-50 p-5">

                            <h3 className="text-lg font-bold text-gray-900">
                              Plan your stay
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-gray-600">
                              Check available rooms, travel dates and live rates through our booking page.
                            </p>

                            <div className="mt-5 space-y-3 text-sm text-gray-600">

                              <div className="flex justify-between gap-3">

                                <span>Destination</span>

                                <strong className="text-right text-gray-900">
                                  {selectedHotel.city ||
                                    selectedHotel.destinationCode ||
                                    "Not specified"}
                                </strong>

                              </div>

                              <div className="flex justify-between gap-3">

                                <span>Hotel category</span>

                                <strong className="text-right text-gray-900">
                                  {getHotelCategory(selectedHotel)}
                                </strong>

                              </div>

                            </div>

                            <button
                              type="button"
                              onClick={() => handleBook(selectedHotel)}
                              className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-bold text-white shadow-sm transition hover:bg-indigo-700"
                            >
                              Check Availability & Book
                            </button>

                            <p className="mt-3 text-center text-xs leading-5 text-gray-500">
                              Room availability and prices are checked on the booking page. A booking request is not a confirmed reservation.
                            </p>

                          </aside>

                        </div>

                        {/* HOTELBEDS CODE */}

                        <p className="mt-8 border-t border-gray-100 pt-4 text-xs text-gray-400">
                          Hotelbeds property code: {selectedHotel.providerCode}
                        </p>

                      </div>

                    </>
                  );
                })()}

              </motion.div>

            </motion.div>

          )}
        </AnimatePresence>

      </div>
    </section>
  );
}
