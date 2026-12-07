
import { useState } from "react";
import ChatMessage from "./ChatMessage";
import TripRecommendation from "./TripRecommendation";
import FlightCardList from "./FlightCardList";
import API_URL from "../config/api";

// Extract only actual Hotelbeds room offers.
// Catalogue-only hotels are never displayed as available.
function getVerifiedHotelOffers(hotelResults) {
  if (!Array.isArray(hotelResults?.hotels)) {
    return [];
  }

  const verifiedOffers = [];

  hotelResults.hotels.forEach((hotel) => {
    if (!Array.isArray(hotel.offers)) return;

    hotel.offers.forEach((offer) => {
      const price = Number(offer.price);
      const currency = offer.currency;
      const rateKey = offer.rateKey;
      const allotment = Number(offer.allotment);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        typeof currency !== "string" ||
        !/^[A-Z]{3}$/.test(currency) ||
        typeof rateKey !== "string" ||
        !rateKey.trim() ||
        !Number.isFinite(allotment) ||
        allotment <= 0 ||
        !["BOOKABLE", "RECHECK"].includes(offer.rateType)
      ) {
        return;
      }

      verifiedOffers.push({
        hotelCode: hotel.code,
        hotelName: hotel.name || "Hotel name unavailable",
        city: hotel.city || "",
        address: hotel.address || "",
        roomName: offer.roomName || "Room option",
        boardName: offer.boardName || "",
        price,
        currency,
        rateKey,
        rateCode: offer.rateType,
        requiresCheckRate: offer.requiresCheckRate === true,
      });
    });
  });

  return verifiedOffers;
}

