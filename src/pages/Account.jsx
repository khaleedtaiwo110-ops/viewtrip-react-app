
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  Plane,
  ShieldCheck
} from "lucide-react";

const API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://view-trip-travels-app.onrender.com";

export default function Account() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: ""
  });

  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch(`${API_URL}/api/customer/me`, {
          credentials: "include"
        });

        if (response.ok) {
          navigate("/account/dashboard", { replace: true });
        }
      } catch (err) {
        console.error("Session check failed:", err);
      }
    };

    checkSession();
  }, [navigate]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "register" ? "register" : "login";

      const payload = mode === "register"
        ? form
        : {
            email: form.email,
            password: form.password
          };

      const response = await fetch(
        `${API_URL}/api/customer/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Something went wrong.");
      }

      navigate("/account/dashboard");

    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setForm({
      name: "",
      email: "",
      phone: "",
      password: ""
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-36 pb-16 px-4">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden">

        {/* LEFT SIDE */}
        <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white p-12">
          <div>
            <div className="flex items-center gap-3 mb-16">
              <div className="bg-orange-500 p-3 rounded-xl">
                <Plane size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold">
                  ViewTrip<span className="text-orange-400">Travels</span>
                </h2>
                <p className="text-blue-200 text-xs">
                  Your journey starts here
                </p>
              </div>
            </div>

            <h1 className="text-4xl font-bold leading-tight mb-6">
              Travel smarter.
              <br />
              Explore further.
            </h1>

            <p className="text-blue-100 leading-7 max-w-md">
              Create your ViewTrip account to keep your travel details
              together and make managing your journeys easier.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="text-orange-400" />
              <span className="text-sm">Secure customer account</span>
            </div>
            <div className="flex items-center gap-3">
              <Plane className="text-orange-400" />
              <span className="text-sm">Your trips in one place</span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="p-7 sm:p-12 lg:p-14">
          <div className="max-w-md mx-auto">

            <div className="lg:hidden flex items-center gap-3 mb-10">
              <div className="bg-orange-500 text-white p-3 rounded-xl">
                <Plane size={25} />
              </div>
              <h2 className="text-xl font-extrabold text-blue-950">
                ViewTrip<span className="text-orange-500">Travels</span>
              </h2>
            </div>

            <p className="text-orange-500 font-bold text-sm uppercase tracking-wider mb-3">
              Customer Account
            </p>

            <h1 className="text-3xl font-extrabold text-gray-900 mb-3">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h1>

            <p className="text-gray-500 mb-8">
              {mode === "login"
                ? "Sign in to access your ViewTrip account."
                : "Join ViewTrip and keep your travel details organised."}
            </p>

            <div className="grid grid-cols-2 bg-gray-100 rounded-xl p-1 mb-8">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`py-3 rounded-lg font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-blue-900 shadow"
                    : "text-gray-500"
                }`}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`py-3 rounded-lg font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-blue-900 shadow"
                    : "text-gray-500"
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {mode === "register" && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Full name
                    </label>
                    <div className="relative">
                      <UserRound className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={19} />
                      <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        required
                        autoComplete="name"
                        className="w-full border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Phone number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={19} />
                      <input
                        type="tel"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="Enter your phone number"
                        autoComplete="tel"
                        className="w-full border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={19} />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    className="w-full border border-gray-200 rounded-xl py-3.5 pl-12 pr-4 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={19} />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    minLength={8}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    className="w-full border border-gray-200 rounded-xl py-3.5 pl-12 pr-12 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {mode === "register" && (
                  <p className="text-xs text-gray-400 mt-2">
                    Password must contain at least 8 characters.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-4 rounded-xl shadow-lg shadow-orange-100 transition"
              >
                {loading
                  ? "Please wait..."
                  : mode === "login"
                  ? "Sign In"
                  : "Create Account"}

                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-8">
              {mode === "login"
                ? "Don't have an account? "
                : "Already have an account? "}

              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "register" : "login")}
                className="text-orange-500 font-bold hover:underline"
              >
                {mode === "login" ? "Register here" : "Login here"}
              </button>
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}
