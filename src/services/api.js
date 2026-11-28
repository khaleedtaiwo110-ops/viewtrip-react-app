
import API_BASE_URL from "../config/api";

export const fetchAmadeusData = async (query) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/search?keyword=${encodeURIComponent(query)}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch Amadeus data");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Failed to fetch Amadeus data:", error);
    return [];
  }
};

