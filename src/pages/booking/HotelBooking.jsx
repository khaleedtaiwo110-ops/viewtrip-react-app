
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Hotel,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Search,
  Users,
  CalendarDays,
  BedDouble,
  ShieldCheck,
  AlertCircle,
  Check,
  Clock,
  Utensils,
  Ban,
  Moon,
  Info
} from "lucide-react";
import API_URL from "../../config/api";

const API_BASE = `${API_URL}`.replace(/\/+$/, "");

const getAvailabilityHotels = (data) => {
  const results = data?.results || {};

  if (Array.isArray(results?.hotels?.hotels)) {
    return results.hotels.hotels;
  }

  if (Array.isArray(results?.hotels)) {
    return results.hotels;
  }

  if (Array.isArray(results?.hotel)) {
    return results.hotel;
  }

  if (Array.isArray(results)) {
    return results;
  }

  return [];
};

const formatPrice = (amount, currency = "EUR") => {
  const value = Number(amount);

  if (!Number.isFinite(value)) return "Price unavailable";

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
};

const getRatePrice = (rate) =>
  rate?.net ?? rate?.sellingRate ?? rate?.amount ?? null;

const getCancellationLabel = (rate) => {
  const policies = rate?.cancellationPolicies || [];

  if (!policies.length) {
    return "Cancellation conditions not provided";
  }

  const firstPolicy = policies[0];

  if (Number(firstPolicy?.amount) === 0) {
    return "Free cancellation under the listed conditions";
  }

  return "Cancellation charges may apply";
};

const calculateNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);

  const difference = end.getTime() - start.getTime();

  return difference > 0
    ? Math.round(difference / 86400000)
    : 0;
};

