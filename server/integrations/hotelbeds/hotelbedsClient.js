
import axios from "axios";
import crypto from "crypto";
import https from "https";
import fs from "fs";

export async function hotelbedsRequest(
  method,
  path,
  data = undefined,
  params = undefined,
  options = {}
) {
  const apiKey = process.env.HOTELBEDS_API_KEY;
  const secret = process.env.HOTELBEDS_SECRET;

  const useMtls = options.mtls === true;

  const baseURL = (
    useMtls
      ? process.env.HOTELBEDS_MTLS_BASE_URL
      : process.env.HOTELBEDS_BASE_URL
  )?.replace(/\/+$/, "");

  if (!apiKey || !secret || !baseURL) {
    throw new Error("Hotelbeds environment variables are missing.");
  }

  const timestamp = Math.floor(Date.now() / 1000);

  const signature = crypto
    .createHash("sha256")
    .update(apiKey + secret + timestamp)
    .digest("hex");

  let httpsAgent;

  if (useMtls) {
    const certPath = process.env.HOTELBEDS_CERT_PATH;
    const keyPath = process.env.HOTELBEDS_PRIVATE_KEY_PATH;

    if (!certPath || !keyPath) {
      throw new Error("Hotelbeds mTLS certificate paths are missing.");
    }

    httpsAgent = new https.Agent({
      cert: fs.readFileSync(certPath),
      key: fs.readFileSync(keyPath),
      rejectUnauthorized: true,
      keepAlive: true
    });
  }

  try {
    const response = await axios({
      method,
      url: `${baseURL}${path}`,
      data,
      params,
      timeout: 30000,
      httpsAgent,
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
    console.error("mTLS enabled:", useMtls);
    console.error("HTTP Status:", error.response?.status);
    console.error("Provider Response:", error.response?.data);
    console.error("Error Message:", error.message);
    console.error("==========================================");

    throw error;
  } finally {
    httpsAgent?.destroy();
  }
}
