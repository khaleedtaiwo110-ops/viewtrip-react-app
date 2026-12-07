
import axios from "axios";
import crypto from "crypto";

export async function testHotelbedsConnection() {
  const apiKey = process.env.HOTELBEDS_API_KEY;
  const secret = process.env.HOTELBEDS_SECRET;
  const baseUrl = process.env.HOTELBEDS_BASE_URL;

  if (!apiKey || !secret || !baseUrl) {
    throw new Error("Missing Hotelbeds environment variables.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHash("sha256")
    .update(apiKey + secret + timestamp)
    .digest("hex");

  try {
    const response = await axios.get(
      `${baseUrl}/hotel-api/1.0/status`,
      {
        headers: {
          "Api-key": apiKey,
          "X-Signature": signature,
          "Accept": "application/json"
        },
        timeout: 20000
      }
    );

    return {
      success: true,
      status: response.status,
      data: response.data
    };
  } catch (error) {
    return {
      success: false,
      status: error.response?.status || null,
      message: error.response?.data || error.message
    };
  }
}