const HotelBooking = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const params = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );

  const initialHotel = location.state?.hotel || {};

  const [hotel] = useState(
    params.get("hotel") || initialHotel.name || ""
  );

  const [hotelCode] = useState(
    params.get("hotelCode") || initialHotel.providerCode || ""
  );

  const [destinationCode] = useState(
    params.get("destinationCode") || initialHotel.destinationCode || ""
  );

  const [checkIn, setCheckIn] = useState(params.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(params.get("checkOut") || "");

  const [guests, setGuests] = useState(
    Number(params.get("guests") || 2)
  );

  const [rooms, setRooms] = useState(
    Number(params.get("rooms") || 1)
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [requests, setRequests] = useState("");

  const [availability, setAvailability] = useState([]);
  const [currency, setCurrency] = useState("EUR");
  const [selectedRate, setSelectedRate] = useState(null);

  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  const nights = useMemo(
    () => calculateNights(checkIn, checkOut),
    [checkIn, checkOut]
  );

  // ==========================================
  // LOAD CUSTOMER PROFILE
  // ==========================================

  useEffect(() => {
    const loadCustomer = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/customer/me`, {
          credentials: "include"
        });

        if (!response.ok) return;

        const data = await response.json();

        if (data.success && data.customer) {
          setName(data.customer.name || "");
          setEmail(data.customer.email || "");
          setPhone(data.customer.phone || "");
        }
      } catch (err) {
        console.error("Customer profile error:", err);
      }
    };

    loadCustomer();
  }, []);

  // ==========================================
  // EXTRACT AVAILABLE RATES
  // ==========================================

  const roomOptions = useMemo(() => {
    return availability.flatMap((availableHotel) => {
      const hotelRooms = availableHotel.rooms || [];

      return hotelRooms.flatMap((room) => {
        return (room.rates || []).map((rate, index) => ({
          ...rate,
          roomName:
            room.name ||
            room.roomName ||
            room.code ||
            "Available room",
          roomCode: room.code || "",
          rateId: `${availableHotel.code || hotelCode}-${room.code || "room"}-${index}`,
          hotelName: availableHotel.name || hotel,
          hotelCode: availableHotel.code || hotelCode
        }));
      });
    });
  }, [availability, hotel, hotelCode]);

  // ==========================================
  // SEARCH LIVE AVAILABILITY
  // ==========================================

  const searchAvailability = async (event) => {
    event.preventDefault();

    setError("");
    setAvailability([]);
    setSelectedRate(null);
    setAvailabilityMessage("");

    if (!hotelCode || !/^\d+$/.test(String(hotelCode))) {
      setError(
        "A valid Hotelbeds hotel code is required. Please select a hotel from our hotel catalogue."
      );
      return;
    }

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("Please select valid check-in and check-out dates.");
      return;
    }

    if (checkIn < today) {
      setError("Check-in cannot be in the past.");
      return;
    }

    if (
      !Number.isInteger(Number(guests)) ||
      Number(guests) < 1 ||
      Number(guests) > 9 ||
      !Number.isInteger(Number(rooms)) ||
      Number(rooms) < 1 ||
      Number(rooms) > 9
    ) {
      setError("Guests and rooms must be whole numbers between 1 and 9.");
      return;
    }

    try {
      setSearching(true);

      const query = new URLSearchParams({
        hotelCodes: String(hotelCode),
        checkIn,
        checkOut,
        adults: String(guests),
        rooms: String(rooms)
      });

      const response = await fetch(
        `${API_BASE}/api/hotelbeds/search?${query.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Hotel availability search failed."
        );
      }

      const results = data.results || {};
      const availableHotels = getAvailabilityHotels(data);

      setAvailability(availableHotels);

      setCurrency(
        results.currency ||
        results.hotels?.currency ||
        "EUR"
      );

      if (!availableHotels.length) {
        setAvailabilityMessage(
          "No availability was returned for these dates. Try different dates or contact our team for assistance."
        );
      } else {
        setAvailabilityMessage(
          `${availableHotels.length} hotel result(s) returned by Hotelbeds.`
        );
      }
    } catch (err) {
      console.error("Hotelbeds availability error:", err);
      setError(err.message || "Could not check hotel availability.");
    } finally {
      setSearching(false);
    }
  };

  // ==========================================
  // SUBMIT BOOKING ENQUIRY
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!hotel.trim() || !name.trim() || !email.trim() || !phone.trim()) {
      setError("Please complete all required contact fields.");
      return;
    }

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("Please select valid stay dates.");
      return;
    }

    if (!selectedRate) {
      setError(
        "Please search availability and select a room before submitting."
      );
      return;
    }

    const selectedPrice = getRatePrice(selectedRate);

    const selectedCurrency = selectedRate.currency || currency;

    const roomDescription = [
      `Selected room: ${selectedRate.roomName}`,
      `Room code: ${selectedRate.roomCode || "Not provided"}`,
      `Hotelbeds rate key: ${selectedRate.rateKey || "Not provided"}`,
      `Supplier price: ${formatPrice(selectedPrice, selectedCurrency)}`,
      `Rate type: ${selectedRate.rateType || "Not specified"}`,
      `Board: ${selectedRate.boardName || "Not specified"}`,
      `Guests: ${guests}`,
      `Rooms: ${rooms}`,
      `Check-in: ${checkIn}`,
      `Check-out: ${checkOut}`,
      `Nights: ${nights}`,
      `Destination code: ${destinationCode || "Not provided"}`,
      `Special requests: ${requests.trim() || "None"}`
    ].join("\n");

    const info = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      type: "hotel",
      itemName: hotel.trim(),
      checkIn,
      checkOut,
      guests: Number(guests),
      rooms: Number(rooms),
      totalPrice: selectedPrice,
      specialRequests: roomDescription
    };

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE}/api/send-booking`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(info)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not submit hotel request."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================

  if (submitted) {
    return (
      <section className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-9 max-w-lg w-full text-center shadow-xl">
          <CheckCircle2 size={54} className="text-green-600 mx-auto mb-5" />

          <h1 className="text-3xl font-black text-slate-900">
            Request submitted
          </h1>

          <p className="text-slate-500 mt-3 leading-relaxed">
            Your hotel request has been received. Our team will review
            the selected room and contact you to confirm availability,
            final pricing and booking arrangements.
          </p>

          <button
            onClick={() => navigate("/")}
            className="mt-7 bg-blue-700 hover:bg-blue-800 text-white rounded-xl px-6 py-3 font-bold"
          >
            Back to homepage
          </button>
        </div>
      </section>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <section className="min-h-screen bg-slate-50 py-10 md:py-14 px-4">
      <div className="max-w-5xl mx-auto">

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-blue-700 mb-7"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        {/* HEADER */}

        <div className="mb-8">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-2 rounded-full text-sm font-bold mb-4">
            <Hotel size={16} />
            ViewTrip Hotels
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-slate-900">
            Find your perfect stay
          </h1>

          <p className="text-slate-500 mt-3 max-w-2xl">
            Search hotel availability, compare available rooms and
            send your booking request to our travel team.
          </p>
        </div>

        {/* BOOKING SEARCH */}

        <form
          onSubmit={searchAvailability}
          className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 space-y-6"
        >
          <div>
            <h2 className="font-black text-xl text-slate-900">
              Your accommodation
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Choose your travel dates and occupancy.
            </p>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Hotel
            </label>

            <input
              required
              readOnly
              value={hotel}
              placeholder="Hotel name"
              className="w-full border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-slate-600 cursor-not-allowed outline-none"
            />

            {hotelCode && (
              <p className="text-xs text-slate-400 mt-2">
                Hotelbeds property code: {hotelCode}
              </p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">

            <label className="text-sm font-bold text-slate-700">
              <span className="flex items-center gap-2 mb-2">
                <CalendarDays size={16} />
                Check-in
              </span>

              <input
                required
                type="date"
                min={today}
                value={checkIn}
                onChange={(event) => {
                  setCheckIn(event.target.value);
                  setAvailability([]);
                  setSelectedRate(null);
                  setAvailabilityMessage("");
                }}
                className="w-full border border-slate-200 rounded-xl p-3"
              />
            </label>

            <label className="text-sm font-bold text-slate-700">
              <span className="flex items-center gap-2 mb-2">
                <CalendarDays size={16} />
                Check-out
              </span>

              <input
                required
                type="date"
                min={checkIn || today}
                value={checkOut}
                onChange={(event) => {
                  setCheckOut(event.target.value);
                  setAvailability([]);
                  setSelectedRate(null);
                  setAvailabilityMessage("");
                }}
                className="w-full border border-slate-200 rounded-xl p-3"
              />
            </label>

            <label className="text-sm font-bold text-slate-700">
              <span className="flex items-center gap-2 mb-2">
                <Users size={16} />
                Adults
              </span>

              <input
                required
                type="number"
                min="1"
                max="9"
                value={guests}
                onChange={(event) => {
                  setGuests(event.target.value);
                  setAvailability([]);
                  setSelectedRate(null);
                  setAvailabilityMessage("");
                }}
                className="w-full border border-slate-200 rounded-xl p-3"
              />
            </label>

            <label className="text-sm font-bold text-slate-700">
              <span className="flex items-center gap-2 mb-2">
                <BedDouble size={16} />
                Rooms
              </span>

              <input
                required
                type="number"
                min="1"
                max="9"
                value={rooms}
                onChange={(event) => {
                  setRooms(event.target.value);
                  setAvailability([]);
                  setSelectedRate(null);
                  setAvailabilityMessage("");
                }}
                className="w-full border border-slate-200 rounded-xl p-3"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={searching}
            className="w-full md:w-auto bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-black rounded-xl px-8 py-4 flex items-center justify-center gap-3"
          >
            {searching ? (
              <>
                <Loader2 className="animate-spin" size={19} />
                Checking Hotelbeds...
              </>
            ) : (
              <>
                <Search size={19} />
                Search availability
              </>
            )}
          </button>

          <p className="text-xs text-slate-400">
            Availability and rates are retrieved from the Hotelbeds
            supplier API. Rates may change before confirmation.
          </p>
        </form>

        {/* SEARCH ERRORS */}

        {error && (
          <div className="mt-5 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex gap-3">
            <AlertCircle size={20} className="shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* AVAILABILITY RESULTS */}

        {availabilityMessage && (
          <div className="mt-8">
            <h2 className="text-2xl font-black text-slate-900">
              Available rooms
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              {availabilityMessage}
            </p>

            {nights > 0 && (
              <div className="flex flex-wrap gap-3 mt-4 text-sm text-slate-600">
                <span className="bg-white border border-slate-200 rounded-full px-3 py-2">
                  <CalendarDays size={14} className="inline mr-1" />
                  {nights} night(s)
                </span>

                <span className="bg-white border border-slate-200 rounded-full px-3 py-2">
                  <Users size={14} className="inline mr-1" />
                  {guests} adult(s)
                </span>

                <span className="bg-white border border-slate-200 rounded-full px-3 py-2">
                  <BedDouble size={14} className="inline mr-1" />
                  {rooms} room(s)
                </span>
              </div>
            )}
          </div>
        )}

        {roomOptions.length > 0 && (
          <div className="mt-5 space-y-5">
            {roomOptions.map((rate) => {
              const price = getRatePrice(rate);
              const rateCurrency = rate.currency || currency;
              const isSelected = selectedRate?.rateId === rate.rateId;

              const pricePerNight =
                price !== null && nights > 0
                  ? Number(price) / nights
                  : null;

              return (
                <div
                  key={rate.rateId}
                  className={`bg-white border-2 rounded-2xl p-5 md:p-6 shadow-sm transition ${
                    isSelected
                      ? "border-blue-600 ring-2 ring-blue-100"
                      : "border-slate-100 hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-col md:flex-row justify-between gap-6">

                    {/* ROOM INFORMATION */}

                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-blue-700 mb-3">
                        <BedDouble size={20} />

                        <span className="text-xs font-bold uppercase tracking-wide">
                          Hotel room option
                        </span>
                      </div>

                      <h3 className="text-xl font-black text-slate-900">
                        {rate.roomName}
                      </h3>

                      {rate.roomCode && (
                        <p className="text-xs text-slate-400 mt-1">
                          Room code: {rate.roomCode}
                        </p>
                      )}

                      {/* MEAL PLAN */}

                      <div className="mt-4 flex items-start gap-3">
                        <Utensils size={18} className="text-slate-400 mt-0.5" />

                        <div>
                          <p className="text-sm font-bold text-slate-700">
                            Meal plan
                          </p>

                          <p className="text-sm text-slate-500">
                            {rate.boardName || "Not specified by supplier"}
                          </p>
                        </div>
                      </div>

                      {/* RATE DETAILS */}

                      <div className="flex flex-wrap gap-2 mt-4 text-xs">
                        {rate.rateType && (
                          <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full font-semibold">
                            {rate.rateType}
                          </span>
                        )}

                        {rate.rateClass && (
                          <span className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full">
                            {rate.rateClass}
                          </span>
                        )}

                        {rate.allotment !== undefined && (
                          <span className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full">
                            Allotment: {rate.allotment}
                          </span>
                        )}
                      </div>

                      {/* CANCELLATION POLICY */}

                      <div className="mt-5 bg-slate-50 rounded-xl p-4">
                        <div className="flex items-center gap-2">
                          {rate.cancellationPolicies?.length > 0 ? (
                            <ShieldCheck size={17} className="text-green-600" />
                          ) : (
                            <Info size={17} className="text-slate-400" />
                          )}

                          <p className="text-sm font-bold text-slate-700">
                            Cancellation information
                          </p>
                        </div>

                        <p className="text-sm text-slate-600 mt-2">
                          {getCancellationLabel(rate)}
                        </p>

                        {rate.cancellationPolicies?.length > 0 && (
                          <div className="mt-3 space-y-2">
                            {rate.cancellationPolicies.map((policy, index) => (
                              <div
                                key={index}
                                className="text-xs text-slate-500 border-t border-slate-200 pt-2"
                              >
                                {policy.amount !== undefined && (
                                  <p>
                                    Cancellation charge:{" "}
                                    <strong>
                                      {formatPrice(policy.amount, rateCurrency)}
                                    </strong>
                                  </p>
                                )}

                                {policy.from && (
                                  <p className="mt-1">
                                    Applies from: {policy.from}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* PRICE AND SELECTION */}

                    <div className="md:min-w-[210px] md:max-w-[230px] md:border-l md:border-slate-100 md:pl-6 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                          Total supplier rate
                        </p>

                        <p className="text-2xl md:text-3xl font-black text-slate-900 mt-2">
                          {formatPrice(price, rateCurrency)}
                        </p>

                        {pricePerNight !== null && (
                          <p className="text-sm text-slate-500 mt-2">
                            {formatPrice(pricePerNight, rateCurrency)} per night
                          </p>
                        )}

                        <div className="mt-4 text-xs text-slate-500 space-y-1">
                          <p>{nights} night(s)</p>
                          <p>{guests} adult(s)</p>
                          <p>{rooms} room(s)</p>
                        </div>

                        <p className="text-xs text-slate-400 mt-3">
                          Rate returned by Hotelbeds. Final price subject to confirmation.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedRate(rate)}
                        className={`mt-5 w-full rounded-xl px-5 py-3 font-bold flex items-center justify-center gap-2 ${
                          isSelected
                            ? "bg-green-600 text-white"
                            : "bg-blue-700 hover:bg-blue-800 text-white"
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check size={17} />
                            Selected
                          </>
                        ) : (
                          "Select this room"
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* NO ROOM OPTIONS */}

        {availability.length > 0 && roomOptions.length === 0 && (
          <div className="mt-5 bg-white border border-slate-200 rounded-2xl p-6 text-center">
            <Ban size={30} className="mx-auto text-slate-400 mb-3" />

            <h3 className="font-bold text-slate-800">
              No room rates available
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              Hotelbeds returned hotel data but no selectable room rates for this search.
            </p>
          </div>
        )}

        {/* CONTACT FORM */}

        {selectedRate && (
          <form
            onSubmit={handleSubmit}
            className="mt-10 bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 space-y-7"
          >
            <div>
              <div className="inline-flex items-center gap-2 text-green-700 bg-green-50 px-3 py-2 rounded-full text-sm font-bold mb-4">
                <CheckCircle2 size={16} />
                Room selected
              </div>

              <h2 className="text-2xl font-black text-slate-900">
                Complete your booking enquiry
              </h2>

              <p className="text-slate-500 text-sm mt-2">
                Our team will contact you to confirm the final price
                and reservation arrangements.
              </p>
            </div>

            {/* SELECTED ROOM SUMMARY */}

            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-blue-800 font-bold">
                <Hotel size={19} />
                {hotel}
              </div>

              <p className="text-sm font-bold text-slate-800 mt-4">
                {selectedRate.roomName}
              </p>

              <p className="text-sm text-slate-600 mt-1">
                {selectedRate.boardName || "Meal plan not specified"}
              </p>

              <div className="grid sm:grid-cols-2 gap-3 mt-4 text-sm text-slate-600">
                <div>
                  <p className="text-xs text-slate-400">Check-in</p>
                  <p className="font-semibold">{checkIn}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Check-out</p>
                  <p className="font-semibold">{checkOut}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Guests</p>
                  <p className="font-semibold">{guests} adults</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Rooms</p>
                  <p className="font-semibold">{rooms}</p>
                </div>
              </div>

              <div className="border-t border-blue-200 mt-5 pt-4">
                <p className="text-xs text-blue-700 font-bold uppercase">
                  Supplier rate
                </p>

                <p className="text-2xl font-black text-blue-800 mt-1">
                  {formatPrice(
                    getRatePrice(selectedRate),
                    selectedRate.currency || currency
                  )}
                </p>

                {nights > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    {nights} night(s)
                  </p>
                )}
              </div>
            </div>

            {/* CUSTOMER DETAILS */}

            <div>
              <h3 className="font-black text-lg mb-4">
                Contact information
              </h3>

              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Full name"
                  className="border border-slate-200 rounded-xl p-3.5"
                />

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Email address"
                  className="border border-slate-200 rounded-xl p-3.5"
                />

                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Phone number"
                  className="border border-slate-200 rounded-xl p-3.5 sm:col-span-2"
                />
              </div>
            </div>

            {/* SPECIAL REQUESTS */}

            <div>
              <label className="font-bold text-sm text-slate-700">
                Additional requests
              </label>

              <textarea
                rows="4"
                value={requests}
                onChange={(event) => setRequests(event.target.value)}
                placeholder="Room preferences, accessibility requirements, arrival notes..."
                className="w-full border border-slate-200 rounded-xl p-3.5 mt-2"
              />
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
              <div className="flex gap-2 font-bold">
                <Clock size={18} />
                Booking confirmation required
              </div>

              <p className="mt-2">
                Selecting a room does not reserve it. This form sends
                an enquiry to ViewTrip for confirmation. Final supplier
                availability and price must be checked before payment.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex gap-2">
                <AlertCircle size={18} />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <button
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={19} />
                  Submitting request...
                </>
              ) : (
                "Submit booking enquiry"
              )}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};

export default HotelBooking;
