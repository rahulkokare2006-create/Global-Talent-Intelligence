import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  EyeOff,
  Globe,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { COMPANY_PROFILE } from "../data/company";
import { rankingApi } from "../api/services";
import { formatSkillLabel } from "../data/skills";

export default function CompanyDashboardPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "discover";

  const {
    shortlistedCandidateIds,
    toggleShortlistCandidate,
    savedCandidateIds,
    toggleSaveCandidate,
    recruiterJobs,
    postRecruiterJob,
  } = useAuth();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [blindMode, setBlindMode] = useState(true);
  const [skillQuery, setSkillQuery] = useState(searchParams.get("q") || "");
  const [maxRank, setMaxRank] = useState(100);
  const [minPoints, setMinPoints] = useState(0);

  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Post Job Form state
  const [showJobForm, setShowJobForm] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobLocation, setJobLocation] = useState("Pune / Hybrid");
  const [jobType, setJobType] = useState("Full-time");
  const [jobSalary, setJobSalary] = useState("₹12–16 LPA");
  const [jobSkills, setJobSkills] = useState("python, sql");

  useEffect(() => {
    let cancelled = false;
    async function loadCandidates() {
      setLoading(true);
      setError(null);
      try {
        const [lbRes, matchRes] = await Promise.all([
          rankingApi.getLeaderboard({ board: "student", pageSize: 50 }),
          rankingApi.matchCandidates({
            title: "Backend Engineer",
            required_skills: [
              { skill_name: "python", min_level: 2 },
              { skill_name: "sql", min_level: 2 },
              { skill_name: "git", min_level: 1 },
            ],
            include_cohort_peers: true,
          }),
        ]);

        const matchMap = new Map(
          (matchRes.data?.candidates || []).map((m) => [m.user_id, m])
        );

        const merged = (lbRes.data?.items || []).map((item) => {
          const m = matchMap.get(item.user_id) || {};
          return {
            ...item,
            match_pct: m.match_percentage ?? 0,
            matching_skills: (m.matched_skills || []).map((s) => s.skill_name || s),
            missing_skills: (m.gap_skills || []).map((s) => s.skill_name || s),
            claimed_but_not_demonstrated: m.claimed_but_not_demonstrated || [],
          };
        });

        if (!cancelled) setCandidates(merged);
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load candidates from Python backend.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadCandidates();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCandidates = candidates.filter((cand) => {
    const q = skillQuery.trim().toLowerCase();
    if (
      q &&
      !cand.alias.toLowerCase().includes(q) &&
      !cand.goal_role.toLowerCase().includes(q) &&
      !(cand.skills || []).some((s) => s.skill_name.toLowerCase().includes(q))
    ) {
      return false;
    }
    if (cand.rank > maxRank) return false;
    if (cand.total_points < minPoints) return false;
    return true;
  });

  function handlePostJob(e) {
    e.preventDefault();
    postRecruiterJob({
      title: jobTitle,
      location: jobLocation,
      city: jobLocation.split("/")[0].trim(),
      jobType,
      experience: "0–2 years",
      experienceBucket: jobType === "Internship" ? "Internship" : "Entry / 0–2 yrs",
      salary: jobSalary,
      requiredSkills: jobSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      preferredSkills: [],
      description: "Recruiter-posted opportunity looking for verified Credentia skills.",
      responsibilities: ["Deliver reliable backend/frontend features with clean tests."],
    });
    setJobTitle("");
    setShowJobForm(false);
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* COMPANY / RECRUITER HEADER */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#0A66C2] text-lg font-bold text-white">
              {COMPANY_PROFILE.initials}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#191919]">
                Recruiter Dashboard — {COMPANY_PROFILE.name}
              </h1>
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
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab("jobs");
              setShowJobForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            <Plus className="h-4 w-4" />
            Post Job Opening
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active Jobs", value: recruiterJobs.length },
            { label: "Verified Cohort Candidates", value: candidates.length },
            { label: "Saved Candidates", value: savedCandidateIds.length },
            { label: "Shortlisted Candidates", value: shortlistedCandidateIds.length },
          ].map((stat) => (
            <div key={stat.label} className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5">
              <div className="text-xs text-[#666666]">{stat.label}</div>
              <div className="mt-1 text-2xl font-bold text-[#191919]">{stat.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* RECRUITER SECTION TABS */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "discover", label: "Discover Students" },
          { id: "jobs", label: `Job Openings (${recruiterJobs.length})` },
          {
            id: "saved",
            label: `Shortlisted & Saved (${shortlistedCandidateIds.length + savedCandidateIds.length})`,
          },
          { id: "profile", label: "Recruiter & Company Profile" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded border px-4 py-2 text-xs font-semibold ${
              activeTab === tab.id
                ? "border-[#0A66C2] bg-[#0A66C2] text-white"
                : "border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F3F2EF]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DISCOVER STUDENTS */}
      {activeTab === "discover" && (
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9DDE3] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#191919]">
                Blind Candidate Discovery (Live Python Matching Engine)
              </h2>
              <p className="text-xs text-[#666666]">
                Powered by `/api/v1/ranking/match` & `/api/v1/ranking/leaderboard`. Protected fields are stripped by backend.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setBlindMode((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded border px-3.5 py-2 text-xs font-semibold ${
                blindMode
                  ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                  : "border-[#D9DDE3] bg-white text-[#191919]"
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
                <strong>Blind Evaluation Active:</strong> Backend returns blind aliases only (`orbit-1111`, etc.), stripping college, marks, gender, and name.
              </span>
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-[#666666]">
                Search Alias, Goal Role or Skill
              </label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#666666]" />
                <input
                  type="search"
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  placeholder="python, sql, orbit-1111..."
                  className="w-full rounded border border-[#D9DDE3] py-1.5 pl-8 pr-2.5 text-xs text-[#191919]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#666666]">
                Filter by Overall Ranking
              </label>
              <select
                value={maxRank}
                onChange={(e) => setMaxRank(Number(e.target.value))}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value={100}>All Ranks</option>
                <option value={2}>Top 2 Students</option>
                <option value={3}>Top 3 Students</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#666666]">
                Filter by Total Points
              </label>
              <select
                value={minPoints}
                onChange={(e) => setMinPoints(Number(e.target.value))}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value={0}>Any Total Points</option>
                <option value={500}>500+ pts</option>
                <option value={1000}>1,000+ pts</option>
              </select>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {loading ? (
              <div className="p-6 text-center text-sm text-[#666666]">
                Loading blind candidates from Python matching engine...
              </div>
            ) : error ? (
              <div className="p-6 text-center text-sm text-[#C5221F]">{error}</div>
            ) : filteredCandidates.length === 0 ? (
              <div className="p-6 text-center text-sm text-[#666666]">
                No candidates match the selected filters.
              </div>
            ) : (
              filteredCandidates.map((cand) => {
                const isSaved = savedCandidateIds.includes(cand.user_id);
                const isShortlisted = shortlistedCandidateIds.includes(cand.user_id);
                return (
                  <div key={cand.user_id} className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0A66C2] text-xs font-semibold text-white">
                          {cand.alias.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-[#191919]">{cand.alias}</h3>
                            <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-semibold text-[#0A66C2]">
                              TOTAL POINTS: {Number(cand.total_points).toLocaleString()} · OVERALL RANK: #{cand.rank}
                            </span>
                            <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-semibold text-[#188038]">
                              {cand.match_pct}% Match
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#666666]">
                            Goal Role: {cand.goal_role} · {cand.rank_label}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/recruiter/students/${cand.user_id}`}
                          className="rounded border border-[#0A66C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                        >
                          View Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleSaveCandidate(cand.user_id)}
                          className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-semibold ${
                            isSaved
                              ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                              : "border-[#D9DDE3] bg-white text-[#191919]"
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          {isSaved ? "Saved" : "Save Candidate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleShortlistCandidate(cand.user_id)}
                          className={`rounded border px-3 py-1.5 text-xs font-semibold ${
                            isShortlisted
                              ? "border-[#188038] bg-[#E6F4EA] text-[#188038]"
                              : "border-[#0A66C2] bg-[#0A66C2] text-white"
                          }`}
                        >
                          {isShortlisted ? "Shortlisted" : "Shortlist"}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {(cand.skills || []).map((sk) => (
                        <span
                          key={sk.skill_name}
                          className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs text-[#191919]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                          {formatSkillLabel(sk.skill_name)} (Lvl {sk.level} · {sk.points} pts)
                        </span>
                      ))}
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-4 text-[11px]">
                      <span className="text-[#188038]">
                        <strong>Matching Skills:</strong>{" "}
                        {cand.matching_skills.join(", ") || "None"}
                      </span>
                      <span className="text-[#B7791F]">
                        <strong>Missing Skills:</strong>{" "}
                        {cand.missing_skills.join(", ") || "None"}
                      </span>
                      {cand.claimed_but_not_demonstrated.length > 0 && (
                        <span className="text-[#666666]">
                          <strong>Claimed (Not Demonstrated):</strong>{" "}
                          {cand.claimed_but_not_demonstrated.join(", ")}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-[11px] text-[#666666]">{cand.why}</p>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* TAB 2: JOB OPENINGS */}
      {activeTab === "jobs" && (
        <section className="space-y-4">
          {showJobForm && (
            <form onSubmit={handlePostJob} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#191919]">Post New Job Opening</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Job Title (e.g. Backend Python Developer)"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                  placeholder="Location"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs"
                >
                  <option>Full-time</option>
                  <option>Internship</option>
                </select>
                <input
                  value={jobSalary}
                  onChange={(e) => setJobSalary(e.target.value)}
                  placeholder="Salary / Stipend"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
              </div>
              <input
                value={jobSkills}
                onChange={(e) => setJobSkills(e.target.value)}
                placeholder="Required skills (comma-separated)"
                className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowJobForm(false)} className="rounded border border-[#D9DDE3] px-3 py-1.5 text-xs">
                  Cancel
                </button>
                <button type="submit" className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white">
                  Publish Job
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {recruiterJobs.map((job) => (
              <div key={job.id} className="rounded-lg border border-[#D9DDE3] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#191919]">
                      <Briefcase className="h-4 w-4 text-[#0A66C2]" />
                      {job.title}
                    </h3>
                    <div className="text-xs text-[#666666]">
                      {job.location} · {job.jobType} · {job.salary} · Posted {job.posted}
                    </div>
                  </div>
                  <span className="rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
                    {job.requiredSkills.join(" · ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: SHORTLISTED & SAVED */}
      {activeTab === "saved" && (
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#191919]">
            Shortlisted & Saved Candidates
          </h2>
          <div className="space-y-2.5 text-xs">
            {candidates
              .filter(
                (c) =>
                  shortlistedCandidateIds.includes(c.user_id) ||
                  savedCandidateIds.includes(c.user_id)
              )
              .map((cand) => (
                <div
                  key={cand.user_id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5"
                >
                  <div>
                    <div className="font-semibold text-[#191919]">{cand.alias}</div>
                    <div className="text-[#666666]">
                      TOTAL POINTS: {Number(cand.total_points).toLocaleString()} · OVERALL RANK: #{cand.rank}
                    </div>
                  </div>
                  <Link
                    to={`/recruiter/students/${cand.user_id}`}
                    className="rounded border border-[#0A66C2] bg-white px-3 py-1.5 font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                  >
                    Open Full Breakdown
                  </Link>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* TAB 4: RECRUITER PROFILE */}
      {activeTab === "profile" && (
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3 text-sm">
          <h2 className="text-base font-semibold text-[#191919]">Recruiter & Company Profile</h2>
          <p className="text-[#191919]">{COMPANY_PROFILE.description}</p>
          <div className="grid gap-3 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-4 text-xs sm:grid-cols-2">
            <div><strong>Recruiter Lead:</strong> Elena Vance</div>
            <div><strong>Company:</strong> {COMPANY_PROFILE.name}</div>
            <div><strong>Industry:</strong> {COMPANY_PROFILE.industry}</div>
            <div><strong>Location:</strong> {COMPANY_PROFILE.location}</div>
          </div>
        </section>
      )}
    </div>
  );
}
