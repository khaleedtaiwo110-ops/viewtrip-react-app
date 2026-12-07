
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
  Info,
  MapPin,
  Headset,
  ChevronRight,
  BadgeCheck,
  ImageIcon,
  Moon,
  CreditCard,
  FileText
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
  if (
    amount === null ||
    amount === undefined ||
    String(amount).trim() === ""
  ) {
    return "Price unavailable";
  }

  const value = Number(amount);

  if (!Number.isFinite(value)) return "Price unavailable";

  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2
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
    params.get("destinationCode") ||
      initialHotel.destinationCode ||
      ""
  );

  const [checkIn, setCheckIn] = useState(
    params.get("checkIn") || ""
  );

  const [checkOut, setCheckOut] = useState(
    params.get("checkOut") || ""
  );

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

  const roomOptions = useMemo(() => {
    return availability.flatMap((availableHotel, hotelIndex) => {
      const hotelRooms = availableHotel.rooms || [];

      return hotelRooms.flatMap((room, roomIndex) => {
        return (room.rates || []).map((rate, rateIndex) => ({
          ...rate,
          roomName:
            room.name ||
            room.roomName ||
            room.code ||
            "Available room",
          roomCode: room.code || "",
          rateId: `${availableHotel.code || hotelCode}-${hotelIndex}-${roomIndex}-${rateIndex}`,
          hotelName: availableHotel.name || hotel,
          hotelCode: availableHotel.code || hotelCode
        }));
      });
    });
  }, [availability, hotel, hotelCode]);

  const selectedPrice = selectedRate
    ? getRatePrice(selectedRate)
    : null;

  const selectedCurrency =
    selectedRate?.currency || currency;

  const hotelLocation =
    initialHotel.location ||
    initialHotel.city ||
    initialHotel.destination ||
    "";

  const hotelImage =
    initialHotel.image ||
    initialHotel.images?.[0] ||
    "";

  const selectedCancellation =
    selectedRate
      ? getCancellationLabel(selectedRate)
      : "Select a room to view its cancellation conditions";

  // ==========================================
  // LOAD CUSTOMER PROFILE
  // ==========================================

  useEffect(() => {
    const loadCustomer = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/api/customer/me`,
          { credentials: "include" }
        );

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
  // SEARCH LIVE AVAILABILITY
  // ==========================================

  const searchAvailability = async (event) => {
    event.preventDefault();

    setError("");
    setAvailability([]);
    setSelectedRate(null);
    setAvailabilityMessage("");

    if (!hotel.trim()) {
      setError("Please select a hotel.");
      return;
    }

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
      setError(
        "Guests and rooms must be whole numbers between 1 and 9."
      );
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

      setError(
        err.message || "Could not check hotel availability."
      );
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

    if (
      !hotel.trim() ||
      !name.trim() ||
      !email.trim() ||
      !phone.trim()
    ) {
      setError("Please complete all required contact fields.");
      return;
    }

    if (!selectedRate) {
      setError(
        "Please search availability and select a room before submitting."
      );
      return;
    }

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("Please select valid stay dates.");
      return;
    }

    const selectedPrice = getRatePrice(selectedRate);

    if (
      selectedPrice === null ||
      selectedPrice === undefined ||
      !Number.isFinite(Number(selectedPrice)) ||
      Number(selectedPrice) <= 0
    ) {
      setError(
        "The selected room does not have a valid supplier price. Please select another rate."
      );
      return;
    }

    const selectedRateCurrency =
      selectedRate.currency || currency;

    const roomDescription = [
      `Selected room: ${selectedRate.roomName}`,
      `Room code: ${selectedRate.roomCode || "Not provided"}`,
      `Hotelbeds rate key: ${selectedRate.rateKey || "Not provided"}`,
      `Supplier price: ${formatPrice(selectedPrice, selectedRateCurrency)}`,
      `Rate type: ${selectedRate.rateType || "Not specified"}`,
      `Board: ${selectedRate.boardName || "Not specified"}`,
      `Guests: ${guests}`,
      `Rooms: ${rooms}`,
      `Check-in: ${checkIn}`,
      `Check-out: ${checkOut}`,
      `Nights: ${nights}`,
      `Destination code: ${destinationCode || "Not provided"}`,
      `Cancellation: ${getCancellationLabel(selectedRate)}`,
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
      totalPrice: Number(selectedPrice),
      specialRequests: roomDescription
    };

    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE}/api/send-booking`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify(info)
        }
      );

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
      <section className="min-h-screen bg-[#f5f7fb] flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-9 max-w-lg w-full text-center shadow-sm border border-slate-100">

          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={44} className="text-green-600" />
          </div>

          <p className="text-xs font-bold tracking-widest text-green-600 uppercase mb-3">
            Request received
          </p>

          <h1 className="text-3xl font-black text-slate-900">
            Your stay is one step closer!
          </h1>

          <p className="text-slate-500 mt-4 leading-7">
            Your hotel booking request has been received.
            Our team will review your selected room and contact you
            to confirm availability, final pricing and reservation arrangements.
          </p>

          <div className="bg-slate-50 rounded-2xl p-5 mt-7 text-left">

            <p className="text-xs text-slate-500">
              Selected hotel
            </p>

            <p className="font-bold text-slate-900 mt-1">
              {hotel}
            </p>

            <div className="border-t border-slate-200 my-4" />

            <div className="flex justify-between gap-3">
              <span className="text-sm text-slate-500">Room</span>
              <span className="text-sm font-bold text-slate-900 text-right">
                {selectedRate.roomName}
              </span>
            </div>

            <div className="flex justify-between gap-3 mt-3">
              <span className="text-sm text-slate-500">Stay</span>
              <span className="text-sm font-bold text-slate-900">
                {nights} nights
              </span>
            </div>

            <div className="flex justify-between gap-3 mt-3">
              <span className="text-sm text-slate-500">Supplier rate</span>
              <span className="text-sm font-bold text-slate-900">
                {formatPrice(selectedPrice, selectedCurrency)}
              </span>
            </div>

          </div>

          <button
            onClick={() => navigate("/")}
            className="mt-7 w-full bg-blue-950 hover:bg-blue-900 text-white rounded-xl px-6 py-4 font-bold"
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
    <section className="min-h-screen bg-[#f5f7fb] pb-16">

      {/* HEADER */}

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-5">

          <div className="flex items-center justify-between gap-4">

            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-slate-500 hover:text-blue-900 font-semibold text-sm"
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <div className="flex items-center gap-2 text-sm font-bold text-blue-950">
              <ShieldCheck size={19} className="text-green-600" />
              Secure booking
            </div>

          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-9">

        {/* PAGE HEADING */}

        <div className="mb-9">

          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-500 mb-3">
            <span>ViewTrip Travels</span>
            <ChevronRight size={14} />
            <span>Hotels</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-slate-950">
            Complete your hotel booking
          </h1>

          <p className="text-slate-500 mt-3 max-w-2xl leading-7">
            Search live hotel availability, compare room options
            and select the accommodation that suits your trip.
          </p>

        </div>

        {/* MAIN TWO-COLUMN LAYOUT */}

        <div className="grid lg:grid-cols-[1fr_370px] gap-7 items-start">

          {/* LEFT COLUMN */}

          <div className="space-y-6">

            {/* HOTEL SEARCH */}

            <form
              onSubmit={searchAvailability}
              className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm"
            >

              <div className="flex items-center gap-3 mb-7">

                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Hotel className="text-blue-800" size={22} />
                </div>

                <div>
                  <h2 className="font-black text-lg text-slate-900">
                    Your accommodation
                  </h2>

                  <p className="text-xs text-slate-500 mt-1">
                    Confirm your hotel and stay details
                  </p>
                </div>

              </div>

              {/* HOTEL */}

              <div className="mb-5">

                <label className="text-sm font-bold text-slate-700">
                  Selected hotel
                </label>

                <div className="relative mt-2">

                  <Hotel
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    required
                    readOnly
                    value={hotel}
                    placeholder="Hotel name"
                    className="w-full border border-slate-200 rounded-xl py-3.5 pl-11 pr-4 bg-slate-50 text-slate-700 cursor-not-allowed outline-none"
                  />

                </div>

                {hotelCode && (
                  <p className="text-xs text-slate-400 mt-2">
                    Hotelbeds property code: {hotelCode}
                  </p>
                )}

              </div>

              {/* SEARCH DETAILS */}

              <div className="grid sm:grid-cols-2 gap-4">

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <CalendarDays size={16} />
                      Check-in
                    </span>
                  </label>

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
                      setError("");
                    }}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <CalendarDays size={16} />
                      Check-out
                    </span>
                  </label>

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
                      setError("");
                    }}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <Users size={16} />
                      Adults
                    </span>
                  </label>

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
                      setError("");
                    }}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <BedDouble size={16} />
                      Rooms
                    </span>
                  </label>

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
                      setError("");
                    }}
                    className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                  />
                </div>

              </div>

              <button
                type="submit"
                disabled={searching || !hotelCode}
                className="w-full mt-6 bg-blue-950 hover:bg-blue-900 disabled:opacity-50 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2 transition-colors"
              >
                {searching ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Checking live availability...
                  </>
                ) : (
                  <>
                    <Search size={19} />
                    Search hotel availability
                  </>
                )}
              </button>

              <div className="flex items-start gap-2 mt-4">
                <Info size={15} className="text-slate-400 mt-0.5 shrink-0" />

                <p className="text-xs text-slate-400 leading-5">
                  Room availability and supplier rates are retrieved
                  through Hotelbeds. Rates can change before reservation
                  confirmation.
                </p>
              </div>

            </form>

            {/* SEARCH ERROR */}

            {error && !selectedRate && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex gap-3">
                <AlertCircle size={20} className="shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* AVAILABILITY RESULTS */}

            {availabilityMessage && (
              <div className="space-y-4">

                <div className="flex flex-wrap items-end justify-between gap-3">

                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-blue-700 mb-2">
                      Hotelbeds live results
                    </p>

                    <h2 className="text-2xl font-black text-slate-950">
                      Available room options
                    </h2>

                    <p className="text-sm text-slate-500 mt-2">
                      {availabilityMessage}
                    </p>
                  </div>

                  <div className="text-sm font-bold text-slate-600 bg-white rounded-xl border border-slate-200 px-4 py-2">
                    {nights} night(s)
                  </div>

                </div>

                <div className="flex flex-wrap gap-2 text-xs text-slate-600">

                  <span className="bg-white border border-slate-200 rounded-full px-3 py-2">
                    <CalendarDays size={13} className="inline mr-1" />
                    {checkIn} – {checkOut}
                  </span>

                  <span className="bg-white border border-slate-200 rounded-full px-3 py-2">
                    <Users size={13} className="inline mr-1" />
                    {guests} adult(s)
                  </span>

                  <span className="bg-white border border-slate-200 rounded-full px-3 py-2">
                    <BedDouble size={13} className="inline mr-1" />
                    {rooms} room(s)
                  </span>

                </div>

              </div>
            )}

            {/* ROOM CARDS */}

            {roomOptions.length > 0 && (
              <div className="space-y-5">

                {roomOptions.map((rate) => {

                  const price = getRatePrice(rate);
                  const rateCurrency = rate.currency || currency;

                  const isSelected =
                    selectedRate?.rateId === rate.rateId;

                  const validPrice =
                    price !== null &&
                    price !== undefined &&
                    String(price).trim() !== "" &&
                    Number.isFinite(Number(price)) &&
                    Number(price) > 0;

                  return (
                    <div
                      key={rate.rateId}
                      className={`bg-white rounded-2xl border-2 p-5 md:p-6 shadow-sm transition-all ${
                        isSelected
                          ? "border-blue-600 ring-2 ring-blue-100"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >

                      <div className="flex flex-col md:flex-row justify-between gap-6">

                        {/* ROOM INFORMATION */}

                        <div className="flex-1 min-w-0">

                          <div className="flex items-center gap-2 text-blue-700 mb-3">

                            <BedDouble size={20} />

                            <span className="text-xs font-bold uppercase tracking-wide">
                              Available room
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

                          <div className="flex items-start gap-3 mt-5">

                            <Utensils
                              size={18}
                              className="text-slate-400 mt-0.5"
                            />

                            <div>
                              <p className="text-sm font-bold text-slate-700">
                                Meal plan
                              </p>

                              <p className="text-sm text-slate-500 mt-1">
                                {rate.boardName ||
                                  "Not specified by supplier"}
                              </p>
                            </div>

                          </div>

                          {/* RATE DETAILS */}

                          <div className="flex flex-wrap gap-2 mt-4">

                            {rate.rateType && (
                              <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full text-xs font-semibold">
                                {rate.rateType}
                              </span>
                            )}

                            {rate.rateClass && (
                              <span className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full text-xs">
                                {rate.rateClass}
                              </span>
                            )}

                            {rate.allotment !== undefined && (
                              <span className="bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full text-xs">
                                Allotment: {rate.allotment}
                              </span>
                            )}

                          </div>

                          {/* CANCELLATION */}

                          <div className="mt-5 bg-slate-50 rounded-xl p-4">

                            <div className="flex items-center gap-2">

                              {rate.cancellationPolicies?.length > 0 ? (
                                <ShieldCheck
                                  size={17}
                                  className="text-green-600"
                                />
                              ) : (
                                <Info
                                  size={17}
                                  className="text-slate-400"
                                />
                              )}

                              <p className="text-sm font-bold text-slate-700">
                                Cancellation information
                              </p>

                            </div>

                            <p className="text-sm text-slate-600 mt-2">
                              {getCancellationLabel(rate)}
                            </p>

                            {rate.cancellationPolicies?.map(
                              (policy, index) => (
                                <div
                                  key={index}
                                  className="text-xs text-slate-500 border-t border-slate-200 pt-2 mt-3"
                                >

                                  {policy.amount !== undefined && (
                                    <p>
                                      Cancellation charge:{" "}
                                      <strong>
                                        {formatPrice(
                                          policy.amount,
                                          rateCurrency
                                        )}
                                      </strong>
                                    </p>
                                  )}

                                  {policy.from && (
                                    <p className="mt-1">
                                      Applies from: {policy.from}
                                    </p>
                                  )}

                                </div>
                              )
                            )}

                          </div>

                        </div>

                        {/* PRICE PANEL */}

                        <div className="md:min-w-[210px] md:max-w-[230px] md:border-l md:border-slate-100 md:pl-6 flex flex-col justify-between">

                          <div>

                            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                              Total supplier rate
                            </p>

                            <p className="text-2xl md:text-3xl font-black text-slate-900 mt-2">
                              {formatPrice(price, rateCurrency)}
                            </p>

                            <div className="mt-4 text-xs text-slate-500 space-y-2">

                              <p className="flex items-center gap-2">
                                <Moon size={14} />
                                {nights} night(s)
                              </p>

                              <p className="flex items-center gap-2">
                                <Users size={14} />
                                {guests} adult(s)
                              </p>

                              <p className="flex items-center gap-2">
                                <BedDouble size={14} />
                                {rooms} room(s)
                              </p>

                            </div>

                            <p className="text-xs text-slate-400 mt-4 leading-5">
                              Supplier rate returned by Hotelbeds.
                            </p>

                          </div>

                          <button
                            type="button"
                            disabled={!validPrice}
                            onClick={() => {
                              setSelectedRate(rate);
                              setError("");

                              document
                                .getElementById("hotel-contact")
                                ?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start"
                                });
                            }}
                            className={`mt-5 w-full rounded-xl px-5 py-3 font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                              isSelected
                                ? "bg-green-600 text-white"
                                : "bg-blue-950 hover:bg-blue-900 text-white"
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

            {/* NO AVAILABILITY */}

            {availability.length > 0 && roomOptions.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">

                <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <Ban size={27} className="text-slate-400" />
                </div>

                <h3 className="font-black text-slate-900">
                  No selectable room rates
                </h3>

                <p className="text-sm text-slate-500 mt-2 leading-6">
                  Hotelbeds returned hotel information but no room
                  rates that can be selected for these dates.
                </p>

              </div>
            )}

            {/* CONTACT AND BOOKING FORM */}

            {selectedRate && (
              <form
                id="hotel-contact"
                onSubmit={handleSubmit}
                className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-7 scroll-mt-6"
              >

                <div>

                  <div className="inline-flex items-center gap-2 text-green-700 bg-green-50 px-3 py-2 rounded-full text-sm font-bold mb-4">
                    <CheckCircle2 size={16} />
                    Room selected
                  </div>

                  <h2 className="text-2xl font-black text-slate-950">
                    Complete your booking enquiry
                  </h2>

                  <p className="text-sm text-slate-500 mt-2 leading-6">
                    Provide your contact details so our travel team
                    can assist with your reservation.
                  </p>

                </div>

                {/* SELECTED ROOM */}

                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5">

                  <div className="flex items-center gap-2 text-blue-900 font-bold">
                    <Hotel size={19} />
                    {hotel}
                  </div>

                  <p className="text-sm font-bold text-slate-800 mt-4">
                    {selectedRate.roomName}
                  </p>

                  <p className="text-sm text-slate-600 mt-1">
                    {selectedRate.boardName ||
                      "Meal plan not specified"}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-4 mt-5">

                    <div>
                      <p className="text-xs text-slate-400">
                        Check-in
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {checkIn}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Check-out
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {checkOut}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Guests
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {guests} adults
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Rooms
                      </p>
                      <p className="text-sm font-bold text-slate-800 mt-1">
                        {rooms}
                      </p>
                    </div>

                  </div>

                  <div className="border-t border-blue-200 mt-5 pt-4">

                    <p className="text-xs text-blue-700 font-bold uppercase">
                      Supplier rate
                    </p>

                    <p className="text-2xl font-black text-blue-950 mt-1">
                      {formatPrice(selectedPrice, selectedCurrency)}
                    </p>

                    <p className="text-xs text-slate-500 mt-2">
                      {nights} night(s) · {rooms} room(s)
                    </p>

                  </div>

                </div>

                {/* CONTACT DETAILS */}

                <div>

                  <div className="flex items-center gap-3 mb-5">

                    <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                      <Users size={20} className="text-orange-600" />
                    </div>

                    <div>
                      <h3 className="font-black text-slate-900">
                        Contact information
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Your booking contact details
                      </p>
                    </div>

                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">

                    <div className="sm:col-span-2">
                      <label className="text-sm font-bold text-slate-700">
                        Full name *
                      </label>

                      <input
                        required
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Enter your full name"
                        className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-bold text-slate-700">
                        Email address *
                      </label>

                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-bold text-slate-700">
                        Phone number *
                      </label>

                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="+234..."
                        className="w-full border border-slate-200 rounded-xl p-3.5 mt-2 outline-none focus:border-blue-700"
                      />
                    </div>

                  </div>

                </div>

                {/* SPECIAL REQUESTS */}

                <div>

                  <div className="flex items-center gap-2 mb-3">
                    <FileText size={18} className="text-slate-500" />
                    <label className="font-bold text-sm text-slate-700">
                      Special requests
                    </label>
                  </div>

                  <textarea
                    rows="4"
                    value={requests}
                    onChange={(event) => setRequests(event.target.value)}
                    placeholder="Room preferences, accessibility requirements, arrival notes or other requests..."
                    className="w-full border border-slate-200 rounded-xl p-4 outline-none resize-y focus:border-blue-700"
                  />

                </div>

                {/* NOTICE */}

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">

                  <div className="flex gap-2 items-center text-amber-800 font-bold text-sm">
                    <Clock size={18} />
                    Reservation confirmation required
                  </div>

                  <p className="text-xs text-amber-800 mt-2 leading-6">
                    Selecting a room does not reserve it.
                    This request will be reviewed by ViewTrip.
                    Final supplier availability and price must be
                    verified before payment and confirmation.
                  </p>

                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex gap-3">
                    <AlertCircle size={19} className="shrink-0" />
                    <p className="text-sm">{error}</p>
                  </div>
                )}

                {/* SUBMIT */}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-black rounded-xl py-4 flex items-center justify-center gap-2 transition-colors"
                >

                  {loading ? (
                    <>
                      <Loader2 size={19} className="animate-spin" />
                      Submitting request...
                    </>
                  ) : (
                    <>
                      Submit hotel booking request
                      <ChevronRight size={19} />
                    </>
                  )}

                </button>

                <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <ShieldCheck size={15} />
                  Secure booking information
                </div>

              </form>
            )}

          </div>

          {/* RIGHT COLUMN: STICKY BOOKING SUMMARY */}

          <aside className="lg:sticky lg:top-6 space-y-5">

            {/* HOTEL SUMMARY CARD */}

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

              {/* BLUE HEADER */}

              <div className="bg-blue-950 p-6 text-white">

                <div className="flex items-center justify-between mb-5">

                  <span className="text-xs font-bold uppercase tracking-widest text-blue-200">
                    Booking summary
                  </span>

                  <Hotel size={22} className="text-orange-400" />

                </div>

                <p className="text-sm text-blue-200 mb-1">
                  Your selected hotel
                </p>

                <h2 className="text-2xl font-black leading-tight">
                  {hotel || "Your accommodation"}
                </h2>

                {hotelLocation && (
                  <div className="flex items-center gap-2 mt-4 text-sm text-blue-100">
                    <MapPin size={16} className="text-orange-400" />
                    {hotelLocation}
                  </div>
                )}

              </div>

              {/* HOTEL IMAGE */}

              <div className="p-5 pb-0">

                <div className="h-48 rounded-xl overflow-hidden bg-slate-100 relative">

                  {hotelImage ? (
                    <img
                      src={hotelImage}
                      alt={hotel || "Selected hotel"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <ImageIcon size={36} />
                      <span className="text-xs mt-2">
                        Hotel image unavailable
                      </span>
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur rounded-lg px-3 py-2 flex items-center gap-2 text-xs font-bold text-slate-800">
                    <BadgeCheck size={15} className="text-green-600" />
                    Selected hotel
                  </div>

                </div>

              </div>

              {/* SUMMARY DETAILS */}

              <div className="p-6">

                <h3 className="font-black text-slate-900 mb-5">
                  Your stay details
                </h3>

                <div className="space-y-5">

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <CalendarDays size={18} className="text-slate-400 shrink-0" />
                      <span className="text-sm text-slate-500">
                        Check-in
                      </span>
                    </div>

                    <span className="text-sm font-bold text-slate-900 text-right">
                      {checkIn || "Not selected"}
                    </span>

                  </div>

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <CalendarDays size={18} className="text-slate-400 shrink-0" />
                      <span className="text-sm text-slate-500">
                        Check-out
                      </span>
                    </div>

                    <span className="text-sm font-bold text-slate-900 text-right">
                      {checkOut || "Not selected"}
                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <Moon size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">
                        Duration
                      </span>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      {nights} night(s)
                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <Users size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">
                        Adults
                      </span>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      {guests}
                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <BedDouble size={18} className="text-slate-400" />
                      <span className="text-sm text-slate-500">
                        Rooms
                      </span>
                    </div>

                    <span className="text-sm font-bold text-slate-900">
                      {rooms}
                    </span>

                  </div>

                </div>

                <div className="border-t border-dashed border-slate-200 my-6" />

                {/* SELECTED ROOM */}

                <h3 className="font-black text-slate-900 mb-4">
                  Selected room
                </h3>

                {selectedRate ? (

                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">

                    <div className="flex items-center gap-2 text-blue-800">
                      <CheckCircle2 size={17} />
                      <span className="text-xs font-bold">
                        Room selected
                      </span>
                    </div>

                    <p className="font-bold text-slate-900 mt-3">
                      {selectedRate.roomName}
                    </p>

                    <p className="text-xs text-slate-500 mt-2">
                      {selectedRate.boardName ||
                        "Meal plan not specified"}
                    </p>

                    <div className="mt-4 flex items-start gap-2">
                      <ShieldCheck size={16} className="text-green-600 shrink-0" />
                      <p className="text-xs text-slate-600 leading-5">
                        {selectedCancellation}
                      </p>
                    </div>

                  </div>

                ) : (

                  <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl p-5 text-center">

                    <BedDouble size={25} className="text-slate-400 mx-auto mb-3" />

                    <p className="text-sm font-bold text-slate-700">
                      No room selected yet
                    </p>

                    <p className="text-xs text-slate-400 mt-2 leading-5">
                      Search availability and select a room to see
                      your booking breakdown.
                    </p>

                  </div>

                )}

                <div className="border-t border-dashed border-slate-200 my-6" />

                {/* PRICE BREAKDOWN */}

                <h3 className="font-black text-slate-900 mb-4">
                  Price breakdown
                </h3>

                <div className="flex justify-between items-center gap-3 text-sm">

                  <span className="text-slate-500">
                    Selected room rate
                  </span>

                  <span className="font-bold text-slate-800 text-right">
                    {selectedRate
                      ? formatPrice(selectedPrice, selectedCurrency)
                      : "Not selected"}
                  </span>

                </div>

                <div className="flex justify-between items-center gap-3 text-sm mt-4">

                  <span className="text-slate-500">
                    Stay duration
                  </span>

                  <span className="font-bold text-slate-800">
                    {nights} nights
                  </span>

                </div>

                <div className="border-t border-slate-200 mt-5 pt-5">

                  <div className="flex items-center justify-between gap-3">

                    <span className="font-bold text-slate-900">
                      Supplier total
                    </span>

                    <span className="text-xl font-black text-blue-950 text-right">
                      {selectedRate
                        ? formatPrice(selectedPrice, selectedCurrency)
                        : "—"}
                    </span>

                  </div>

                  <p className="text-xs text-slate-400 mt-3 leading-5">
                    The displayed amount is the supplier rate returned
                    by Hotelbeds. Any additional ViewTrip service fees
                    will be disclosed before payment.
                  </p>

                </div>

              </div>

            </div>

            {/* CUSTOMER SUPPORT */}

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">

              <div className="flex items-center gap-3 mb-3">

                <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
                  <Headset size={21} className="text-orange-600" />
                </div>

                <div>
                  <h3 className="font-black text-slate-900 text-sm">
                    Need help with your stay?
                  </h3>

                  <p className="text-xs text-slate-500">
                    ViewTrip travel assistance
                  </p>
                </div>

              </div>

              <p className="text-xs text-slate-500 leading-6">
                Our team can assist with your hotel reservation,
                accommodation enquiries and booking arrangements.
              </p>

            </div>

            {/* TRUST */}

            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 py-2">
              <ShieldCheck size={16} />
              Secure booking information
            </div>

          </aside>

        </div>

      </div>
    </section>
  );
};

export default HotelBooking;
