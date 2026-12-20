import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ROLES = [
  {
    id: "Student",
    title: "Student",
    subtitle: "Verify skills, upload projects, and get discovered for internships & roles.",
  },
  {
    id: "Professional",
    title: "Professional",
    subtitle: "Showcase career history, mentor students, submit referrals, and earn points.",
  },
  {
    id: "Company",
    title: "Company (Recruiter)",
    subtitle: "Post roles and discover candidates by demonstrated skill levels.",
  },
];

const ONBOARDING_STEPS = {
  Student: [
    "Complete your student profile and link GitHub / CodeChef / LinkedIn",
    "Upload certificates, courses, or projects to My Evidence",
    "Take a practical Skill Assessment to earn verified points",
  ],
  Professional: [
    "Complete your Professional Profile, experience, and certifications",
    "Browse verified students and accept mentorship requests",
    "Submit referrals and track your Professional Points & Leaderboard",
  ],
  Company: [
    "Review your Company / Recruiter profile",
    "Configure Blind Recruitment Mode for fair candidate evaluation",
    "Search candidates by verified skills, points, and overall rank",
  ],
};

export default function RegisterPage() {
  const { registerWithBackend } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState("Student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("");
  const [onboardingStep, setOnboardingStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [institution, setInstitution] = useState("");
  const [gradYear, setGradYear] = useState("2027");
  const [designation, setDesignation] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const headline =
      role === "Student"
        ? `Student at ${institution || "University"} · Class of ${gradYear}`
        : role === "Professional"
          ? `${designation || "Software Engineer"} at ${companyName || "Technology Org"}`
          : `Recruiting Team at ${companyName || name}`;

    try {
      await registerWithBackend({
        full_name: role === "Company" ? companyName || name : name,
        email,
        password,
        role,
        headline,
        location: location || "India",
        company: companyName,
        designation,
        industry,
      });
      setOnboardingStep(true);
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  function finishOnboarding() {
    if (role === "Company") {
      navigate("/company");
    } else if (role === "Professional") {
      navigate("/professional");
    } else {
      navigate("/dashboard");
    }
  }

  if (onboardingStep) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10">
        <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
          <span className="inline-block rounded bg-[#E6F4EA] px-2.5 py-1 text-xs font-semibold text-[#188038]">
            Saved to SQLite Database · {role} Onboarding
          </span>
          <h1 className="mt-3 text-xl font-semibold text-[#191919]">
            Welcome to Credentia{name ? `, ${name}` : ""}
          </h1>
          <p className="mt-1 text-xs text-[#666666]">
            Your {role.toLowerCase()} account is active. Recommended next steps:
          </p>

          <ul className="mt-4 space-y-2.5">
            {ONBOARDING_STEPS[role].map((step) => (
              <li
                key={step}
                className="flex items-start gap-2.5 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs text-[#191919]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66C2]" />
                <span>{step}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={finishOnboarding}
              className="rounded bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Continue to {role} Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <h1 className="text-xl font-semibold text-[#191919]">Create your Credentia account</h1>
        <p className="mt-1 text-xs text-[#666666]">
          Select your role to register in the backend database.
        </p>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {ROLES.map((item) => {
            const selected = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`rounded-md border p-3 text-left transition-colors ${
                  selected
                    ? "border-[#0A66C2] bg-[#E8F3FF]"
                    : "border-[#D9DDE3] bg-white hover:bg-[#F3F2EF]"
                }`}
              >
                <div
                  className={`text-sm font-semibold ${
                    selected ? "text-[#0A66C2]" : "text-[#191919]"
                  }`}
                >
                  {item.title}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[#666666]">{item.subtitle}</p>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-4 rounded border border-[#FCE8E6] bg-[#FCE8E6]/50 px-3 py-2 text-xs text-[#C5221F]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">
                {role === "Company" ? "Recruiter / Contact Name" : "Full Name"}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === "Company" ? "e.g. Elena Vance" : "e.g. Meera Deshmukh"}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#191919]">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">Password</label>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#191919]">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Pune, India"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
              />
            </div>
          </div>

          {role === "Student" && (
            <div className="grid gap-4 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#191919]">College / University</label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="e.g. Pune Institute of Computer Technology"
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#191919]">Expected Graduation Year</label>
                <input
                  type="text"
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
            </div>
          )}

          {role === "Professional" && (
            <div className="grid gap-4 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#191919]">Current Designation</label>
                <input
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Senior Platform Engineer"
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#191919]">Current Company</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="NavaPay Infrastructure"
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
            </div>
          )}

          {role === "Company" && (
            <div className="grid gap-4 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#191919]">Company Name</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Meridian Cloud"
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#191919]">Industry</label>
                <input
                  type="text"
                  required
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="Cloud Software"
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#191919]">Company Website</label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://company.com"
                  className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-sm focus:border-[#0A66C2] focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-[#0A66C2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
          >
            {loading ? "Creating Account..." : `Register as ${role}`}
          </button>
        </form>

        <div className="mt-5 border-t border-[#D9DDE3] pt-4 text-center text-xs text-[#666666]">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#0A66C2] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
