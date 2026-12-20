import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const DEMO_ACCOUNTS = [
  { label: "Student Demo", email: "candidate1@gti.local", password: "demo-password" },
  { label: "Professional Demo", email: "professional@gti.local", password: "demo-password" },
  { label: "Company Demo", email: "recruiter@gti.local", password: "demo-password" },
];

export default function LoginPage() {
  const { loginWithBackend } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("candidate1@gti.local");
  const [password, setPassword] = useState("demo-password");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgotMessage, setForgotMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const user = await loginWithBackend({ email, password });
      if (user.role === "Company") {
        navigate("/company");
      } else if (user.role === "Professional") {
        navigate("/professional");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <div className="mb-4">
          <h1 className="text-xl font-semibold text-[#191919]">Sign in to Credentia</h1>
          <p className="mt-1 text-xs text-[#666666]">
            Sign in with your Student, Professional, or Company account stored in SQLite.
          </p>
        </div>

        {/* Quick Demo Account Fill */}
        <div className="mb-4 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3">
          <div className="text-[11px] font-medium text-[#666666]">Quick Fill Demo Credentials:</div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.password);
                  setError("");
                }}
                className="rounded border border-[#D9DDE3] bg-white px-2 py-1 text-[11px] font-medium text-[#191919] hover:border-[#0A66C2] hover:text-[#0A66C2]"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded border border-[#FCE8E6] bg-[#FCE8E6]/50 px-3 py-2 text-xs text-[#C5221F]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#191919]" htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#191919]" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-[#666666]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-[#D9DDE3] text-[#0A66C2]"
              />
              Remember me
            </label>

            <button
              type="button"
              onClick={() =>
                setForgotMessage("Contact your Credentia workspace administrator to reset a stored password.")
              }
              className="font-medium text-[#0A66C2] hover:underline"
            >
              Forgot password?
            </button>
          </div>

          {forgotMessage && (
            <div className="rounded border border-[#D9DDE3] bg-[#E8F3FF] px-3 py-2 text-xs text-[#0A66C2]">
              {forgotMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-[#0A66C2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="mt-5 border-t border-[#D9DDE3] pt-4 text-center text-xs text-[#666666]">
          New to Credentia?{" "}
          <Link to="/register" className="font-semibold text-[#0A66C2] hover:underline">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
