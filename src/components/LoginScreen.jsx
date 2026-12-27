import React, { useState } from "react";
import { Input, Button, Alert } from "antd";
import { MailOutlined, LockOutlined } from "@ant-design/icons";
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
    <div className="min-h-[100dvh] flex items-center justify-center bg-gradient-to-br from-emerald-900 via-teal-800 to-slate-900 p-3 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-emerald-700 p-5 sm:p-6 text-white text-center">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight !m-0">Arivu Store</h1>
          <p className="text-emerald-100 text-xs sm:text-sm mt-1 !mb-0">
            Departmental Store POS &amp; Inventory Suite
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {error && (
            <Alert
              type="error"
              showIcon
              closable
              onClose={() => setError("")}
              message={error}
            />
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Staff Email
            </label>
            <Input
              size="large"
              type="email"
              prefix={<MailOutlined className="text-slate-400" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., admin@arivustore.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <Input.Password
              size="large"
              prefix={<LockOutlined className="text-slate-400" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </div>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
          >
            {loading ? "Signing in..." : "Sign In to Arivu Store"}
          </Button>

          <p className="text-xs text-slate-500 text-center pt-1 !mb-0">
            Accounts are managed in Supabase Authentication &gt; Users.
          </p>
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;
