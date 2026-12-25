
import { hotelbedsRequest } from "./hotelbedsClient.js";

export async function testHotelbedsConnection() {
  try {
    const data = await hotelbedsRequest(
      "GET",
      "/hotel-api/1.0/status",
      undefined,
      undefined,
      { mtls: true }
    );

    return {
      success: true,
      authentication: "mTLS",
      message: "Hotelbeds connection successful.",
      data
    };

  } catch (error) {
    return {
      success: false,
      authentication: "mTLS",
      status: error.response?.status || null,
      message: error.response?.data || error.message
    };
  }
}
