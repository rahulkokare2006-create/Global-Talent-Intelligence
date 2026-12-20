import { useEffect, useState } from "react";
import { formatBytes, formatDateTime, professionalApi, splitCommaList } from "../api";
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingState,
  SectionHeader,
  Textarea,
} from "../components/ui";

// ---------------------------------------------------------------------------
// Portfolio Management
// ---------------------------------------------------------------------------

const EMPTY_PROJECT = {
  title: "",
  description: "",
  technologies: "",
  project_url: "",
  github_url: "",
  image_url: "",
  completion_date: "",
};

export function PortfolioView({ activeUser, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await professionalApi.listPortfolio(activeUser.user_id);
      setItems(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser?.user_id) load();
  }, [activeUser?.user_id]);

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      description: item.description || "",
      technologies: (item.technologies || []).join(", "),
      project_url: item.project_url || "",
      github_url: item.github_url || "",
      image_url: item.image_url || "",
      completion_date: item.completion_date || "",
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description.trim() || null,
        technologies: splitCommaList(form.technologies),
        project_url: form.project_url.trim() || null,
        github_url: form.github_url.trim() || null,
        image_url: form.image_url.trim() || null,
        completion_date: form.completion_date || null,
      };
      if (editingId) {
        await professionalApi.updateProject(activeUser.user_id, editingId, payload);
        notify("Portfolio project updated.");
      } else {
        await professionalApi.createProject(activeUser.user_id, payload);
        notify("Portfolio project added.");
      }
      setEditingId(null);
      setForm(EMPTY_PROJECT);
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await professionalApi.deleteProject(activeUser.user_id, id);
      notify("Portfolio project deleted.");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Portfolio Management"
        subtitle="Showcase projects, technical stack, repositories, live deployments, and completion dates."
      />
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <h3 className="mb-4 text-sm font-semibold text-[#191919]">
          {editingId ? "Edit Project" : "Add Portfolio Project"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Project Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </Field>
            <Field label="Completion Date">
              <Input type="date" value={form.completion_date} onChange={(e) => setForm({ ...form, completion_date: e.target.value })} />
            </Field>
            <Field label="Technologies Used" hint="Comma-separated">
              <Input value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} placeholder="React, FastAPI, SQLite" />
            </Field>
            <Field label="Image URL">
              <Input type="url" placeholder="https://..." value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
            </Field>
            <Field label="Live Project URL">
              <Input type="url" placeholder="https://..." value={form.project_url} onChange={(e) => setForm({ ...form, project_url: e.target.value })} />
            </Field>
            <Field label="GitHub Repository URL">
              <Input type="url" placeholder="https://github.com/..." value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} />
            </Field>
          </div>
          <Field label="Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button variant="secondary" onClick={() => { setEditingId(null); setForm(EMPTY_PROJECT); }}>
                Cancel Edit
              </Button>
            )}
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Update Project" : "Add Project"}</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No portfolio projects yet" description="Add your shipped projects so students and peers can explore your work." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col overflow-hidden p-0">
              {item.image_url && (
                <img src={item.image_url} alt={item.title} className="h-40 w-full object-cover" />
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-base font-semibold text-[#191919]">{item.title}</h4>
                  {item.completion_date && <span className="text-xs text-[#666666]">{item.completion_date}</span>}
                </div>
                {item.description && <p className="mt-2 text-sm text-[#666666]">{item.description}</p>}
                {item.technologies?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.technologies.map((t) => <Badge key={t} tone="indigo">{t}</Badge>)}
                  </div>
                )}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#D9DDE3] pt-4">
                  <div className="flex gap-3 text-xs">
                    {item.project_url && (
                      <a href={item.project_url} target="_blank" rel="noreferrer" className="text-[#0A66C2] hover:underline">Live ↗</a>
                    )}
                    {item.github_url && (
                      <a href={item.github_url} target="_blank" rel="noreferrer" className="text-[#0A66C2] hover:underline">GitHub ↗</a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => startEdit(item)}>Edit</Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(item.id)}>Delete</Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Resume Management (External URL vs Real Validated File Upload)
// ---------------------------------------------------------------------------

export function ResumeView({ activeUser, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("upload"); // "upload" | "link"
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const [linkForm, setLinkForm] = useState({ title: "", file_name: "", file_url: "", is_default: false });
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDefault, setUploadDefault] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const res = await professionalApi.listResumes(activeUser.user_id);
      setItems(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser?.user_id) load();
  }, [activeUser?.user_id]);

  async function handleLinkSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await professionalApi.createResumeLink(activeUser.user_id, linkForm);
      notify("External resume link added.");
      setLinkForm({ title: "", file_name: "", file_url: "", is_default: false });
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    setError("");
    if (!selectedFile) {
      setError("Please select a .pdf, .doc, or .docx file to upload.");
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB maximum upload limit.");
      return;
    }
    setSaving(true);
    try {
      const contentBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(selectedFile);
      });
      await professionalApi.uploadResume(activeUser.user_id, {
        title: uploadTitle.trim() || selectedFile.name,
        file_name: selectedFile.name,
        mime_type: selectedFile.type || null,
        content_base64: contentBase64,
        is_default: uploadDefault,
      });
      notify("Resume file uploaded and verified.");
      setUploadTitle("");
      setUploadDefault(false);
      setSelectedFile(null);
      await load();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSetDefault(id) {
    try {
      await professionalApi.setDefaultResume(activeUser.user_id, id);
      notify("Default resume updated.");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function handleDelete(id) {
    try {
      await professionalApi.deleteResume(activeUser.user_id, id);
      notify("Resume deleted.");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function handleDownload(resume) {
    setDownloadingId(resume.id);
    try {
      const blob = await professionalApi.downloadResume(
        activeUser.user_id,
        resume.download_url
      );
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = resume.file_name || "resume";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Resume Management"
        subtitle="Upload validated resume files (.pdf, .doc, .docx up to 5 MB) or store external links. Storage type is always labeled honestly."
      />
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <div className="mb-4 flex gap-2">
          <Button size="sm" variant={mode === "upload" ? "primary" : "secondary"} onClick={() => setMode("upload")}>
            Upload File
          </Button>
          <Button size="sm" variant={mode === "link" ? "primary" : "secondary"} onClick={() => setMode("link")}>
            Add External URL
          </Button>
        </div>

        {mode === "upload" ? (
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Resume Title" required>
                <Input value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} placeholder="e.g., Backend Engineer Resume 2026" required />
              </Field>
              <Field label="File (.pdf, .doc, .docx, max 5 MB)" required>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block w-full rounded-lg border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm text-[#374151] file:mr-3 file:rounded-md file:border-0 file:bg-[#0A66C2] file:px-3 file:py-1 file:text-xs file:font-medium file:text-white"
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#374151]">
              <input type="checkbox" checked={uploadDefault} onChange={(e) => setUploadDefault(e.target.checked)} className="h-4 w-4 accent-[#0A66C2]" />
              Set as default resume
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>{saving ? "Uploading..." : "Upload Resume"}</Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleLinkSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Resume Title" required>
                <Input value={linkForm.title} onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })} required />
              </Field>
              <Field label="File Name" required>
                <Input value={linkForm.file_name} onChange={(e) => setLinkForm({ ...linkForm, file_name: e.target.value })} placeholder="resume.pdf" required />
              </Field>
              <Field label="External URL" required>
                <Input type="url" value={linkForm.file_url} onChange={(e) => setLinkForm({ ...linkForm, file_url: e.target.value })} placeholder="https://..." required />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#374151]">
              <input type="checkbox" checked={linkForm.is_default} onChange={(e) => setLinkForm({ ...linkForm, is_default: e.target.checked })} className="h-4 w-4 accent-[#0A66C2]" />
              Set as default resume
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save External Link"}</Button>
            </div>
          </form>
        )}
      </Card>

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No resumes saved yet" description="Upload a file or link to an externally hosted resume above." />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-base font-semibold text-[#191919]">{r.title}</h4>
                    {r.is_default && <Badge tone="emerald">Default</Badge>}
                    <Badge tone={r.storage_type === "uploaded_file" ? "indigo" : "amber"}>
                      {r.storage_type === "uploaded_file" ? "Uploaded File" : "External URL"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#666666]">
                    {r.file_name}
                    {r.file_size_bytes ? ` · ${formatBytes(r.file_size_bytes)}` : ""}
                    {` · Updated ${formatDateTime(r.updated_at)}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.storage_type === "uploaded_file" && r.download_url && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={downloadingId === r.id}
                      onClick={() => handleDownload(r)}
                    >
                      {downloadingId === r.id ? "Downloading..." : "Download"}
                    </Button>
                  )}
                  {r.storage_type === "external_url" && r.file_url && (
                    <a
                      href={r.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center rounded-lg border border-[#B7791F]/35 bg-[#FEF7E0] px-2.5 py-1.5 text-xs font-medium text-[#7A5214] hover:bg-[#FDEFC7]"
                    >
                      Open Link ↗
                    </a>
                  )}
                  {!r.is_default && (
                    <Button size="sm" variant="secondary" onClick={() => handleSetDefault(r.id)}>
                      Set Default
                    </Button>
                  )}
                  <Button size="sm" variant="danger" onClick={() => handleDelete(r.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
