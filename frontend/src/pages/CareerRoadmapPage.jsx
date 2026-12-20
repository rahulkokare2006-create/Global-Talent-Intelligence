import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, Compass, FolderGit2, ShieldCheck } from "lucide-react";
import { DEFAULT_RANKING_USER_ID, rankingService } from "../api/services";
import { TARGET_ROLES } from "../data/roadmap";

const REJECTION_CODES = [
  "SQL_BELOW_LEVEL",
  "PYTHON_BELOW_LEVEL",
  "ALGORITHMS_GAP",
  "MISSING_DATA_STRUCTURES",
  "SYSTEM_DESIGN_GAP",
];

export default function CareerRoadmapPage() {
  const [selectedRoleId, setSelectedRoleId] = useState(TARGET_ROLES[0].id);
  const [completedTaskIds, setCompletedTaskIds] = useState(["wk-1", "wk-2", "fs-1"]);
  const [rejectionCodes, setRejectionCodes] = useState(["SQL_BELOW_LEVEL", "ALGORITHMS_GAP"]);
  const [roadmapLang, setRoadmapLang] = useState("en");
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [aiRoadmap, setAiRoadmap] = useState(null);
  const [aiError, setAiError] = useState("");

  function toggleRejectionCode(code) {
    setRejectionCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleGenerateAiRoadmap() {
    setAiError("");
    try {
      const res = await rankingService.generateRoadmap({
        user_id: DEFAULT_RANKING_USER_ID,
        job_id: "job-backend-01",
        rejection_reason_codes: rejectionCodes,
        language: roadmapLang,
        data_use: "low",
        weekly_hours: Number(weeklyHours) || 6,
      });
      setAiRoadmap(res.data);
    } catch (err) {
      setAiError(`AI Engine offline (${err.message}).`);
    }
  }

  const role = TARGET_ROLES.find((r) => r.id === selectedRoleId) || TARGET_ROLES[0];

  const completedInRole = role.weeklyPlan.filter((item) =>
    completedTaskIds.includes(item.id)
  ).length;
  const progressPct = Math.round((completedInRole / role.weeklyPlan.length) * 100);

  function toggleWeekTask(id) {
    setCompletedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* Header + Target Role Selector */}
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191919]">
              <Compass className="h-5 w-5 text-[#0A66C2]" />
              Career Development Roadmap
            </h1>
            <p className="mt-1 text-xs text-[#666666]">
              Compare your verified skills against target job requirements and track weekly preparation milestones (sample roadmap data).
            </p>
          </div>

          <div className="min-w-[260px]">
            <label className="block text-[11px] font-medium text-[#666666]">
              Target Job Role
            </label>
            <select
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs font-medium text-[#191919]"
            >
              {TARGET_ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Progress Tracking */}
        <div className="mt-5 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#191919]">
              Roadmap Progress ({completedInRole} of {role.weeklyPlan.length} weekly milestones completed)
            </span>
            <span className="font-semibold text-[#0A66C2]">{progressPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-sm bg-[#E4E6EB]">
            <div
              className="h-2 rounded-sm bg-[#0A66C2]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Current Skills */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="text-base font-semibold text-[#191919]">Current Verified Skills</h2>
          <div className="mt-3 space-y-2.5">
            {role.currentSkills.map((sk) => (
              <div
                key={sk.name}
                className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3.5 py-2.5 text-xs"
              >
                <span className="font-medium text-[#191919]">{sk.name}</span>
                <span
                  className={`font-semibold ${
                    sk.level >= sk.required ? "text-[#188038]" : "text-[#B7791F]"
                  }`}
                >
                  Level {sk.level} / Target Level {sk.required}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Missing Skills */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#191919]">Missing Skills & Gaps</h2>
            <Link
              to="/assessments"
              className="text-xs font-semibold text-[#0A66C2] hover:underline"
            >
              Take Assessment →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {role.missingSkills.map((gap) => (
              <div
                key={gap.name}
                className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#191919]">{gap.name}</span>
                  <span className="rounded bg-[#FEF7E0] px-2 py-0.5 font-medium text-[#B7791F]">
                    {gap.gap}
                  </span>
                </div>
                <p className="mt-1 text-[#666666]">{gap.reason}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Weekly Learning Plan */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <h2 className="text-base font-semibold text-[#191919]">Weekly Learning Plan</h2>
        <p className="mt-0.5 text-xs text-[#666666]">
          Check off weekly milestones as you complete hands-on labs and skill assessments.
        </p>

        <div className="mt-3 space-y-2.5">
          {role.weeklyPlan.map((step) => {
            const done = completedTaskIds.includes(step.id);
            return (
              <label
                key={step.id}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded border p-3.5 text-xs ${
                  done
                    ? "border-[#188038]/30 bg-[#E6F4EA]/40"
                    : "border-[#D9DDE3] bg-white hover:bg-[#F8F9FA]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleWeekTask(step.id)}
                    className="h-4 w-4 rounded border-[#D9DDE3] text-[#0A66C2]"
                  />
                  <div>
                    <span className="font-semibold text-[#0A66C2]">{step.week}: </span>
                    <span className={done ? "text-[#666666] line-through" : "font-medium text-[#191919]"}>
                      {step.focus}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-[#666666]">{step.hours}</span>
              </label>
            );
          })}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recommended Learning Resources */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
            <BookOpen className="h-4 w-4 text-[#0A66C2]" />
            Recommended Learning Resources
          </h2>
          <div className="mt-3 space-y-2.5">
            {role.resources.map((res) => (
              <div
                key={res.title}
                className="flex items-center justify-between gap-3 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#191919]">{res.title}</div>
                  <div className="text-[#666666]">{res.type}</div>
                </div>
                <span className="shrink-0 font-medium text-[#0A66C2]">{res.duration}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Project Suggestions */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
            <FolderGit2 className="h-4 w-4 text-[#0A66C2]" />
            Suggested Portfolio Projects
          </h2>
          <div className="mt-3 space-y-3">
            {role.projectSuggestions.map((proj) => (
              <div
                key={proj.title}
                className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs"
              >
                <div className="font-semibold text-[#191919]">{proj.title}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {proj.skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-[#188038]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{proj.outcome}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* LIVE AI REJECTION-TO-ROADMAP GENERATOR (PRD A3, A4, G2-G4) */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
              <ShieldCheck className="h-4 w-4 text-[#0A66C2]" />
              Live AI Gap-to-Roadmap Generator (Engines A3/A4/G2–G4)
            </h2>
            <p className="text-xs text-[#666666]">
              Turns rejection reason codes into a prerequisite-ordered free-resource plan. Studying awards 0 points before verification.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerateAiRoadmap}
            className="rounded-full bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            Generate AI Roadmap
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {REJECTION_CODES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => toggleRejectionCode(code)}
              className={`rounded border px-2 py-1 text-[11px] font-medium ${
                rejectionCodes.includes(code)
                  ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                  : "border-[#D9DDE3] bg-white text-[#555555]"
              }`}
            >
              {code}
            </button>
          ))}
          <select
            value={roadmapLang}
            onChange={(e) => setRoadmapLang(e.target.value)}
            className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-[#191919]"
          >
            <option value="en">English (en)</option>
            <option value="hi">Hindi (hi)</option>
            <option value="kn">Kannada (kn)</option>
          </select>
          <input
            type="number"
            min={1}
            max={40}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(e.target.value)}
            className="w-20 rounded border border-[#D9DDE3] bg-white px-2 py-1 text-[#191919]"
            aria-label="Weekly hours"
          />
        </div>

        {aiError && (
          <div className="rounded border border-[#FDE293] bg-[#FEF7E0] px-3 py-2 text-xs text-[#B06000]">
            {aiError}
          </div>
        )}

        {aiRoadmap && (
          <div className="space-y-2 text-xs">
            <div className="text-[#555555]">
              Prerequisite Order:{" "}
              <span className="font-mono font-semibold text-[#0A66C2]">
                {aiRoadmap.prerequisite_order.join(" → ")}
              </span>{" "}
              ({aiRoadmap.total_weeks} weeks total)
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(aiRoadmap.weekly_plan || []).map((w, idx) => (
                <div key={idx} className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                  <div className="flex justify-between font-semibold text-[#191919]">
                    <span>Wk {w.week_start}–{w.week_end}: {w.skill_name}</span>
                    <span className="text-[#666666]">{w.estimated_hours}h</span>
                  </div>
                  <div className="mt-1 text-[#333333]">{w.resource_title} ({w.resource_language})</div>
                  <div className="mt-1 text-[11px] font-medium text-[#B06000]">
                    0 pts before verification
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
