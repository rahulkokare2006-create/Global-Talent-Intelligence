import { useState } from "react";
import { Building2, CheckCircle2, EyeOff, Globe, MapPin, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { rankingService } from "../api/services";
import { CANDIDATE_POOL, COMPANY_PROFILE } from "../data/company";

const ROLE_REQUIRED_SKILLS = [
  "Python & FastAPI",
  "SQL & Relational Modeling",
  "React & TypeScript",
  "Docker & CI/CD",
];

export default function CompanyDashboardPage() {
  const { shortlistedCandidateIds, toggleShortlistCandidate } = useAuth();
  const [blindMode, setBlindMode] = useState(true);
  const [skillQuery, setSkillQuery] = useState("");
  const [minLevel, setMinLevel] = useState(1);
  const [minMatch, setMinMatch] = useState(75);
  const [minExperience, setMinExperience] = useState(0);
  const [aiMatches, setAiMatches] = useState(null);
  const [aiError, setAiError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  async function runAiBlindMatch() {
    setAiLoading(true);
    setAiError("");
    try {
      const res = await rankingService.matchCandidates({
        job_id: "job-backend-01",
        include_cohort_peers: true,
      });
      setAiMatches(res.data);
    } catch (err) {
      setAiError(`AI Engine offline (${err.message}). Showing sample pool below.`);
    } finally {
      setAiLoading(false);
    }
  }

  const filteredCandidates = CANDIDATE_POOL.filter((cand) => {
    const q = skillQuery.trim().toLowerCase();
    if (
      q &&
      !cand.verifiedSkills.some((s) => s.name.toLowerCase().includes(q)) &&
      !cand.projects.some((p) => p.toLowerCase().includes(q)) &&
      !cand.roleHeadline.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (!cand.verifiedSkills.some((s) => s.level >= minLevel)) return false;
    if (cand.jobMatch < minMatch) return false;
    if (cand.experienceYears < minExperience) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* COMPANY PROFILE */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#0A66C2] text-lg font-bold text-white">
              {COMPANY_PROFILE.initials}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#191919]">{COMPANY_PROFILE.name}</h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[#666666]">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {COMPANY_PROFILE.industry}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {COMPANY_PROFILE.location}
                </span>
                <a
                  href={COMPANY_PROFILE.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0A66C2] hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Website
                </a>
              </div>
              <p className="mt-2 max-w-3xl text-sm text-[#191919]">
                {COMPANY_PROFILE.description}
              </p>
            </div>
          </div>
        </div>

        {/* DASHBOARD METRICS */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active Jobs", value: COMPANY_PROFILE.metrics.activeJobs },
            { label: "Total Applicants", value: COMPANY_PROFILE.metrics.totalApplicants },
            { label: "Recommended Candidates", value: COMPANY_PROFILE.metrics.recommendedCandidates },
            { label: "Shortlisted Candidates", value: shortlistedCandidateIds.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5"
            >
              <div className="text-xs text-[#666666]">{stat.label}</div>
              <div className="mt-1 text-2xl font-bold text-[#191919]">{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CANDIDATE DISCOVERY + BLIND RECRUITMENT MODE */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9DDE3] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#191919]">
              Skill-Based Candidate Discovery
            </h2>
            <p className="text-xs text-[#666666]">
              Search by demonstrated skills, verified levels, projects, credentials, and job match — never college prestige or academic marks.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setBlindMode((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded border px-3.5 py-2 text-xs font-semibold ${
              blindMode
                ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                : "border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F3F2EF]"
            }`}
          >
            <EyeOff className="h-4 w-4" />
            Blind Recruitment Mode: {blindMode ? "ON" : "OFF"}
          </button>
        </div>

        {blindMode && (
          <div className="mt-3 flex items-center gap-2 rounded border border-[#D9DDE3] bg-[#E8F3FF] px-3 py-2 text-xs text-[#191919]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0A66C2]" />
            <span>
              <strong>Blind Evaluation Active:</strong> Candidate names, college names, and academic marks are hidden so initial shortlisting focuses strictly on verified skills and project outcomes.
            </span>
          </div>
        )}

        {/* Search & Filters */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-medium text-[#666666]">
              Demonstrated Skill or Project
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#666666]" />
              <input
                type="search"
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                placeholder="e.g. Python, SQL, QueryTrace..."
                className="w-full rounded border border-[#D9DDE3] py-1.5 pl-8 pr-2.5 text-xs text-[#191919]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#666666]">
              Minimum Verified Skill Level
            </label>
            <select
              value={minLevel}
              onChange={(e) => setMinLevel(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
            >
              <option value={1}>Level 1+ (Beginner)</option>
              <option value={2}>Level 2+ (Working)</option>
              <option value={3}>Level 3+ (Strong)</option>
              <option value={4}>Level 4 (Advanced)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#666666]">
              Minimum Job Match (%)
            </label>
            <select
              value={minMatch}
              onChange={(e) => setMinMatch(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
            >
              <option value={0}>Any Match</option>
              <option value={75}>75%+ Match</option>
              <option value={85}>85%+ Match</option>
              <option value={90}>90%+ Match</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#666666]">
              Relevant Experience
            </label>
            <select
              value={minExperience}
              onChange={(e) => setMinExperience(Number(e.target.value))}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
            >
              <option value={0}>All (Students & Experienced)</option>
              <option value={1}>1+ year</option>
              <option value={2}>2+ years</option>
            </select>
          </div>
        </div>

        {/* Candidate Results */}
        <div className="mt-5 space-y-3">
          {filteredCandidates.map((cand) => {
            const isShortlisted = shortlistedCandidateIds.includes(cand.id);
            return (
              <div
                key={cand.id}
                className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#191919]">
                        {blindMode ? cand.blindId : cand.name}
                      </h3>
                      <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                        Credentia Rank #{cand.rank}
                      </span>
                      <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-semibold text-[#188038]">
                        {cand.jobMatch}% Job Match
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      {cand.roleHeadline} · {cand.location} · {cand.credentialsCount} verified credentials
                    </p>
                    {!blindMode && (
                      <p className="mt-0.5 text-[11px] text-[#666666]">
                        Education info (non-ranking): {cand.college} · {cand.academicMarks}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleShortlistCandidate(cand.id)}
                    className={`rounded border px-3.5 py-1.5 text-xs font-semibold ${
                      isShortlisted
                        ? "border-[#188038] bg-[#E6F4EA] text-[#188038]"
                        : "border-[#0A66C2] bg-[#0A66C2] text-white hover:bg-[#004182]"
                    }`}
                  >
                    {isShortlisted ? "Shortlisted" : "Shortlist Candidate"}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {cand.verifiedSkills.map((sk) => (
                    <span
                      key={sk.name}
                      className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs text-[#191919]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                      {sk.name} (Lvl {sk.level})
                    </span>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-4 text-[11px]">
                  <span className="text-[#188038]">
                    <strong>Matching Skills:</strong>{" "}
                    {ROLE_REQUIRED_SKILLS.filter((req) =>
                      cand.verifiedSkills.some((s) => s.name === req)
                    ).join(", ") || "None"}
                  </span>
                  <span className="text-[#B7791F]">
                    <strong>Missing Skills:</strong>{" "}
                    {ROLE_REQUIRED_SKILLS.filter(
                      (req) => !cand.verifiedSkills.some((s) => s.name === req)
                    ).join(", ") || "None"}
                  </span>
                </div>

                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded border border-[#D9DDE3] bg-white p-2.5">
                    <span className="font-semibold text-[#191919]">Verified Projects: </span>
                    <span className="text-[#666666]">{cand.projects.join(" · ")}</span>
                  </div>
                  <div className="rounded border border-[#D9DDE3] bg-white p-2.5">
                    <span className="font-semibold text-[#191919]">Relevant Experience: </span>
                    <span className="text-[#666666]">{cand.experienceSummary}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* LIVE AI BLIND MATCHING ENGINE (PRD G1, I2, I3) */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
              <ShieldCheck className="h-4 w-4 text-[#0A66C2]" />
              Live AI Blind Candidate Matching (Engine I2/I3)
            </h2>
            <p className="text-xs text-[#666666]">
              Calls <code className="rounded bg-[#F3F2EF] px-1">POST /api/v1/ranking/match</code> — scores
              proven verified levels only, hides name/college/marks, and flags claimed-not-demonstrated skills.
            </p>
          </div>
          <button
            type="button"
            onClick={runAiBlindMatch}
            disabled={aiLoading}
            className="rounded-full bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
          >
            {aiLoading ? "Matching..." : "Run AI Blind Match"}
          </button>
        </div>

        {aiError && (
          <div className="rounded border border-[#FDE293] bg-[#FEF7E0] px-3 py-2 text-xs text-[#B06000]">
            {aiError}
          </div>
        )}

        {aiMatches?.candidates && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {aiMatches.candidates.map((c) => (
              <div key={c.user_id} className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-sm font-bold text-[#191919]">{c.alias}</span>
                    <span className="ml-2 text-[#0A66C2]">{c.rank_label}</span>
                  </div>
                  <span className="text-sm font-bold text-[#188038]">
                    {c.match_percentage.toFixed(1)}%
                  </span>
                </div>
                <p className="mt-1 text-[#555555]">{c.why}</p>
                {c.claimed_but_not_demonstrated?.length > 0 && (
                  <p className="mt-1 font-medium text-[#B06000]">
                    Claimed, not demonstrated: {c.claimed_but_not_demonstrated.join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
