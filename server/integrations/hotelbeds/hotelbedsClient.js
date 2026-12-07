
import axios from "axios";
import crypto from "crypto";

export async function hotelbedsRequest(
  method,
  path,
  data = undefined,
  params = undefined
) {
  const apiKey = process.env.HOTELBEDS_API_KEY;
  const secret = process.env.HOTELBEDS_SECRET;
  const baseURL = process.env.HOTELBEDS_BASE_URL?.replace(/\/+$/, "");

  if (!apiKey || !secret || !baseURL) {
    throw new Error("Hotelbeds environment variables are missing.");
  }

  const timestamp = Math.floor(Date.now() / 1000);

  const signature = crypto
    .createHash("sha256")
    .update(apiKey + secret + timestamp)
    .digest("hex");

  try {
    const response = await axios({
      method,
      url: `${baseURL}${path}`,
      data,
      params,
      timeout: 30000,
      headers: {
        "Api-key": apiKey,
        "X-Signature": signature,
        Accept: "application/json",
        "Content-Type": "application/json"
      }
    });

    return response.data;
  } catch (error) {
    console.error("========== HOTELBEDS API ERROR ==========");
    console.error("Endpoint:", path);
    console.error("HTTP Status:", error.response?.status);
    console.error("Provider Response:", error.response?.data);
    console.error("Request Parameters:", params);
    console.error("Error Message:", error.message);
    console.error("==========================================");

    throw error;
  }
}
