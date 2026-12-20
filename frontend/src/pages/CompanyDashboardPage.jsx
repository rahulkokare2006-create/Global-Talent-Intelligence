import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  EyeOff,
  Globe,
  MapPin,
  Megaphone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { rankingApi, recruitmentService, socialService } from "../api/services";
import { formatSkillLabel } from "../data/skills";

export default function CompanyDashboardPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "discover";

  const { savedCandidateIds, toggleSaveCandidate } = useAuth();

  const [activeTab, setActiveTab] = useState(
    initialTab === "shortlisted" ? "applications" : initialTab
  );

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t) {
      setActiveTab(t === "shortlisted" ? "applications" : t);
    } else {
      setActiveTab("discover");
    }
  }, [searchParams]);
  const [blindMode, setBlindMode] = useState(true);
  const [skillQuery, setSkillQuery] = useState(searchParams.get("q") || "");
  const [maxRank, setMaxRank] = useState(100);
  const [minPoints, setMinPoints] = useState(0);

  const [company, setCompany] = useState({
    name: "Credentia Partner",
    industry: "Technology",
    location: "Bengaluru, India",
    website: "",
    description: "",
  });
  const [companySaving, setCompanySaving] = useState(false);
  const [companyMsg, setCompanyMsg] = useState("");

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionNotice, setActionNotice] = useState("");

  // Job Form state (create or edit)
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [jobLocation, setJobLocation] = useState("Bengaluru, India");
  const [jobType, setJobType] = useState("Hybrid");
  const [jobSalary, setJobSalary] = useState("₹12L – ₹18L / yr");
  const [jobDeadline, setJobDeadline] = useState("2027-03-31");
  const [jobMinExp, setJobMinExp] = useState(0);
  const [jobSkills, setJobSkills] = useState("python, sql");

  // Interview / Feedback modal state
  const [selectedApp, setSelectedApp] = useState(null);
  const [statusChoice, setStatusChoice] = useState("interview_invited");
  const [interviewDatetime, setInterviewDatetime] = useState("2027-01-15 11:00 IST");
  const [interviewMode, setInterviewMode] = useState("Video Call");
  const [interviewLink, setInterviewLink] = useState("https://meet.credentia.example/room-101");
  const [feedbackText, setFeedbackText] = useState("");

  // Announcement state
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementSaving, setAnnouncementSaving] = useState(false);

  async function loadAllData(currentBlind = blindMode) {
    setLoading(true);
    setError(null);
    try {
      const [compRes, jobsRes, appsRes, lbRes, matchRes] = await Promise.all([
        recruitmentService.getMyCompany(),
        recruitmentService.listJobs({ mine: true }),
        recruitmentService.listRecruiterApplications("", currentBlind),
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

      if (compRes?.data) setCompany(compRes.data);
      setJobs(jobsRes?.data || []);
      setApplications(appsRes?.data || []);

      const matchMap = new Map((matchRes.data?.candidates || []).map((m) => [m.user_id, m]));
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
      setCandidates(merged);
    } catch (err) {
      setError(err.message || "Failed to load recruitment workspace.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData(blindMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blindMode]);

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

  function openNewJobForm() {
    setEditingJobId(null);
    setJobTitle("");
    setJobDescription("Looking for candidates with verified practical skills on Credentia.");
    setJobLocation("Bengaluru, India");
    setJobType("Hybrid");
    setJobSalary("₹12L – ₹18L / yr");
    setJobDeadline("2027-03-31");
    setJobMinExp(0);
    setJobSkills("python, sql");
    setShowJobForm(true);
  }

  function openEditJobForm(job) {
    setEditingJobId(job.job_id);
    setJobTitle(job.title);
    setJobDescription(job.description || "");
    setJobLocation(job.location || "Bengaluru, India");
    setJobType(job.work_type || "Hybrid");
    setJobSalary(job.salary_range || "");
    setJobDeadline(job.deadline || "");
    setJobMinExp(job.min_experience_years || 0);
    setJobSkills((job.required_skills || []).map((s) => s.skill_name || s).join(", "));
    setShowJobForm(true);
  }

  async function handleSaveJob(e) {
    e.preventDefault();
    setError(null);
    const reqSkills = jobSkills
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .map((skill_name) => ({ skill_name, min_level: 2, weight: 1.0 }));
    const payload = {
      title: jobTitle,
      description: jobDescription || "Verified skills role on Credentia.",
      required_skills: reqSkills,
      min_experience_years: Number(jobMinExp) || 0,
      location: jobLocation,
      work_type: jobType,
      salary_range: jobSalary,
      deadline: jobDeadline,
      status: "published",
    };
    try {
      if (editingJobId) {
        await recruitmentService.updateJob(editingJobId, payload);
        setActionNotice("Job opening updated in database.");
      } else {
        await recruitmentService.createJob(payload);
        setActionNotice("Job opening published to database.");
      }
      setShowJobForm(false);
      await loadAllData(blindMode);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleJobStatus(job) {
    const nextStatus = job.status === "published" ? "closed" : "published";
    try {
      await recruitmentService.updateJob(job.job_id, { status: nextStatus });
      setActionNotice(`Job "${job.title}" marked as ${nextStatus}.`);
      await loadAllData(blindMode);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteJob(job) {
    try {
      await recruitmentService.deleteJob(job.job_id);
      setActionNotice(`Job "${job.title}" deleted.`);
      await loadAllData(blindMode);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveCompany(e) {
    e.preventDefault();
    setCompanySaving(true);
    setCompanyMsg("");
    try {
      const res = await recruitmentService.updateMyCompany(company);
      setCompany(res.data);
      setCompanyMsg("Company profile saved to SQLite.");
    } catch (err) {
      setError(err.message);
    } finally {
      setCompanySaving(false);
    }
  }

  async function handleApplicationAction(e) {
    e.preventDefault();
    if (!selectedApp) return;
    try {
      await recruitmentService.updateApplicationStatus(selectedApp.application_id, {
        status: statusChoice,
        recruiter_feedback: feedbackText,
        interview_datetime: statusChoice === "interview_invited" ? interviewDatetime : "",
        interview_mode: statusChoice === "interview_invited" ? interviewMode : "",
        interview_location_or_link: statusChoice === "interview_invited" ? interviewLink : "",
      });
      setActionNotice(`Application updated to "${statusChoice}" and candidate notified.`);
      setSelectedApp(null);
      setFeedbackText("");
      await loadAllData(blindMode);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePublishAnnouncement(e) {
    e.preventDefault();
    if (!announcementText.trim()) return;
    setAnnouncementSaving(true);
    try {
      await socialService.createPost({
        post_type: "announcement",
        content: announcementText.trim(),
        tags: [company.name.replace(/\s+/g, ""), "Hiring"],
      });
      setAnnouncementText("");
      setActionNotice("Company announcement published to the shared Credentia social feed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setAnnouncementSaving(false);
    }
  }

  const companyInitials = (company.name || "CP")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  const shortlistedApps = applications.filter((a) =>
    ["shortlisted", "interview_invited", "interview_accepted", "hired"].includes(a.status)
  );

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* COMPANY / RECRUITER HEADER */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#0A66C2] text-lg font-bold text-white">
              {companyInitials}
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#191919]">
                Recruiter Dashboard — {company.name}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-[#666666]">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {company.industry}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {company.location}
                </span>
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0A66C2] hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab("jobs");
              openNewJobForm();
            }}
            className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            <Plus className="h-4 w-4" />
            Post Job Opening
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded border border-[#D9DDE3] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-medium text-[#666666]">Published Jobs</div>
            <div className="mt-0.5 text-lg font-bold text-[#191919]">
              {jobs.filter((j) => j.status === "published").length}
            </div>
          </div>
          <div className="rounded border border-[#D9DDE3] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-medium text-[#666666]">Applications</div>
            <div className="mt-0.5 text-lg font-bold text-[#0A66C2]">{applications.length}</div>
          </div>
          <div className="rounded border border-[#D9DDE3] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-medium text-[#666666]">Shortlisted / Interviews</div>
            <div className="mt-0.5 text-lg font-bold text-[#188038]">{shortlistedApps.length}</div>
          </div>
          <div className="rounded border border-[#D9DDE3] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-medium text-[#666666]">AI-Matched Pool</div>
            <div className="mt-0.5 text-lg font-bold text-[#191919]">{candidates.length}</div>
          </div>
        </div>
      </section>

      {actionNotice && (
        <div className="flex items-center justify-between rounded-lg border border-[#BCE2C6] bg-[#E6F4EA] px-4 py-2.5 text-xs font-medium text-[#188038]">
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice("")} className="underline">
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* TABS */}
      <div className="flex flex-wrap gap-2 border-b border-[#D9DDE3]">
        {[
          { id: "discover", label: `Discover Candidates (${filteredCandidates.length})` },
          { id: "applications", label: `Applications & Interviews (${applications.length})` },
          { id: "jobs", label: `Job Openings (${jobs.length})` },
          { id: "profile", label: "Company Profile & Announcements" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`border-b-2 px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? "border-[#0A66C2] text-[#0A66C2]"
                : "border-transparent text-[#666666] hover:text-[#191919]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DISCOVER STUDENTS (BLIND AI MATCHING) */}
      {activeTab === "discover" && (
        <div className="space-y-4">
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
                <input
                  type="text"
                  value={skillQuery}
                  onChange={(e) => setSkillQuery(e.target.value)}
                  placeholder="Filter by alias, role, or verified skill (e.g. python, sql)..."
                  className="w-full rounded border border-[#D9DDE3] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={maxRank}
                  onChange={(e) => setMaxRank(Number(e.target.value))}
                  className="rounded border border-[#D9DDE3] px-2.5 py-2 text-xs text-[#191919]"
                >
                  <option value={100}>All Ranks</option>
                  <option value={3}>Top 3 Ranks</option>
                  <option value={5}>Top 5 Ranks</option>
                </select>

                <select
                  value={minPoints}
                  onChange={(e) => setMinPoints(Number(e.target.value))}
                  className="rounded border border-[#D9DDE3] px-2.5 py-2 text-xs text-[#191919]"
                >
                  <option value={0}>Any Points</option>
                  <option value={300}>300+ Points</option>
                  <option value={700}>700+ Points</option>
                  <option value={1000}>1,000+ Points</option>
                </select>

                <button
                  type="button"
                  onClick={() => setBlindMode((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded border px-3 py-2 text-xs font-semibold ${
                    blindMode
                      ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                      : "border-[#D9DDE3] bg-white text-[#666666]"
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" />
                  Blind Mode: {blindMode ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </section>

          {loading ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-6 text-center text-xs text-[#666666]">
              Loading blind AI candidate matches from Python engine...
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredCandidates.map((cand) => {
                const isSaved = savedCandidateIds.includes(cand.user_id);
                return (
                  <div
                    key={cand.user_id}
                    className="rounded-lg border border-[#D9DDE3] bg-white p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0A66C2] text-sm font-bold text-white">
                            {cand.alias.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-[#191919]">
                              {blindMode ? `Alias: ${cand.alias}` : cand.alias}
                            </div>
                            <p className="text-xs text-[#666666]">{cand.goal_role}</p>
                            <div className="mt-1 inline-flex flex-wrap items-center gap-1.5 rounded bg-[#E8F3FF] px-2 py-0.5 text-[10px] font-bold text-[#0A66C2]">
                              <span>TOTAL POINTS: {cand.total_points.toLocaleString()}</span>
                              <span>·</span>
                              <span>OVERALL RANK: #{cand.rank}</span>
                            </div>
                          </div>
                        </div>

                        <span className="rounded bg-[#E6F4EA] px-2 py-1 text-xs font-bold text-[#188038]">
                          {cand.match_pct}% match
                        </span>
                      </div>

                      <div className="mt-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#666666]">
                          Verified Skills
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {(cand.skills || []).map((skill) => (
                            <span
                              key={skill.skill_name}
                              className="inline-flex items-center gap-1 rounded border border-[#BCE2C6] bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-medium text-[#188038]"
                            >
                              <ShieldCheck className="h-3 w-3" />
                              {formatSkillLabel(skill.skill_name)} (L{skill.level})
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F2EF] pt-3">
                      <Link
                        to={`/recruiter/students/${cand.user_id}`}
                        className="rounded bg-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                      >
                        Inspect Evidence
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSaveCandidate(cand.user_id)}
                        className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium ${
                          isSaved
                            ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                            : "border-[#D9DDE3] bg-white text-[#666666]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {isSaved ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPLICATIONS & INTERVIEW WORKFLOW */}
      {activeTab === "applications" && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-xs text-[#666666]">
              No applications received yet. Students can apply to your published jobs from the Jobs board.
            </div>
          ) : (
            applications.map((app) => (
              <div key={app.application_id} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#191919]">
                        {app.blind_redacted
                          ? `Blind Candidate: ${app.candidate_alias}`
                          : `${app.candidate_name} (${app.candidate_alias})`}
                      </span>
                      <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-bold text-[#0A66C2]">
                        {app.match_score}% Match · {app.total_points} pts
                      </span>
                      <span className="rounded border border-[#D9DDE3] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#191919]">
                        {app.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#666666]">
                      Applied for: <strong className="text-[#191919]">{app.job_title}</strong>
                    </p>
                    {app.cover_note && (
                      <p className="mt-1.5 text-xs text-[#191919]">“{app.cover_note}”</p>
                    )}
                    {app.interview_datetime && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#0A66C2]">
                        <Calendar className="h-3.5 w-3.5" />
                        Interview: {app.interview_datetime} · {app.interview_mode}
                      </p>
                    )}
                    {app.candidate_response_note && (
                      <p className="mt-1 text-xs text-[#188038]">
                        Candidate note: {app.candidate_response_note}
                      </p>
                    )}
                    {app.recruiter_feedback && (
                      <p className="mt-1 text-xs text-[#666666]">
                        Recruiter feedback: {app.recruiter_feedback}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedApp(app);
                        setStatusChoice("interview_invited");
                        setFeedbackText(app.recruiter_feedback || "");
                      }}
                      className="inline-flex items-center gap-1 rounded bg-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Manage / Invite
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          {selectedApp && (
            <form
              onSubmit={handleApplicationAction}
              className="rounded-lg border border-[#0A66C2] bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#191919]">
                  Update Application — {selectedApp.candidate_alias} ({selectedApp.job_title})
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="text-xs text-[#666666] hover:underline"
                >
                  Cancel
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#191919]">Decision / Stage</label>
                  <select
                    value={statusChoice}
                    onChange={(e) => setStatusChoice(e.target.value)}
                    className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                  >
                    <option value="shortlisted">Shortlist Candidate</option>
                    <option value="interview_invited">Send Interview Invitation</option>
                    <option value="hired">Mark as Hired</option>
                    <option value="rejected">Reject with Feedback</option>
                  </select>
                </div>
                {statusChoice === "interview_invited" && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#191919]">Interview Date & Time</label>
                      <input
                        type="text"
                        value={interviewDatetime}
                        onChange={(e) => setInterviewDatetime(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#191919]">Interview Mode</label>
                      <input
                        type="text"
                        value={interviewMode}
                        onChange={(e) => setInterviewMode(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#191919]">Meeting Link / Address</label>
                      <input
                        type="text"
                        value={interviewLink}
                        onChange={(e) => setInterviewLink(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                      />
                    </div>
                  </>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#191919]">Recruiter Feedback</label>
                <textarea
                  rows={2}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share constructive feedback or interview instructions..."
                  className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                Save & Notify Candidate
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 3: JOB OPENINGS (FULL CRUD) */}
      {activeTab === "jobs" && (
        <div className="space-y-4">
          {showJobForm && (
            <form onSubmit={handleSaveJob} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#191919]">
                {editingJobId ? "Edit Job Opening" : "Create New Job Opening"}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Job Title (e.g. Backend Python Engineer)"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                  placeholder="Location"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <select
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="Onsite">Onsite</option>
                </select>
                <input
                  type="text"
                  value={jobSalary}
                  onChange={(e) => setJobSalary(e.target.value)}
                  placeholder="Salary Range"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={jobDeadline}
                  onChange={(e) => setJobDeadline(e.target.value)}
                  placeholder="Deadline (YYYY-MM-DD)"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={jobMinExp}
                  onChange={(e) => setJobMinExp(e.target.value)}
                  placeholder="Min Experience (years)"
                  className="rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={jobSkills}
                  onChange={(e) => setJobSkills(e.target.value)}
                  placeholder="Required Skills (comma-separated: python, sql, git)"
                  className="sm:col-span-2 rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Role description and expectations..."
                  className="sm:col-span-2 rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
                >
                  {editingJobId ? "Save Changes" : "Publish Job"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowJobForm(false)}
                  className="rounded border border-[#D9DDE3] px-4 py-2 text-xs font-medium text-[#666666]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <div key={job.job_id} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#191919]">{job.title}</h3>
                    <p className="text-xs text-[#666666]">
                      {job.location} · {job.work_type} · {job.salary_range || "Competitive"}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      job.status === "published"
                        ? "bg-[#E6F4EA] text-[#188038]"
                        : "bg-[#F3F2EF] text-[#666666]"
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
                <p className="text-xs text-[#191919] line-clamp-2">{job.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(job.required_skills || []).map((s) => (
                    <span
                      key={s.skill_name || s}
                      className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                    >
                      {formatSkillLabel(s.skill_name || s)}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F2EF] pt-3 text-xs">
                  <span className="text-[#666666]">{job.applications_count} applicant(s)</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openEditJobForm(job)}
                      className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] px-2.5 py-1 text-xs font-medium text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleJobStatus(job)}
                      className="rounded border border-[#D9DDE3] px-2.5 py-1 text-xs font-medium text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      {job.status === "published" ? "Close" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(job)}
                      className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: COMPANY PROFILE & ANNOUNCEMENTS */}
      {activeTab === "profile" && (
        <div className="grid gap-5 md:grid-cols-2">
          <form onSubmit={handleSaveCompany} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#191919]">Edit Company Profile</h2>
            <input
              type="text"
              required
              value={company.name}
              onChange={(e) => setCompany({ ...company, name: e.target.value })}
              placeholder="Company Name"
              className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={company.industry}
              onChange={(e) => setCompany({ ...company, industry: e.target.value })}
              placeholder="Industry"
              className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={company.location}
              onChange={(e) => setCompany({ ...company, location: e.target.value })}
              placeholder="Headquarters Location"
              className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={company.website}
              onChange={(e) => setCompany({ ...company, website: e.target.value })}
              placeholder="Website URL"
              className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={company.description}
              onChange={(e) => setCompany({ ...company, description: e.target.value })}
              placeholder="Company description..."
              className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={companySaving}
              className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              {companySaving ? "Saving..." : "Save Company Profile"}
            </button>
            {companyMsg && <p className="text-xs font-medium text-[#188038]">{companyMsg}</p>}
          </form>

          <form onSubmit={handlePublishAnnouncement} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#191919]">
              <Megaphone className="h-4 w-4 text-[#0A66C2]" />
              Publish Company Announcement
            </h2>
            <p className="text-xs text-[#666666]">
              Announcements appear in the shared Credentia social feed for students and professionals.
            </p>
            <textarea
              rows={4}
              required
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Announce new roles, hackathons, or hiring drives..."
              className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={announcementSaving}
              className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              {announcementSaving ? "Publishing..." : "Publish Announcement"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
