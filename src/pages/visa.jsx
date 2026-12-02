
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import API_URL from "../config/api";

const countryDetails = {
  Ghana: { flag: "🇬🇭", region: "West Africa" },
  Rwanda: { flag: "🇷🇼", region: "East Africa" },
  Barbados: { flag: "🇧🇧", region: "Caribbean" },
  "United Kingdom": { flag: "🇬🇧", region: "Europe" },
  "United States": { flag: "🇺🇸", region: "North America" },
  Canada: { flag: "🇨🇦", region: "North America" },
  Tanzania: { flag: "🇹🇿", region: "East Africa" },
  Kenya: { flag: "🇰🇪", region: "East Africa" },
  "South Africa": { flag: "🇿🇦", region: "Southern Africa" },
  Dubai: { flag: "🇦🇪", region: "Middle East" },
  "United Arab Emirates": { flag: "🇦🇪", region: "Middle East" },
  France: { flag: "🇫🇷", region: "Europe" },
  Germany: { flag: "🇩🇪", region: "Europe" },
  Spain: { flag: "🇪🇸", region: "Europe" },
  Italy: { flag: "🇮🇹", region: "Europe" },
  Turkey: { flag: "🇹🇷", region: "Middle East" },
  Singapore: { flag: "🇸🇬", region: "Southeast Asia" },
  Maldives: { flag: "🇲🇻", region: "South Asia" },
};

const getCountryDetails = (country) => {
  return (
    countryDetails[country] || {
      flag: "🌍",
      region: "International",
    }
  );
};

const getVisaCategory = (status) => {
  if (status === "Visa Free") return "visa-free";
  if (status === "Visa on Arrival") return "arrival";
  if (status === "eVisa") return "evisa";
  return "embassy";
};

const getCategoryLabel = (status) => {
  switch (status) {
    case "Visa Free":
      return "Visa-Free";
    case "Visa on Arrival":
      return "Visa on Arrival";
    case "eVisa":
      return "eVisa";
    default:
      return "Visa Required";
  }
};

