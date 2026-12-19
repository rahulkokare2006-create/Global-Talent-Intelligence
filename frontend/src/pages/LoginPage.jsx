import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { loginMock } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("aarav.kulkarni@credentia.demo");
  const [password, setPassword] = useState("demo-password");
  const [rememberMe, setRememberMe] = useState(true);
  const [role, setRole] = useState("Student");
  const [forgotMessage, setForgotMessage] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    loginMock({ email, role });
    if (role === "Company") {
      navigate("/company");
    } else if (role === "Professional") {
      navigate("/profile/professional");
    } else {
      navigate("/dashboard");
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <div className="mb-5">
          <h1 className="text-xl font-semibold text-[#191919]">Sign in to Credentia</h1>
          <p className="mt-1 text-xs text-[#666666]">
            Demo authentication for local preview — select a role to explore.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#191919]" htmlFor="login-role">
              Account Role (Demo)
            </label>
            <select
              id="login-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
            >
              <option value="Student">Student</option>
              <option value="Professional">Professional</option>
              <option value="Company">Company</option>
            </select>
          </div>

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
                setForgotMessage("Mock password reset instructions would be sent to your email once FastAPI auth is connected.")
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
            className="w-full rounded bg-[#0A66C2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004182]"
          >
            Login
          </button>
        </form>

        <div className="mt-5 border-t border-[#D9DDE3] pt-4 text-center text-xs text-[#666666]">
          New to Credentia?{" "}
          <Link to="/register" className="font-semibold text-[#0A66C2] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
