import { useState } from "react";
import { Code2, Edit3, ExternalLink, FolderGit2, GitBranch, Plus, Trash2, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { rankingService } from "../api/services";
import UploadComponent from "../components/UploadComponent";

const SAMPLE_SNIPPET = `def sum_scores(nums):
    total = 0
    for n in nums:
        total += n
    return total`;

const SAMPLE_GIT_LOG = `commit a1b2c3d4
Author: Demo <demo@local>
Date: 2026-12-10

ranking/points.py | 42 ++++++`;

const EMPTY_PROJECT = {
  id: null,
  title: "",
  category: "Full-Stack Web App",
  description: "",
  technologies: "",
  individualContribution: "",
  isTeamProject: false,
  startDate: "",
  completionDate: "",
  githubUrl: "",
  demoUrl: "",
  docsUrl: "",
  screenshotInfo: null,
  supportingFileInfo: null,
};

export default function ProjectsPage() {
  const { projects, addOrUpdateProject, deleteProject } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [codeInput, setCodeInput] = useState(SAMPLE_SNIPPET);
  const [astResult, setAstResult] = useState(null);
  const [gitInput, setGitInput] = useState(SAMPLE_GIT_LOG);
  const [gitResult, setGitResult] = useState(null);
  const [checkError, setCheckError] = useState("");

  async function handleAstCheck() {
    setCheckError("");
    try {
      const res = await rankingService.inspectProject({ source_code: codeInput, skill: "python" });
      setAstResult(res.data);
    } catch (err) {
      setCheckError(`AI Engine offline (${err.message}).`);
    }
  }

  async function handleGitCheck() {
    setCheckError("");
    try {
      const res = await rankingService.analyzeGitLog(gitInput);
      setGitResult(res.data);
    } catch (err) {
      setCheckError(`AI Engine offline (${err.message}).`);
    }
  }

  function startNew() {
    setForm(EMPTY_PROJECT);
    setShowForm(true);
  }

  function startEdit(proj) {
    setForm({
      ...proj,
      technologies: Array.isArray(proj.technologies) ? proj.technologies.join(", ") : proj.technologies,
      isTeamProject: (proj.individualContribution || "").toLowerCase().includes("team"),
    });
    setShowForm(true);
  }

  function handleSave(e) {
    e.preventDefault();
    addOrUpdateProject({
      ...form,
      technologies: String(form.technologies)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setShowForm(false);
    setForm(EMPTY_PROJECT);
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191919]">
            <FolderGit2 className="h-5 w-5 text-[#0A66C2]" />
            My Projects
          </h1>
          <p className="mt-1 text-xs text-[#666666]">
            Document practical projects, your individual contribution, repositories, and supporting evidence.
          </p>
        </div>

        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
        >
          <Plus className="h-4 w-4" />
          Add Project
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="rounded-lg border border-[#D9DDE3] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#191919]">
            {form.id ? "Edit Project" : "Add New Project"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">Project Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#191919]">Project Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs"
              >
                <option>Full-Stack Web App</option>
                <option>Developer Tooling</option>
                <option>Backend & APIs</option>
                <option>Data Engineering / ML</option>
                <option>Systems Programming</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#191919]">Description</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#191919]">
                Technologies Used (comma-separated)
              </label>
              <input
                required
                value={form.technologies}
                onChange={(e) => setForm((f) => ({ ...f, technologies: e.target.value }))}
                placeholder="Python, FastAPI, SQLite"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Completion Date</label>
              <input
                type="date"
                value={form.completionDate}
                onChange={(e) => setForm((f) => ({ ...f, completionDate: e.target.value }))}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-[#191919]">
              <input
                type="checkbox"
                checked={form.isTeamProject}
                onChange={(e) => setForm((f) => ({ ...f, isTeamProject: e.target.checked }))}
              />
              <Users className="h-3.5 w-3.5 text-[#0A66C2]" />
              This was a team project
            </label>
            <div>
              <label className="block text-xs font-medium text-[#191919]">
                {form.isTeamProject
                  ? "Explain Your Individual Contribution (Required for Team Projects)"
                  : "Individual Contribution"}
              </label>
              <textarea
                required={form.isTeamProject}
                rows={2}
                value={form.individualContribution}
                onChange={(e) => setForm((f) => ({ ...f, individualContribution: e.target.value }))}
                placeholder="Describe the modules, endpoints, or UI components you personally built..."
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#191919]">GitHub Repository URL</label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
                placeholder="https://github.com/..."
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Live Demo URL</label>
              <input
                type="url"
                value={form.demoUrl}
                onChange={(e) => setForm((f) => ({ ...f, demoUrl: e.target.value }))}
                placeholder="https://..."
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Documentation URL</label>
              <input
                type="url"
                value={form.docsUrl}
                onChange={(e) => setForm((f) => ({ ...f, docsUrl: e.target.value }))}
                placeholder="https://..."
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <UploadComponent
              label="Project Screenshot (JPG, PNG)"
              accept=".jpg,.jpeg,.png"
              fileInfo={form.screenshotInfo}
              onFileSelect={(info) => setForm((f) => ({ ...f, screenshotInfo: info }))}
            />
            <UploadComponent
              label="Supporting File (PDF report, architecture notes)"
              fileInfo={form.supportingFileInfo}
              onFileSelect={(info) => setForm((f) => ({ ...f, supportingFileInfo: info }))}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded border border-[#D9DDE3] px-4 py-2 text-xs font-semibold text-[#666666]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Save Project
            </button>
          </div>
        </form>
      )}

      {/* Projects List */}
      <div className="space-y-4">
        {projects.map((proj) => (
          <article key={proj.id} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-[#191919]">{proj.title}</h2>
                  <span className="rounded bg-[#F3F2EF] px-2 py-0.5 text-[11px] font-medium text-[#666666]">
                    {proj.category}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      proj.status === "Verified"
                        ? "bg-[#E6F4EA] text-[#188038]"
                        : "bg-[#E8F3FF] text-[#0A66C2]"
                    }`}
                  >
                    {proj.status}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#666666]">
                  {proj.startDate} – {proj.completionDate || "Present"}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(proj)}
                  className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs font-medium text-[#191919] hover:bg-[#F3F2EF]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => deleteProject(proj.id)}
                  className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs font-medium text-[#C5221F] hover:bg-[#FCE8E6]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>

            <p className="mt-2.5 text-sm text-[#191919]">{proj.description}</p>

            {proj.individualContribution && (
              <div className="mt-2.5 rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2 text-xs">
                <strong className="text-[#191919]">Individual Contribution: </strong>
                <span className="text-[#666666]">{proj.individualContribution}</span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {(proj.technologies || []).map((tech) => (
                <span
                  key={tech}
                  className="rounded bg-[#E8F3FF] px-2.5 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#F3F2EF] pt-3 text-xs">
              {proj.githubUrl && (
                <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[#0A66C2] hover:underline">
                  GitHub Repository <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {proj.demoUrl && (
                <a href={proj.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[#0A66C2] hover:underline">
                  Live Demo <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {proj.docsUrl && (
                <a href={proj.docsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[#0A66C2] hover:underline">
                  Documentation <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {proj.evidenceNote && (
                <span className="text-[#188038]">Evidence: {proj.evidenceNote}</span>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* LIVE AI CODE & REPOSITORY VERIFICATION (PRD V4 & V5) */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <Code2 className="h-4 w-4 text-[#0A66C2]" />
              Verify Project Code (AST Engine V4)
            </h2>
            <button
              type="button"
              onClick={handleAstCheck}
              className="rounded-full bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Inspect Code
            </button>
          </div>
          <textarea
            rows={4}
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            className="w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 font-mono text-xs text-[#191919]"
          />
          {astResult && (
            <div className="rounded border border-[#BCE2C6] bg-[#E6F4EA] p-3 text-xs text-[#1E3A25]">
              <div className="font-semibold text-[#188038]">{astResult.why}</div>
              {(astResult.probes || []).map((p) => (
                <div key={p.function_name} className="mt-1 text-[#B06000]">Probe: {p.question}</div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <GitBranch className="h-4 w-4 text-[#555555]" />
              Git Log Analyzer (Engine V5 · 0 pts)
            </h2>
            <button
              type="button"
              onClick={handleGitCheck}
              className="rounded-full border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
            >
              Analyze Log
            </button>
          </div>
          <textarea
            rows={4}
            value={gitInput}
            onChange={(e) => setGitInput(e.target.value)}
            className="w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 font-mono text-xs text-[#191919]"
          />
          {gitResult && (
            <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs text-[#333333]">
              {gitResult.why}
            </div>
          )}
        </section>
      </div>
      {checkError && (
        <div className="rounded border border-[#FDE293] bg-[#FEF7E0] px-3 py-2 text-xs text-[#B06000]">
          {checkError}
        </div>
      )}
    </div>
  );
}
