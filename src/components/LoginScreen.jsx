import React, { useState } from "react";
import { useStore } from "../context/StoreContext";

const formatAuthError = (err) => {
  if (!err) return "Invalid login credentials.";
  if (err.code) return `${err.message || "Authentication failed"} (${err.code})`;
  return err.message || "Invalid login credentials.";
};

const LoginScreen = () => {
  const { loginWithEmail } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }

    try {
      setLoading(true);
      await loginWithEmail(email.trim(), password);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-900 via-teal-800 to-slate-900 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-emerald-700 p-6 text-white text-center">
          <h1 className="text-3xl font-bold tracking-tight">Arivu Store</h1>
          <p className="text-emerald-100 text-sm mt-1">
            Departmental Store POS &amp; Inventory Suite
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-200"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                className="text-xs font-bold"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Staff Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., admin@arivustore.com"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {loading ? "Signing in..." : "Sign In to Arivu Store"}
          </button>

          <p className="text-xs text-slate-500 text-center pt-2">
            Accounts are managed in Supabase Authentication &gt; Users.
          </p>
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;