import { useEffect, useState } from "react";
import { professionalApi, splitCommaList } from "../api";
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
  Select,
  Textarea,
  statusTone,
} from "../components/ui";

// ---------------------------------------------------------------------------
// Experience Management
// ---------------------------------------------------------------------------

const EMPTY_EXP = {
  company_name: "",
  job_title: "",
  employment_type: "full_time",
  start_date: "",
  end_date: "",
  is_current: false,
  description: "",
  skills_used: "",
};

export function ExperienceView({ activeUser, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EXP);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await professionalApi.listExperiences(activeUser.user_id);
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
      company_name: item.company_name,
      job_title: item.job_title,
      employment_type: item.employment_type,
      start_date: item.start_date || "",
      end_date: item.end_date || "",
      is_current: Boolean(item.is_current),
      description: item.description || "",
      skills_used: (item.skills_used || []).join(", "),
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        end_date: form.is_current ? null : form.end_date || null,
        skills_used: splitCommaList(form.skills_used),
      };
      if (editingId) {
        await professionalApi.updateExperience(activeUser.user_id, editingId, payload);
        notify("Experience updated.");
      } else {
        await professionalApi.createExperience(activeUser.user_id, payload);
        notify("Experience added.");
      }
      setEditingId(null);
      setForm(EMPTY_EXP);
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
      await professionalApi.deleteExperience(activeUser.user_id, id);
      notify("Experience deleted.");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Work Experience Management"
        subtitle="Add, edit, and maintain your employment history and skills applied in each role."
      />
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <h3 className="mb-4 text-sm font-semibold text-[#191919]">
          {editingId ? "Edit Work Experience" : "Add Work Experience"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Job Title" required>
              <Input value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} required />
            </Field>
            <Field label="Company Name" required>
              <Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} required />
            </Field>
            <Field label="Employment Type">
              <Select value={form.employment_type} onChange={(e) => setForm({ ...form, employment_type: e.target.value })}>
                <option value="full_time">Full-Time</option>
                <option value="part_time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
                <option value="freelance">Freelance</option>
              </Select>
            </Field>
            <Field label="Start Date" required>
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
            </Field>
            <Field label="End Date">
              <Input
                type="date"
                disabled={form.is_current}
                value={form.is_current ? "" : form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </Field>
            <Field label="Currently Working Here">
              <label className="mt-2 flex items-center gap-2 text-sm text-[#191919]">
                <input
                  type="checkbox"
                  checked={form.is_current}
                  onChange={(e) => setForm({ ...form, is_current: e.target.checked, end_date: "" })}
                  className="h-4 w-4 accent-[#0A66C2]"
                />
                Current role
              </label>
            </Field>
          </div>
          <Field label="Skills Used" hint="Comma-separated (e.g., Python, PostgreSQL, Docker)">
            <Input value={form.skills_used} onChange={(e) => setForm({ ...form, skills_used: e.target.value })} />
          </Field>
          <Field label="Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button variant="secondary" onClick={() => { setEditingId(null); setForm(EMPTY_EXP); }}>
                Cancel Edit
              </Button>
            )}
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Update Experience" : "Add Experience"}</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No work experience yet" description="Use the form above to record your first role." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-semibold text-[#191919]">{item.job_title}</h4>
                    <Badge tone={item.is_current ? "emerald" : "slate"}>{item.employment_type.replace("_", " ")}</Badge>
                  </div>
                  <p className="text-sm text-[#374151]">{item.company_name}</p>
                  <p className="text-xs text-[#666666]">
                    {item.start_date} — {item.is_current ? "Present" : item.end_date || "—"}
                  </p>
                  {item.description && <p className="mt-2 text-sm text-[#666666]">{item.description}</p>}
                  {item.skills_used?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {item.skills_used.map((s) => <Badge key={s} tone="indigo">{s}</Badge>)}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => startEdit(item)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(item.id)}>Delete</Button>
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
// Education Management
// ---------------------------------------------------------------------------

const EMPTY_EDU = {
  institution: "",
  degree: "",
  field_of_study: "",
  start_year: new Date().getFullYear() - 4,
  graduation_year: new Date().getFullYear(),
  description: "",
};

export function EducationView({ activeUser, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EDU);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await professionalApi.listEducations(activeUser.user_id);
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
      institution: item.institution,
      degree: item.degree,
      field_of_study: item.field_of_study || "",
      start_year: item.start_year,
      graduation_year: item.graduation_year ?? "",
      description: item.description || "",
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        start_year: Number(form.start_year),
        graduation_year: form.graduation_year === "" ? null : Number(form.graduation_year),
      };
      if (editingId) {
        await professionalApi.updateEducation(activeUser.user_id, editingId, payload);
        notify("Education updated.");
      } else {
        await professionalApi.createEducation(activeUser.user_id, payload);
        notify("Education added.");
      }
      setEditingId(null);
      setForm(EMPTY_EDU);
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
      await professionalApi.deleteEducation(activeUser.user_id, id);
      notify("Education deleted.");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Education Management"
        subtitle="Manage your academic background (institution, degree, field of study, and timeline; marks/GPA are never collected)."
      />
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <h3 className="mb-4 text-sm font-semibold text-[#191919]">
          {editingId ? "Edit Education" : "Add Education"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Institution" required>
              <Input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} required />
            </Field>
            <Field label="Degree" required>
              <Input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} required />
            </Field>
            <Field label="Field of Study">
              <Input value={form.field_of_study} onChange={(e) => setForm({ ...form, field_of_study: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start Year" required>
                <Input type="number" min="1950" max="2100" value={form.start_year} onChange={(e) => setForm({ ...form, start_year: e.target.value })} required />
              </Field>
              <Field label="Graduation Year">
                <Input type="number" min="1950" max="2100" value={form.graduation_year} onChange={(e) => setForm({ ...form, graduation_year: e.target.value })} />
              </Field>
            </div>
          </div>
          <Field label="Description">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button variant="secondary" onClick={() => { setEditingId(null); setForm(EMPTY_EDU); }}>
                Cancel Edit
              </Button>
            )}
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Update Education" : "Add Education"}</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No education records yet" description="Add your academic background using the form above." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="text-base font-semibold text-[#191919]">{item.degree}</h4>
                  <p className="text-sm text-[#374151]">{item.institution}</p>
                  <p className="text-xs text-[#666666]">
                    {item.field_of_study ? `${item.field_of_study} · ` : ""}{item.start_year} — {item.graduation_year || "Ongoing"}
                  </p>
                  {item.description && <p className="mt-2 text-sm text-[#666666]">{item.description}</p>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => startEdit(item)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(item.id)}>Delete</Button>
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
// Certifications Management
// ---------------------------------------------------------------------------

const EMPTY_CERT = {
  title: "",
  issuing_organization: "",
  issue_date: "",
  expiry_date: "",
  credential_id: "",
  credential_url: "",
  status: "active",
  skills: "",
};

export function CertificationsView({ activeUser, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CERT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await professionalApi.listCertifications(activeUser.user_id);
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
      issuing_organization: item.issuing_organization,
      issue_date: item.issue_date || "",
      expiry_date: item.expiry_date || "",
      credential_id: item.credential_id || "",
      credential_url: item.credential_url || "",
      status: item.status,
      skills: (item.skills || []).join(", "),
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        expiry_date: form.expiry_date || null,
        credential_id: form.credential_id.trim() || null,
        credential_url: form.credential_url.trim() || null,
        skills: splitCommaList(form.skills),
      };
      if (editingId) {
        await professionalApi.updateCertification(activeUser.user_id, editingId, payload);
        notify("Certification updated.");
      } else {
        await professionalApi.createCertification(activeUser.user_id, payload);
        notify("Certification added.");
      }
      setEditingId(null);
      setForm(EMPTY_CERT);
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
      await professionalApi.deleteCertification(activeUser.user_id, id);
      notify("Certification deleted.");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Certifications"
        subtitle="Record credential metadata and links. Self-submitted certifications are never falsely labeled as platform-verified."
      />
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <h3 className="mb-4 text-sm font-semibold text-[#191919]">
          {editingId ? "Edit Certification" : "Add Certification"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Certification Title" required>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </Field>
            <Field label="Issuing Organization" required>
              <Input value={form.issuing_organization} onChange={(e) => setForm({ ...form, issuing_organization: e.target.value })} required />
            </Field>
            <Field label="Issue Date" required>
              <Input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} required />
            </Field>
            <Field label="Expiry Date">
              <Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} />
            </Field>
            <Field label="Credential ID">
              <Input value={form.credential_id} onChange={(e) => setForm({ ...form, credential_id: e.target.value })} />
            </Field>
            <Field label="Credential URL">
              <Input type="url" placeholder="https://..." value={form.credential_url} onChange={(e) => setForm({ ...form, credential_url: e.target.value })} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </Select>
            </Field>
            <Field label="Associated Skills" hint="Comma-separated">
              <Input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            {editingId && (
              <Button variant="secondary" onClick={() => { setEditingId(null); setForm(EMPTY_CERT); }}>
                Cancel Edit
              </Button>
            )}
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Update Certification" : "Add Certification"}</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No certifications yet" description="Add certifications and external verification links above." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-base font-semibold text-[#191919]">{item.title}</h4>
                  <p className="text-sm text-[#374151]">{item.issuing_organization}</p>
                </div>
                <Badge tone={statusTone(item.status)}>{item.status}</Badge>
              </div>
              <p className="mt-2 text-xs text-[#666666]">
                Issued: {item.issue_date} {item.expiry_date ? `· Expires: ${item.expiry_date}` : "· No expiry"}
              </p>
              {item.credential_id && <p className="mt-1 text-xs text-[#666666]">ID: {item.credential_id}</p>}
              {item.credential_url && (
                <a href={item.credential_url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-[#0A66C2] hover:underline">
                  View Credential ↗
                </a>
              )}
              {item.skills?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.skills.map((s) => <Badge key={s} tone="indigo">{s}</Badge>)}
                </div>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-[#D9DDE3] pt-3">
                <Badge tone="amber">Self-reported metadata</Badge>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => startEdit(item)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(item.id)}>Delete</Button>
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
// Skills (Strict Self-Reported vs Assessment-Verified separation)
// ---------------------------------------------------------------------------

const EMPTY_SKILL = {
  skill_name: "",
  category: "",
  proficiency_level: "intermediate",
  years_experience: "",
};

export function SkillsView({ activeUser, notify, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_SKILL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await professionalApi.listSkills(activeUser.user_id);
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser?.user_id) load();
  }, [activeUser?.user_id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await professionalApi.createSkill(activeUser.user_id, {
        skill_name: form.skill_name,
        category: form.category.trim() || null,
        proficiency_level: form.proficiency_level,
        years_experience: form.years_experience === "" ? null : Number(form.years_experience),
      });
      notify("Self-reported skill added.");
      setForm(EMPTY_SKILL);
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
      await professionalApi.deleteSkill(activeUser.user_id, id);
      notify("Skill removed.");
      await load();
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Skills"
        subtitle="Self-reported skills are strictly separated from assessment-verified skills (owned by Developer 1)."
      />
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <h3 className="mb-4 text-sm font-semibold text-[#191919]">Add Self-Reported Skill</h3>
        <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-4">
          <Field label="Skill Name" required>
            <Input value={form.skill_name} onChange={(e) => setForm({ ...form, skill_name: e.target.value })} placeholder="e.g., FastAPI" required />
          </Field>
          <Field label="Category">
            <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g., Backend" />
          </Field>
          <Field label="Proficiency">
            <Select value={form.proficiency_level} onChange={(e) => setForm({ ...form, proficiency_level: e.target.value })}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="expert">Expert</option>
            </Select>
          </Field>
          <Field label="Years Experience">
            <div className="flex gap-2">
              <Input type="number" min="0" max="70" step="0.5" value={form.years_experience} onChange={(e) => setForm({ ...form, years_experience: e.target.value })} />
              <Button type="submit" disabled={saving}>{saving ? "..." : "Add"}</Button>
            </div>
          </Field>
        </form>
      </Card>

      {loading ? (
        <LoadingState />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#191919]">
                Self-Reported Skills ({data?.self_reported_skills?.length || 0})
              </h3>
              <Badge tone="amber">Self-Reported · Unverified</Badge>
            </div>
            {!data?.self_reported_skills?.length ? (
              <EmptyState title="No self-reported skills" description="Add skills above. They will always remain clearly marked unverified." />
            ) : (
              <div className="space-y-2.5">
                {data.self_reported_skills.map((skill) => (
                  <div key={skill.id} className="flex items-center justify-between rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] px-3.5 py-2.5">
                    <div>
                      <p className="text-sm font-medium text-[#191919]">{skill.skill_name}</p>
                      <p className="text-xs text-[#666666]">
                        {skill.category || "General"} · {skill.proficiency_level}
                        {skill.years_experience !== null ? ` · ${skill.years_experience} yrs` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="slate">unverified</Badge>
                      <Button size="sm" variant="danger" onClick={() => handleDelete(skill.id)}>Remove</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#191919]">
                Assessment-Verified Skills ({data?.verified_skills?.length || 0})
              </h3>
              <Badge tone={data?.assessment_module_available ? "emerald" : "amber"}>
                {data?.assessment_module_available ? "Read-only feed" : "Module unavailable"}
              </Badge>
            </div>
            {!data?.verified_skills?.length ? (
              <Banner tone="amber" title="No verified skills available">
                {data?.status_message || "Developer 1's assessment module has not published verified skill data yet."}
              </Banner>
            ) : (
              <div className="space-y-2.5">
                {data.verified_skills.map((skill, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl border border-[#188038]/25 bg-[#E6F4EA] px-3.5 py-2.5">
                    <span className="text-sm font-medium text-[#13652C]">{skill.skill_name}</span>
                    <Badge tone="emerald">verified</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
