import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Code2,
  Compass,
  FileCheck2,
  GitBranch,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { rankingApi } from "./rankingApi";

const TABS = [
  { id: "leaderboard", label: "Leaderboards", Icon: Award },
  { id: "points", label: "Why These Points", Icon: ShieldCheck },
  { id: "matching", label: "Blind Matching & Resume", Icon: Briefcase },
  { id: "roadmap", label: "Roadmap & Code Check", Icon: Compass },
  { id: "fairness", label: "Fairness Probes", Icon: CheckCircle2 },
];

const REJECTION_OPTIONS = [
  "SQL_BELOW_LEVEL",
  "PYTHON_BELOW_LEVEL",
  "JS_BELOW_LEVEL",
  "ALGORITHMS_GAP",
  "EDGE_CASES_GAP",
  "MISSING_DATA_STRUCTURES",
  "SYSTEM_DESIGN_GAP",
];

const DEFAULT_USERS = [
  { user_id: "11111111-1111-4111-8111-111111111111", label: "orbit-1111 (Student 1)" },
  { user_id: "22222222-2222-4222-8222-222222222222", label: "prism-2222 (Student 2)" },
  { user_id: "33333333-3333-4333-8333-333333333333", label: "beacon-3333 (Professional)" },
];

const DEFAULT_PROJECT_CODE = `def sum_scores(nums):
    total = 0
    for n in nums:
        total += n
    return total
`;

const DEFAULT_GIT_LOG = `commit a1b2c3d4
Author: Demo <demo@local>
Date: 2026-12-10

ranking/points.py | 42 ++++++
commit e5f6g7h8
Author: Demo <demo@local>
Date: 2026-12-14

ranking/router.py | 28 ++++`;