export default function VisaDirectory() {
  const navigate = useNavigate();
  const [countriesData, setCountriesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [inputValue, setInputValue] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(null);

  useEffect(() => {
    const fetchVisas = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/api/visas?nationality=Nigeria`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load visa information."
          );
        }

        const formattedCountries = (data.visas || []).map((visa) => {
          const details = getCountryDetails(visa.country);

          return {
            ...visa,
            name: visa.country,
            status: getVisaCategory(visa.visaStatus),
            categoryLabel: getCategoryLabel(visa.visaStatus),
            flag: details.flag,
            region: details.region,
            stayDuration: visa.permittedStay || "Not specified",
            processing: visa.processingTime || "Not specified",
            fee: visa.visaFee || "Not specified",
            note: visa.notes || "No additional information provided.",
            documents: visa.requirements || [],
          };
        });

        setCountriesData(formattedCountries);
      } catch (err) {
        console.error("Visa fetch error:", err);
        setError(err.message || "Unable to load visa information.");
      } finally {
        setLoading(false);
      }
    };

    fetchVisas();
  }, []);

  const handleCheckRequirement = (e) => {
    e.preventDefault();
    setActiveSearch(inputValue.trim());
  };

  const handleReset = () => {
    setInputValue("");
    setActiveSearch("");
  };

  const filteredCountries = useMemo(() => {
    return countriesData.filter((country) => {
      const search = activeSearch.toLowerCase();

      return (
        country.name.toLowerCase().includes(search) ||
        country.region.toLowerCase().includes(search) ||
        country.visaStatus.toLowerCase().includes(search)
      );
    });
  }, [countriesData, activeSearch]);

  const visaFreeList = filteredCountries.filter(
    (country) => country.status === "visa-free"
  );

  const arrivalList = filteredCountries.filter(
    (country) => country.status === "arrival"
  );

  const evisaList = filteredCountries.filter(
    (country) => country.status === "evisa"
  );

  const embassyList = filteredCountries.filter(
    (country) => country.status === "embassy"
  );

  const renderCountryCards = (countries, type) => {
    const isVisaFree = type === "visa-free";

    const accent = isVisaFree
      ? "emerald"
      : type === "arrival"
      ? "sky"
      : type === "evisa"
      ? "indigo"
      : "amber";

    const accentClasses = {
      emerald: {
        strip: "from-emerald-400 to-teal-500",
        border: "hover:border-emerald-300",
        title: "group-hover:text-emerald-700",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dot: "bg-emerald-500",
        value: "text-emerald-700",
        button:
          "bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white",
      },
      sky: {
        strip: "from-sky-400 to-cyan-500",
        border: "hover:border-sky-300",
        title: "group-hover:text-sky-700",
        badge: "bg-sky-50 text-sky-700 border-sky-200",
        dot: "bg-sky-500",
        value: "text-sky-700",
        button:
          "bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white",
      },
      indigo: {
        strip: "from-indigo-400 to-purple-500",
        border: "hover:border-indigo-300",
        title: "group-hover:text-indigo-700",
        badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
        dot: "bg-indigo-500",
        value: "text-indigo-700",
        button:
          "bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white",
      },
      amber: {
        strip: "from-amber-400 to-orange-500",
        border: "hover:border-amber-300",
        title: "group-hover:text-amber-700",
        badge: "bg-amber-50 text-amber-700 border-amber-200",
        dot: "bg-amber-500",
        value: "text-amber-700",
        button:
          "bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white",
      },
    };

    const styles = accentClasses[accent];

    return (
      <>
        {countries.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {countries.map((country) => (
              <div
                key={country._id}
                className={`group relative bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 ${styles.border} transition-all duration-200 flex flex-col justify-between overflow-hidden`}
              >
                <div
                  className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r ${styles.strip}`}
                />

                <div>
                  <div className="flex items-start justify-between mb-4 pt-1 gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl leading-none">
                        {country.flag}
                      </span>

                      <div>
                        <h3
                          className={`text-lg font-bold text-slate-900 ${styles.title} transition-colors`}
                        >
                          {country.name}
                        </h3>
                        <span className="text-xs font-medium text-slate-400">
                          {country.region}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${styles.badge}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${styles.dot}`}
                      />
                      {country.categoryLabel}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    {country.note}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 block">Max Stay</span>
                      <span className="font-bold text-slate-800">
                        {country.stayDuration}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block">Visa Fee</span>
                      <span className={`font-bold ${styles.value}`}>
                        {country.fee}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCountry(country)}
                    className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${styles.button}`}
                  >
                    View Requirements →
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center text-slate-500 text-sm">
            No destinations found matching{" "}
            <span className="font-semibold text-slate-700">
              "{activeSearch}"
            </span>
            .
          </div>
        )}
      </>
    );
  };

  const sections = [
    {
      title: "Visa-Free Countries",
      description: "Destinations that do not require a prior visa.",
      icon: "🛂",
      count: visaFreeList.length,
      type: "visa-free",
      countries: visaFreeList,
      color: "emerald",
    },
    {
      title: "Visa on Arrival",
      description: "Destinations where eligible travellers can obtain a visa upon arrival.",
      icon: "🛬",
      count: arrivalList.length,
      type: "arrival",
      countries: arrivalList,
      color: "sky",
    },
    {
      title: "eVisa Destinations",
      description: "Destinations requiring an electronic visa application.",
      icon: "💻",
      count: evisaList.length,
      type: "evisa",
      countries: evisaList,
      color: "indigo",
    },
    {
      title: "Visa Required",
      description: "Destinations requiring a visa application before travelling.",
      icon: "🏛️",
      count: embassyList.length,
      type: "embassy",
      countries: embassyList,
      color: "amber",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-14">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-8 sm:p-12 rounded-3xl shadow-2xl border border-slate-800">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-sky-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-sky-300 text-xs font-semibold tracking-wide uppercase mb-4">
              <span>✈️</span> Global Visa & Entry Checker
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
              Which country are you traveling to?
            </h1>

            <p className="text-slate-300 text-sm sm:text-base mb-8 leading-relaxed">
              Search destinations and view visa requirements based on your
              passport nationality.
            </p>
          </div>

          <form
            onSubmit={handleCheckRequirement}
            className="relative z-10 flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-4 flex items-center text-slate-400 pointer-events-none">
                🔍
              </span>

              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (e.target.value === "") setActiveSearch("");
                }}
                placeholder="Type a country or region..."
                className="w-full pl-11 pr-4 py-4 rounded-2xl bg-white text-slate-900 placeholder-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-sky-400 text-base font-medium"
              />
            </div>

            <button
              type="submit"
              className="px-7 py-4 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold rounded-2xl shadow-lg shadow-sky-500/25 transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              Check Requirement
            </button>

            {(inputValue || activeSearch) && (
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-4 bg-white/10 hover:bg-white/20 text-slate-200 font-semibold rounded-2xl border border-white/10 transition cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </section>

        {/* Loading */}
        {loading && (
          <div className="text-center py-12 text-slate-500">
            <div className="animate-spin w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-4" />
            Loading visa information...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-5">
            <p className="font-semibold mb-1">
              Unable to load visa information
            </p>
            <p className="text-sm">{error}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 text-sm font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Country categories */}
        {!loading && !error && (
          <>
            {countriesData.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center">
                <div className="text-4xl mb-3">🌍</div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">
                  No visa information available
                </h2>
                <p className="text-sm text-slate-500">
                  Visa records for Nigerian passport holders have not been
                  published yet.
                </p>
              </div>
            ) : filteredCountries.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center text-slate-500">
                No destinations matched "{activeSearch}".
              </div>
            ) : (
              sections.map((section) => (
                <section key={section.type} className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xl">
                        {section.icon}
                      </div>

                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">
                          {section.title}
                        </h2>
                        <p className="text-sm text-slate-500">
                          {section.description}
                        </p>
                      </div>
                    </div>

                    <span className="self-start sm:self-center bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold px-3.5 py-1.5 rounded-full">
                      {section.count}{" "}
                      {section.count === 1 ? "Destination" : "Destinations"}
                    </span>
                  </div>

                  {renderCountryCards(section.countries, section.type)}
                </section>
              ))
            )}
          </>
        )}

        <p className="text-xs text-slate-500 leading-relaxed">
          Visa requirements, permitted stays, fees and processing times can
          change. Always confirm the latest rules with the relevant embassy,
          immigration authority or official government website before booking
          travel.
        </p>
      </div>

      {/* Details Modal */}
      {selectedCountry && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedCountry(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-4xl">
                  {selectedCountry.flag}
                </span>

                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {selectedCountry.name}
                  </h3>

                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {selectedCountry.categoryLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCountry(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-xl p-3">
                <span className="block text-xs text-slate-400 mb-1">
                  Maximum Stay
                </span>
                <span className="font-bold text-slate-800">
                  {selectedCountry.stayDuration}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3">
                <span className="block text-xs text-slate-400 mb-1">
                  Visa Fee
                </span>
                <span className="font-bold text-slate-800">
                  {selectedCountry.fee}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 col-span-2">
                <span className="block text-xs text-slate-400 mb-1">
                  Processing Time
                </span>
                <span className="font-bold text-slate-800">
                  {selectedCountry.processing}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {selectedCountry.note}
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Required Documents
              </h4>

              {selectedCountry.documents.length > 0 ? (
                <ul className="space-y-2">
                  {selectedCountry.documents.map((doc, index) => (
                    <li
                      key={`${doc}-${index}`}
                      className="flex items-start gap-2 text-sm text-slate-700"
                    >
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No requirements have been added yet.
                </p>
              )}
            </div>

            {selectedCountry.sourceUrl && (
              <a
                href={selectedCountry.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm text-blue-600 hover:underline"
              >
                View official information source →
              </a>
            )}

            
<div className="space-y-3">
  <button
    type="button"
    onClick={() => {
      const country = selectedCountry.name;

      navigate(
        `/booking?type=visa&country=${encodeURIComponent(country)}`
      );
    }}
    className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition cursor-pointer shadow-lg shadow-orange-500/20"
  >
    Book Now →
  </button>

  <button
    type="button"
    onClick={() => setSelectedCountry(null)}
    className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition cursor-pointer"
  >
    Close
  </button>
</div>

          </div>
        </div>
      )}
    </div>
  );
}