function formatHotelPrice(price, currency) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${currency} ${price.toLocaleString()}`;
  }
}

export default function AIChat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm ViewTrip AI. Where would you love to travel? Tell me your budget and the experience you're looking for.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState([]);

  const [flightResults, setFlightResults] = useState(null);
  const [flightSearch, setFlightSearch] = useState(null);

  const [hotelResults, setHotelResults] = useState(null);
  const [hotelSearchUnavailable, setHotelSearchUnavailable] =
    useState(false);

  const sendMessage = async (event) => {
    event.preventDefault();

    const text = input.trim();

    if (!text || loading) return;

    const userMessage = {
      role: "user",
      content: text,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    setRecommendations([]);
    setFlightResults(null);
    setFlightSearch(null);
    setHotelResults(null);
    setHotelSearchUnavailable(false);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    try {
      console.log("Sending message to ViewTrip AI...");

      const response = await fetch(`${API_URL}/api/ai/chat`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          history: messages
            .filter((item) =>
              ["user", "assistant"].includes(item.role)
            )
            .slice(-8),
        }),
      });

      const responseText = await response.text();

      console.log("Backend status:", response.status);
      console.log("Backend response:", responseText);

      let data;

      try {
        data = JSON.parse(responseText);

        console.log("API RESPONSE KEYS:", Object.keys(data));
        console.log("FLIGHT RESULTS:", data.flightResults);
        console.log("FLIGHT SEARCH:", data.flightSearch);
        console.log("HOTEL RESULTS:", data.hotelResults);
      } catch {
        throw new Error(
          `Invalid backend response (HTTP ${response.status}). Check the console for details.`
        );
      }

      if (!response.ok) {
        throw new Error(
          data.error || "ViewTrip AI request failed."
        );
      }

      if (!data.answer) {
        throw new Error("The AI returned an empty response.");
      }
      console.log("FINAL AI ANSWER:", data.answer);
      console.log("FINAL FLIGHT RESULTS:", data.flightResults);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);

      setRecommendations(data.recommendations || []);

      if (data.flightResults) {
        console.log(
          "Travelport flight results:",
          data.flightResults
        );

        setFlightResults(data.flightResults);
        setFlightSearch(data.flightSearch || null);
      }

      if (data.hotelResults) {
        console.log(
          "Hotelbeds results received:",
          data.hotelResults
        );

        setHotelResults(data.hotelResults);
      }

      if (data.hotelSearchUnavailable) {
        setHotelSearchUnavailable(true);
      }
    } catch (error) {
      console.error("ViewTrip AI frontend error:", error);

      let errorMessage = error.message;

      if (error.name === "AbortError") {
        errorMessage =
          "ViewTrip AI took too long to respond. Please try again.";
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            errorMessage || "Unable to connect to ViewTrip AI.",
        },
      ]);
    } finally {
      clearTimeout(timeout);
      setLoading(false);

      console.log("ViewTrip AI request finished.");
    }
  };

  const verifiedHotelOffers =
    getVerifiedHotelOffers(hotelResults);

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6">
      <div className="text-center mb-8">
        <div className="text-4xl mb-3">✈️</div>

        <h1 className="text-3xl font-bold text-gray-900">
          ViewTrip AI
        </h1>

        <p className="text-gray-500 mt-2">
          Tell us your budget. We'll help you find your adventure.
        </p>
      </div>

      <div className="bg-white border rounded-2xl p-4 md:p-6 shadow-sm">
        <div className="min-h-[300px] max-h-[500px] overflow-y-auto mb-5">
          {messages.map((message, index) => (
            <ChatMessage
              key={index}
              message={message}
            />
          ))}

          {loading && (
            <p className="text-sm text-gray-500 animate-pulse mb-4">
              ViewTrip AI is planning your trip...
            </p>
          )}
        </div>

        {recommendations.length > 0 && (
          <div className="border-t pt-5 mb-5">
            <h2 className="font-bold text-lg mb-3">
              Recommended destinations
            </h2>

            {recommendations.map((trip) => (
              <TripRecommendation
                key={trip.id}
                trip={trip}
              />
            ))}
          </div>
        )}

        {/* TRAVELPORT FLIGHT RESULTS */}
        {flightResults && (
          <div className="border-t pt-5 mb-5">
            <h2 className="font-bold text-lg mb-2">
              Available Flights
            </h2>

            <p className="text-sm text-gray-500 mb-4">
              {flightResults.totalOffers || 0} flight options found
              {flightSearch?.origin && flightSearch?.destination
                ? ` · ${flightSearch.origin} → ${flightSearch.destination}`
                : ""}
            </p>

            {Array.isArray(flightResults.offers) &&
            flightResults.offers.length > 0 ? (
              flightSearch ? (
                <FlightCardList
                  flightList={flightResults.offers}
                  adults={flightSearch.adults}
                  passengerCount={flightSearch.passengerCount}
                  travelClass={flightSearch.travelClass}
                  origin={flightSearch.origin}
                  destination={flightSearch.destination}
                  date={flightSearch.date}
                  returnDate={flightSearch.returnDate}
                  tripType={flightSearch.tripType}
                />
              ) : (
                <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-4">
                  Flight offers were returned, but the search details
                  were missing. Please repeat the search before
                  selecting a flight.
                </p>
              )
            ) : (
              <div className="border rounded-xl p-4">
                <p className="font-medium text-gray-800">
                  No flight offers found
                </p>

                <p className="text-sm text-gray-500 mt-2">
                  Travelport did not return available flights for
                  this search. Try another date or route.
                </p>
              </div>
            )}
          </div>
        )}

        {/* HOTEL SEARCH ERROR */}
        {hotelSearchUnavailable && (
          <div className="border-t pt-5 mb-5">
            <h2 className="font-bold text-lg mb-2">
              Hotel availability
            </h2>

            <p className="text-sm text-amber-700 bg-amber-50 rounded-xl p-4">
              We couldn't verify live hotel availability with
              Hotelbeds right now. No hotels are being presented
              as available. Please try again later.
            </p>
          </div>
        )}

        {/* HOTEL RESULTS */}
        {hotelResults && (
          <div className="border-t pt-5 mb-5">
            <h2 className="font-bold text-lg mb-2">
              Available Hotels
            </h2>

            <p className="text-sm text-gray-500 mb-4">
              Live availability checked through Hotelbeds
              {hotelResults.destination?.name
                ? ` for ${hotelResults.destination.name}`
                : ""}
            </p>

            {hotelResults.ambiguous ? (
              <div className="border rounded-xl p-4 text-sm text-amber-700">
                The destination name matches multiple locations.
                Please clarify which destination you mean.
              </div>
            ) : !hotelResults.destinationFound ? (
              <div className="border rounded-xl p-4 text-sm text-gray-600">
                Hotelbeds could not identify that destination.
                Please check the destination and country.
              </div>
            ) : verifiedHotelOffers.length > 0 ? (
              <div>
                <p className="text-sm text-gray-500 mb-4">
                  {verifiedHotelOffers.length} verified room
                  {verifiedHotelOffers.length === 1
                    ? ""
                    : " options"} found
                </p>

                {verifiedHotelOffers.map((offer, index) => (
                  <div
                    key={`${offer.hotelCode}-${offer.rateKey || offer.roomName}-${index}`}
                    className="border rounded-xl p-4 mb-3"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900">
                          {offer.hotelName}
                        </h3>

                        {offer.city && (
                          <p className="text-sm text-gray-500 mt-1">
                            {offer.city}
                          </p>
                        )}
                      </div>

                      <span
                        className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${
                          offer.requiresCheckRate
                            ? "bg-amber-100 text-amber-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {offer.requiresCheckRate
                          ? "Recheck required"
                          : "Bookable rate"}
                      </span>
                    </div>

                    {offer.address && (
                      <p className="text-sm text-gray-500 mt-2">
                        {offer.address}
                      </p>
                    )}

                    <div className="border-t mt-3 pt-3">
                      <p className="text-sm font-medium">
                        {offer.roomName}
                      </p>

                      {offer.boardName && (
                        <p className="text-sm text-gray-500 mt-1">
                          {offer.boardName}
                        </p>
                      )}

                      <p className="text-lg font-bold text-blue-700 mt-3">
                        {formatHotelPrice(
                          offer.price,
                          offer.currency
                        )}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        Price returned by Hotelbeds. Final booking
                        confirmation is subject to rechecking
                        availability.
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border rounded-xl p-4">
                <p className="font-medium text-gray-800">
                  No verified room offers returned
                </p>

                <p className="text-sm text-gray-500 mt-2">
                  Hotelbeds did not return any room rates with a
                  verifiable price and currency for this search.
                  We won't show catalogue-only hotels as available.
                </p>
              </div>
            )}
          </div>
        )}

        <form
          onSubmit={sendMessage}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Describe your dream vacation..."
            className="flex-1 min-w-0 border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-600 text-white px-5 rounded-xl hover:bg-blue-700 disabled:opacity-50"
          >
            Send
          </button>
        </form>

        <p className="text-xs text-gray-400 mt-3 text-center">
          Travel estimates are indicative and subject to verification.
        </p>
      </div>
    </div>
  );
}