function StatusBadge({ status }) {
  const styles = {
    Verified: "bg-[#E6F4EA] text-[#188038] border-[#BCE2C6]",
    Provisional: "bg-[#FEF7E0] text-[#B06000] border-[#FDE293]",
    "Needs live verification": "bg-[#FCE8E6] text-[#C5221F] border-[#F6C8C4]",
    Invalid: "bg-[#FDECEA] text-[#A50E0E] border-[#F5C2C0]",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        styles[status] || "bg-[#F3F2EF] text-[#555555] border-[#D9DDE3]"
      }`}
    >
      {status}
    </span>
  );
}

/**
 * Developer 2 Workspace: Credentia Live Ranking & AI Engines.
 * Mounted at `/leaderboard` inside the Credentia light-theme shell.
 * Enforces PRD v2 P1-P8, V1-V5, G1-G4, A2-A4, and Sections 7 & 10.
 */
export default function RankingPage({ activeUser }) {
  const [subTab, setSubTab] = useState("leaderboard");
  const [error, setError] = useState("");
  const [onlineStatus, setOnlineStatus] = useState(null);

  // Leaderboard state (P6-P8)
  const [board, setBoard] = useState("student");
  const [goalRole, setGoalRole] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [leaderboardData, setLeaderboardData] = useState(null);

  // Points breakdown state (P1-P5, P7)
  const [selectedUserId, setSelectedUserId] = useState(
    activeUser?.user_id || DEFAULT_USERS[0].user_id
  );
  const [pointsDetail, setPointsDetail] = useState(null);
  const [eventForm, setEventForm] = useState({
    event_type: "referral",
    skill_name: "python",
    title: "Peer referral test",
    status: "Verified",
    confidence: "good",
  });
  const [eventNotice, setEventNotice] = useState("");

  // Matching & Resume state (G1, I2, I3, A2)
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("job-backend-01");
  const [matchData, setMatchData] = useState(null);
  const [resumeData, setResumeData] = useState(null);

  // Roadmap & Project Check state (A3, A4, G2-G4, V4, V5)
  const [selectedCodes, setSelectedCodes] = useState(["SQL_BELOW_LEVEL", "ALGORITHMS_GAP"]);
  const [roadmapLang, setRoadmapLang] = useState("en");
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [roadmapData, setRoadmapData] = useState(null);
  const [projectCode, setProjectCode] = useState(DEFAULT_PROJECT_CODE);
  const [projectResult, setProjectResult] = useState(null);
  const [gitLogText, setGitLogText] = useState(DEFAULT_GIT_LOG);
  const [gitLogResult, setGitLogResult] = useState(null);

  // Fairness probes state (Sec 7 & 10)
  const [probeReport, setProbeReport] = useState(null);
  const [probeLoading, setProbeLoading] = useState(false);

  const effectiveUserId = selectedUserId || DEFAULT_USERS[0].user_id;

  useEffect(() => {
    rankingApi
      .getStatus()
      .then((res) => setOnlineStatus(res.data))
      .catch((err) =>
        setError(`Backend offline (${err.message}). Start uvicorn backend.main:app --port 8000.`)
      );

    rankingApi
      .getJobs()
      .then((res) => {
        const list = res.data || [];
        setJobs(list);
        if (list.length > 0) setSelectedJobId(list[0].job_id);
      })
      .catch(() => {});
  }, []);

  const loadLeaderboard = useCallback(async () => {
    try {
      setError("");
      const res = await rankingApi.getLeaderboard({
        board,
        goalRole,
        skill: skillFilter,
        language: langFilter,
      });
      setLeaderboardData(res.data);
    } catch (err) {
      setError(err.message);
    }
  }, [board, goalRole, skillFilter, langFilter]);

  useEffect(() => {
    if (subTab === "leaderboard") {
      loadLeaderboard();
    }
  }, [subTab, loadLeaderboard]);

  const loadPoints = useCallback(async (uid) => {
    if (!uid) return;
    try {
      setError("");
      const res = await rankingApi.getUserPoints(uid);
      setPointsDetail(res.data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (subTab === "points") {
      loadPoints(effectiveUserId);
    }
  }, [subTab, effectiveUserId, loadPoints]);

  const handleRecordEvent = async (e) => {
    e.preventDefault();
    setEventNotice("");
    setError("");
    try {
      const targetUser = effectiveUserId.startsWith("cohort-")
        ? DEFAULT_USERS[0].user_id
        : effectiveUserId;
      const res = await rankingApi.recordEvent({
        user_id: targetUser,
        ...eventForm,
        source_ref: `demo-${Date.now()}`,
      });
      setPointsDetail(res.data.points_summary);
      setEventNotice(`Recorded '${eventForm.event_type}' — points recalculated with PRD caps.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRunMatch = async () => {
    setError("");
    try {
      const res = await rankingApi.matchCandidates({
        job_id: selectedJobId,
        include_cohort_peers: true,
      });
      setMatchData(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBuildResume = async () => {
    setError("");
    try {
      const res = await rankingApi.assembleResume({
        user_id: effectiveUserId,
        job_id: selectedJobId,
      });
      setResumeData(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleRejectionCode = (code) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleGenerateRoadmap = async () => {
    setError("");
    try {
      const res = await rankingApi.generateRoadmap({
        user_id: effectiveUserId,
        job_id: selectedJobId,
        rejection_reason_codes: selectedCodes,
        language: roadmapLang,
        data_use: "low",
        weekly_hours: Number(weeklyHours) || 6,
      });
      setRoadmapData(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInspectProject = async () => {
    setError("");
    try {
      const res = await rankingApi.inspectProject({ source_code: projectCode, skill: "python" });
      setProjectResult(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAnalyzeGitLog = async () => {
    setError("");
    try {
      const res = await rankingApi.analyzeGitLog(gitLogText);
      setGitLogResult(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRunProbes = async () => {
    setProbeLoading(true);
    setError("");
    try {
      const res = await rankingApi.runFairnessProbe();
      setProbeReport(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setProbeLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      {/* Header card */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3FF] px-2.5 py-0.5 text-xs font-semibold text-[#0A66C2]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Evidence Ranking
              </span>
              <span className="rounded-full border border-[#D9DDE3] bg-[#F3F2EF] px-2.5 py-0.5 text-xs text-[#666666]">
                Blind · Alias-only · Within the cohort
              </span>
            </div>
            <h1 className="mt-2 text-xl font-bold text-[#191919]">
              Credentia Leaderboards & Talent Intelligence
            </h1>
            <p className="mt-1 text-xs text-[#666666]">
              Ranks are calculated strictly from verified skills and evidence (PRD v2 P1–P8).
              Name, college, marks, gender, country, and language never score.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] px-3.5 py-2 text-xs">
            <div className="text-[#666666]">Ranking Engine API</div>
            <div className={`mt-0.5 font-semibold ${onlineStatus ? "text-[#188038]" : "text-[#B06000]"}`}>
              {onlineStatus
                ? `Online · ${onlineStatus.engines?.length || 9} AI engines`
                : "Connecting..."}
            </div>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#D9DDE3] pt-4">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                subTab === id
                  ? "bg-[#0A66C2] text-white"
                  : "border border-[#D9DDE3] bg-white text-[#444444] hover:bg-[#F3F2EF]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-[#F5C2C0] bg-[#FDECEA] px-4 py-3 text-xs font-medium text-[#A50E0E]">
          {error}
        </div>
      )}

      {/* TAB 1: LEADERBOARDS (P6-P8) */}
      {subTab === "leaderboard" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex gap-2">
              {["student", "professional"].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBoard(b)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                    board === b
                      ? "bg-[#188038] text-white"
                      : "border border-[#D9DDE3] bg-white text-[#444444] hover:bg-[#F3F2EF]"
                  }`}
                >
                  {b} Leaderboard
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <select
                value={goalRole}
                onChange={(e) => setGoalRole(e.target.value)}
                className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-[#191919]"
              >
                <option value="">Role: Overall</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="Full-Stack Engineer">Full-Stack Engineer</option>
                <option value="Data Engineer">Data Engineer</option>
              </select>

              <select
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-[#191919]"
              >
                <option value="">Skill: Overall</option>
                <option value="python">Python</option>
                <option value="sql">SQL</option>
                <option value="javascript">JavaScript</option>
                <option value="git">Git</option>
                <option value="algorithms">Algorithms</option>
                <option value="data_structures">Data Structures</option>
              </select>

              <select
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value)}
                className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-[#191919]"
              >
                <option value="">Language: All (filter only)</option>
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="kn">Kannada (kn)</option>
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
            <div className="border-b border-[#D9DDE3] bg-[#F8F9FA] px-4 py-2 text-[11px] text-[#666666]">
              Blind view: aliases only, no college/marks/location. Ties break on confidence. Click a row to inspect &ldquo;Why these points&rdquo;.
            </div>

            {(leaderboardData?.items || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-[#666666]">
                No cohort members match the selected filters.
              </div>
            ) : (
              <div className="divide-y divide-[#D9DDE3]">
                {(leaderboardData?.items || []).map((row) => (
                  <button
                    key={row.user_id}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(row.user_id);
                      setSubTab("points");
                    }}
                    className="flex w-full flex-wrap items-center justify-between gap-4 p-4 text-left transition hover:bg-[#F8F9FA]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#F3F2EF] text-sm font-bold text-[#191919]">
                        #{row.rank}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#191919]">
                            {row.alias}
                          </span>
                          <span className="text-xs font-medium text-[#0A66C2]">
                            {row.rank_label}
                          </span>
                          {row.is_seeded_cohort && (
                            <span className="rounded bg-[#F3F2EF] px-1.5 py-0.5 text-[10px] text-[#666666]">
                              demo cohort
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#666666]">
                          {row.goal_role} · Confidence {row.average_confidence.toFixed(2)}
                          {row.tie_break_note ? ` · ${row.tie_break_note}` : ""}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(row.top_skills || []).map((s) => (
                            <span
                              key={s.skill_name}
                              className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                            >
                              {s.skill_name} L{s.level} ({s.points.toFixed(0)} pts)
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1 text-base font-bold text-[#191919]">
                        <Award className="h-4 w-4 text-[#0A66C2]" />
                        {row.ranked_points.toFixed(0)}
                      </div>
                      <div className="text-[11px] text-[#666666]">Verified pts</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: WHY THESE POINTS (P1-P5, P7) */}
      {subTab === "points" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="space-y-4 rounded-lg border border-[#D9DDE3] bg-white p-5 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9DDE3] pb-4">
              <div>
                <label className="text-[11px] font-medium text-[#666666]">Inspect Alias</label>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-lg font-bold text-[#191919]">
                    {pointsDetail?.alias || "Loading..."}
                  </h2>
                  <select
                    value={effectiveUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="rounded border border-[#D9DDE3] bg-white px-2 py-1 text-xs text-[#191919]"
                  >
                    {DEFAULT_USERS.map((u) => (
                      <option key={u.user_id} value={u.user_id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-0.5 text-xs text-[#0A66C2]">{pointsDetail?.rank_label}</p>
              </div>

              <div className="text-right">
                <div className="text-[11px] text-[#666666]">Total Verified Points</div>
                <div className="text-3xl font-bold text-[#188038]">
                  {(pointsDetail?.total_points ?? 0).toFixed(0)}
                </div>
                <div className="text-xs text-[#666666]">
                  Avg confidence: {(pointsDetail?.average_confidence ?? 0).toFixed(2)}
                </div>
              </div>
            </div>

            {pointsDetail && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Skills (cap 700/ea)", pointsDetail.skill_points],
                    ["Evidence (P2)", pointsDetail.evidence_points],
                    ["Growth (P3)", pointsDetail.growth_points],
                    ["Professional (P5)", pointsDetail.professional_points],
                  ].map(([label, val]) => (
                    <div key={label} className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                      <div className="text-[11px] text-[#666666]">{label}</div>
                      <div className="mt-0.5 text-lg font-bold text-[#191919]">{val.toFixed(0)}</div>
                    </div>
                  ))}
                </div>

                <p className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs text-[#333333]">
                  <strong>Why these points:</strong> {pointsDetail.why}
                </p>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#666666]">
                    Audit Ledger (includes 0-pt excluded items)
                  </h3>
                  <div className="space-y-2">
                    {(pointsDetail.breakdown || []).map((line, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[#D9DDE3] bg-white p-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold capitalize text-[#191919]">
                              {line.event_type.replace("_", " ")}
                            </span>
                            {line.skill_name && (
                              <span className="rounded bg-[#E8F3FF] px-1.5 py-0.5 text-[#0A66C2]">
                                {line.skill_name}
                              </span>
                            )}
                            <StatusBadge status={line.status} />
                          </div>
                          <div className="text-[#666666]">{line.reason}</div>
                        </div>
                        <span
                          className={`font-mono text-sm font-bold ${
                            line.points > 0 ? "text-[#188038]" : "text-[#888888]"
                          }`}
                        >
                          {line.points > 0 ? `+${line.points.toFixed(0)}` : "0"} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h3 className="text-sm font-bold text-[#191919]">Test Anti-Gaming Rules</h3>
            <p className="mt-1 text-xs text-[#666666]">
              Calls <code className="rounded bg-[#F3F2EF] px-1">POST /api/v1/ranking/events</code>.
              Test a referral (0 pts), project (+150×conf), or 2nd growth bonus same day (0 pts).
            </p>
            <form onSubmit={handleRecordEvent} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[#444444]">Event Type</label>
                <select
                  value={eventForm.event_type}
                  onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value })}
                  className="w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-[#191919]"
                >
                  <option value="referral">referral (always 0 pts · P4)</option>
                  <option value="upload">upload (always 0 pts · P4)</option>
                  <option value="post">post (always 0 pts · P4)</option>
                  <option value="project">project (+150 × conf · P2)</option>
                  <option value="certificate">certificate (+50 · P2)</option>
                  <option value="course_check">course_check (+50 · P2)</option>
                  <option value="growth_bonus">growth_bonus (+50, max 1/day · P3)</option>
                  <option value="experience_note">experience_note (+200 · P5)</option>
                  <option value="referral_hired">referral_hired (+300 · P5)</option>
                  <option value="mentoring_session">mentoring_session (+50, max 3/mo · P5)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-medium text-[#444444]">Status</label>
                  <select
                    value={eventForm.status}
                    onChange={(e) => setEventForm({ ...eventForm, status: e.target.value })}
                    className="w-full rounded border border-[#D9DDE3] bg-white px-2 py-2 text-[#191919]"
                  >
                    <option value="Verified">Verified</option>
                    <option value="Provisional">Provisional</option>
                    <option value="Needs live verification">Needs live verification</option>
                    <option value="Invalid">Invalid</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#444444]">Confidence</label>
                  <select
                    value={eventForm.confidence}
                    onChange={(e) => setEventForm({ ...eventForm, confidence: e.target.value })}
                    className="w-full rounded border border-[#D9DDE3] bg-white px-2 py-2 text-[#191919]"
                  >
                    <option value="good">good (1.0)</option>
                    <option value="provisional">provisional (0.6)</option>
                    <option value="low">low (0.3)</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                Record Event & Recalculate
              </button>
              {eventNotice && (
                <div className="rounded border border-[#BCE2C6] bg-[#E6F4EA] p-2.5 text-[#188038]">
                  {eventNotice}
                </div>
              )}
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: BLIND MATCHING & VERIFIED RESUME */}
      {subTab === "matching" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="space-y-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="text-sm font-bold text-[#191919]">Blind Candidate Matching (G1, I2, I3)</h2>
            <div className="flex flex-wrap gap-2">
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="flex-1 rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs text-[#191919]"
              >
                {jobs.map((j) => (
                  <option key={j.job_id} value={j.job_id}>
                    {j.title} — {j.company_alias}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleRunMatch}
                className="rounded-full bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                Match Blind
              </button>
            </div>
            <div className="space-y-3">
              {(matchData?.candidates || []).map((c) => (
                <div key={c.user_id} className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-sm font-bold text-[#191919]">{c.alias}</span>
                      <span className="ml-2 text-[#0A66C2]">{c.rank_label}</span>
                    </div>
                    <span className="text-base font-bold text-[#188038]">
                      {c.match_percentage.toFixed(1)}%
                    </span>
                  </div>
                  <p className="mt-1 text-[#555555]">{c.why}</p>
                  {c.claimed_but_not_demonstrated?.length > 0 && (
                    <div className="mt-1.5 font-medium text-[#B06000]">
                      Claimed but not demonstrated: {c.claimed_but_not_demonstrated.join(", ")}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#191919]">
                <FileCheck2 className="h-4 w-4 text-[#188038]" />
                Verified-Only Resume (A2)
              </h2>
              <button
                type="button"
                onClick={handleBuildResume}
                className="rounded-full bg-[#188038] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#13652C]"
              >
                Assemble Resume
              </button>
            </div>
            <p className="text-xs text-[#666666]">
              Assembled strictly from verified skills, projects, and certificates. Unverified claims
              and protected fields are omitted.
            </p>
            {resumeData && (
              <div className="space-y-2 rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-4 text-xs">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-mono font-bold text-[#191919]">Alias: {resumeData.alias}</span>
                  <span className="font-medium text-[#B06000]">
                    Omitted unverified: {resumeData.omitted_unverified_count}
                  </span>
                </div>
                <p className="text-[#555555]">{resumeData.note}</p>
                <pre className="max-h-72 overflow-auto rounded border border-[#D9DDE3] bg-white p-3 text-[11px] text-[#191919]">
                  {JSON.stringify(resumeData.sections, null, 2)}
                </pre>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: ROADMAP & PROJECT CHECK */}
      {subTab === "roadmap" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="space-y-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="text-sm font-bold text-[#191919]">
              Rejection Feedback → Roadmap (A3, A4, G2–G4)
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {REJECTION_OPTIONS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => toggleRejectionCode(code)}
                  className={`rounded border px-2 py-1 text-[11px] font-medium ${
                    selectedCodes.includes(code)
                      ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                      : "border-[#D9DDE3] bg-white text-[#555555]"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <select
                value={roadmapLang}
                onChange={(e) => setRoadmapLang(e.target.value)}
                className="rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-[#191919]"
              >
                <option value="en">Language: English</option>
                <option value="hi">Language: Hindi</option>
                <option value="kn">Language: Kannada</option>
              </select>
              <input
                type="number"
                min={1}
                max={40}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(e.target.value)}
                className="w-24 rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-[#191919]"
                aria-label="Weekly study hours"
              />
              <button
                type="button"
                onClick={handleGenerateRoadmap}
                className="rounded-full bg-[#0A66C2] px-4 py-2 font-semibold text-white hover:bg-[#004182]"
              >
                Generate Plan
              </button>
            </div>
            {roadmapData && (
              <div className="space-y-2 text-xs">
                <div className="text-[#555555]">
                  Order:{" "}
                  <span className="font-mono font-semibold text-[#0A66C2]">
                    {roadmapData.prerequisite_order.join(" → ")}
                  </span>
                </div>
                {(roadmapData.weekly_plan || []).map((w, i) => (
                  <div key={i} className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                    <div className="flex justify-between font-semibold text-[#191919]">
                      <span>
                        Wk {w.week_start}–{w.week_end}: {w.skill_name}
                      </span>
                      <span className="text-[#666666]">
                        {w.estimated_hours}h · {w.data_use} data
                      </span>
                    </div>
                    <div className="mt-1 text-[#333333]">
                      {w.resource_title} ({w.resource_language})
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-[#B06000]">
                      0 pts before verification · {w.verification_prompt}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="space-y-3 rounded-lg border border-[#D9DDE3] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#191919]">
                  <Code2 className="h-4 w-4 text-[#0A66C2]" />
                  AST Project Check (V4)
                </h2>
                <button
                  type="button"
                  onClick={handleInspectProject}
                  className="rounded-full bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Inspect Code
                </button>
              </div>
              <textarea
                rows={5}
                value={projectCode}
                onChange={(e) => setProjectCode(e.target.value)}
                className="w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 font-mono text-xs text-[#191919]"
              />
              {projectResult && (
                <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
                  <div className="font-semibold text-[#188038]">{projectResult.why}</div>
                  {(projectResult.probes || []).map((p) => (
                    <div key={p.function_name} className="mt-1.5 text-[#B06000]">
                      Probe: {p.question}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-[#D9DDE3] bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#191919]">
                  <GitBranch className="h-4 w-4 text-[#555555]" />
                  Git Log Analyzer (V5 · 0 pts)
                </h2>
                <button
                  type="button"
                  onClick={handleAnalyzeGitLog}
                  className="rounded-full border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
                >
                  Analyze Log
                </button>
              </div>
              <textarea
                rows={4}
                value={gitLogText}
                onChange={(e) => setGitLogText(e.target.value)}
                className="w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 font-mono text-xs text-[#191919]"
              />
              {gitLogResult && (
                <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs text-[#333333]">
                  {gitLogResult.why}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: FAIRNESS & ANTI-GAMING PROBES */}
      {subTab === "fairness" && (
        <section className="space-y-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#191919]">
                Fairness, Blindness & Rule Probes (PRD v2 Sections 7 & 10)
              </h2>
              <p className="text-xs text-[#666666]">
                Runs <code className="rounded bg-[#F3F2EF] px-1">GET /api/v1/ranking/fairness-probe</code>{" "}
                live against all 9 AI engines.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunProbes}
              disabled={probeLoading}
              className="rounded-full bg-[#188038] px-4 py-2 text-xs font-semibold text-white hover:bg-[#13652C] disabled:opacity-50"
            >
              {probeLoading ? "Running..." : "Run All Probes"}
            </button>
          </div>

          {probeReport && (
            <div className="space-y-2">
              <div className="text-sm font-bold text-[#188038]">
                {probeReport.passed_count} / {probeReport.total_checks} checks passed
              </div>
              <div className="grid gap-2">
                {probeReport.checks.map((chk, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 rounded-lg border px-4 py-2.5 text-xs ${
                      chk.passed
                        ? "border-[#BCE2C6] bg-[#E6F4EA]"
                        : "border-[#F5C2C0] bg-[#FDECEA]"
                    }`}
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C5221F]" />
                    )}
                    <div>
                      <div className="font-semibold text-[#191919]">{chk.name}</div>
                      <div className="mt-0.5 text-[#555555]">{chk.details}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
