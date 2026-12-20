import { useState } from "react";
import { ArrowDown, ArrowUp, Download, Eye, FileText, Save, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_RANKING_USER_ID, rankingApi } from "../api/services";
import ResumePreview from "../components/ResumePreview";
import Modal from "../components/Modal";

const TEMPLATES = [
  "Modern Professional",
  "Simple ATS-Friendly",
  "Fresh Graduate",
];

const TARGET_ROLES = [
  "Python Developer",
  "Frontend Developer",
  "Backend Developer",
  "Data Analyst",
  "Software Engineer",
  "UI/UX Designer",
];

const DEFAULT_SECTIONS = [
  { id: "about", label: "About / Summary", enabled: true },
  { id: "skills", label: "Skills (Verified vs. Self-Declared)", enabled: true },
  { id: "projects", label: "Projects", enabled: true },
  { id: "experience", label: "Internships & Experience", enabled: true },
  { id: "education", label: "Education", enabled: true },
  { id: "certificates", label: "Certificates", enabled: true },
  { id: "achievements", label: "Achievements", enabled: true },
];

export default function ResumeBuilderPage() {
  const {
    currentUser,
    activeRankingUserId,
    studentProfile,
    projects,
    certificates,
    platforms,
    savedResumes,
    saveResumeSnapshot,
  } = useAuth();

  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [targetRole, setTargetRole] = useState(TARGET_ROLES[0]);
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [previewModal, setPreviewModal] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [aiAudit, setAiAudit] = useState(null);
  const [aiAuditError, setAiAuditError] = useState("");

  async function handleVerifyWithEngine() {
    setAiAuditError("");
    const targetUserId = activeRankingUserId || currentUser?.user_id || DEFAULT_RANKING_USER_ID;
    try {
      const res = await rankingApi.assembleResume({
        user_id: targetUserId,
        job_id: "job-backend-01",
      });
      setAiAudit(res.data);
    } catch (err) {
      setAiAuditError(err.message || "AI Resume audit unavailable.");
    }
  }

  // Editable resume content initialized from Credentia profile
  const [name, setName] = useState(studentProfile.name);
  const [headline, setHeadline] = useState(studentProfile.headline);
  const [email, setEmail] = useState(studentProfile.email);
  const [location, setLocation] = useState(studentProfile.location);
  const [about, setAbout] = useState(studentProfile.about);

  const githubPlatform = platforms.find((p) => p.id === "github" && p.connected);

  const resumeData = {
    ...studentProfile,
    name,
    headline,
    email,
    location,
    about,
    projects,
    certificates,
  };

  function toggleSection(id) {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  }

  function moveSection(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function handleSaveResume() {
    saveResumeSnapshot({
      id: `res-${Date.now()}`,
      template,
      targetRole,
      name,
    });
    setSavedNotice(`Saved "${targetRole}" resume (${template}) locally.`);
    setTimeout(() => setSavedNotice(""), 3000);
  }

  function handleDownloadPdf() {
    window.print();
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-4 print:hidden">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-[#191919]">
            <FileText className="h-5 w-5 text-[#0A66C2]" />
            One-Click Resume Builder
          </h1>
          <p className="text-xs text-[#666666]">
            Generated from your Credentia profile. Verified skills and unverified self-claims remain clearly separated.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewModal(true)}
            className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Resume
          </button>
          <button
            type="button"
            onClick={handleVerifyWithEngine}
            className="inline-flex items-center gap-1.5 rounded border border-[#188038] bg-[#E6F4EA] px-3 py-1.5 text-xs font-semibold text-[#188038] hover:bg-[#D7EEDB]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Verify with AI Engine
          </button>
          <button
            type="button"
            onClick={handleSaveResume}
            className="inline-flex items-center gap-1.5 rounded border border-[#0A66C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Resume
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {(savedNotice || aiAudit || aiAuditError) && (
        <div className="space-y-2 print:hidden">
          {savedNotice && (
            <div className="rounded border border-[#188038]/30 bg-[#E6F4EA] px-4 py-2 text-xs font-medium text-[#188038]">
              {savedNotice}
            </div>
          )}
          {aiAuditError && (
            <div className="rounded border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
              {aiAuditError}
            </div>
          )}
          {aiAudit && (
            <div className="rounded border border-[#BCE2C6] bg-[#E6F4EA] px-4 py-2.5 text-xs text-[#1E3A25]">
              <strong className="text-[#188038]">
                Verified-Only AI Resume Audit (Engine A2):
              </strong>{" "}
              Alias <code>{aiAudit.alias}</code> · Verified skills:{" "}
              <strong>{(aiAudit.verified_skills || []).length}</strong> · Unverified claims omitted:{" "}
              <strong>{aiAudit.omitted_unverified_count}</strong>. {aiAudit.note}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* LEFT PANEL: Configuration, Profile Editor, Section Order */}
        <aside className="space-y-4 print:hidden">
          {/* Template & Target Role */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#191919]">
                Resume Template
              </label>
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs text-[#191919]"
              >
                {TEMPLATES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#191919]">
                Target Job Role (Prioritizes Relevant Skills & Projects)
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs text-[#191919]"
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Inline Content Editor */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 space-y-2.5 text-xs">
            <h2 className="text-sm font-semibold text-[#191919]">Edit Header & Summary</h2>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full rounded border border-[#D9DDE3] px-2.5 py-1.5"
            />
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Professional Headline"
              className="w-full rounded border border-[#D9DDE3] px-2.5 py-1.5"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded border border-[#D9DDE3] px-2.5 py-1.5"
              />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="w-full rounded border border-[#D9DDE3] px-2.5 py-1.5"
              />
            </div>
            <textarea
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              className="w-full rounded border border-[#D9DDE3] px-2.5 py-1.5"
            />
          </div>

          {/* Sections Selection & Reorder */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <h2 className="text-sm font-semibold text-[#191919]">
              Sections (Include / Reorder)
            </h2>
            <div className="mt-2.5 space-y-1.5">
              {sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] px-2.5 py-1.5 text-xs"
                >
                  <label className="flex items-center gap-2 text-[#191919]">
                    <input
                      type="checkbox"
                      checked={sec.enabled}
                      onChange={() => toggleSection(sec.id)}
                    />
                    <span>{sec.label}</span>
                  </label>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="rounded p-1 text-[#666666] hover:bg-white disabled:opacity-30"
                      aria-label={`Move ${sec.label} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="rounded p-1 text-[#666666] hover:bg-white disabled:opacity-30"
                      aria-label={`Move ${sec.label} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {savedResumes.length > 0 && (
              <div className="mt-4 border-t border-[#F3F2EF] pt-3 text-xs">
                <div className="font-semibold text-[#191919]">Saved Snapshots ({savedResumes.length})</div>
                <ul className="mt-1 space-y-1 text-[#666666]">
                  {savedResumes.slice(0, 3).map((sr) => (
                    <li key={sr.id}>
                      • {sr.targetRole} ({sr.template}) — {sr.savedAt}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT PANEL: Live A4 Preview */}
        <div className="overflow-x-auto">
          <ResumePreview
            template={template}
            targetRole={targetRole}
            resumeData={resumeData}
            sections={sections}
            githubHandle={githubPlatform?.username}
          />
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      <Modal
        open={previewModal}
        onClose={() => setPreviewModal(false)}
        title={`Resume Preview — ${targetRole} (${template})`}
        maxWidth="max-w-4xl"
      >
        <ResumePreview
          template={template}
          targetRole={targetRole}
          resumeData={resumeData}
          sections={sections}
          githubHandle={githubPlatform?.username}
        />
      </Modal>
    </div>
  );
}
