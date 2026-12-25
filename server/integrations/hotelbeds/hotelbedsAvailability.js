
import { hotelbedsRequest } from "./hotelbedsClient.js";

export async function searchHotelbedsAvailability({
  hotelCodes,
  checkIn,
  checkOut,
  adults = 2,
  rooms = 1
}) {
  const requestBody = {
    stay: {
      checkIn,
      checkOut
    },
    occupancies: [
      {
        rooms,
        adults,
        children: 0
      }
    ],
    hotels: {
      hotel: hotelCodes
    }
  };

  return hotelbedsRequest(
    "POST",
    "/hotel-api/1.0/hotels",
    requestBody,
    undefined,
    { mtls: true }
  );
}
