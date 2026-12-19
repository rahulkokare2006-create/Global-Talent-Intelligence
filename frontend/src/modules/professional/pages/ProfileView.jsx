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
  ProgressBar,
  SectionHeader,
  Textarea,
  statusTone,
} from "../components/ui";

export function ProfileView({ activeUser, targetUserId, navigate, notify }) {
  const userId = targetUserId || activeUser?.user_id;
  const isOwner = activeUser?.user_id === userId;
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    professionalApi
      .getPublicProfile(userId)
      .then((res) => {
        if (!cancelled) setBundle(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) return <LoadingState label="Loading profile..." />;
  if (error) return <Banner tone="rose" title="Unable to load profile">{error}</Banner>;
  if (!bundle) return null;

  const { user, profile, experiences, educations, certifications, self_reported_skills, verified_skills_info, portfolio_projects, stats } = bundle;

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isOwner ? "Professional Profile" : `${user?.full_name || "Profile"}`}
        subtitle={
          isOwner
            ? "Public-facing view of your profile, credentials, skills, and portfolio."
            : "Public professional profile loaded from shared database."
        }
        action={
          <>
            {isOwner && (
              <Button onClick={() => navigate("edit-profile")}>
                {profile ? "Edit Profile" : "Create Profile"}
              </Button>
            )}
            {!isOwner && (
              <Button variant="secondary" onClick={() => navigate("leaderboard")}>
                Back to Leaderboard
              </Button>
            )}
          </>
        }
      />

      {!profile ? (
        <EmptyState
          title="No professional profile created yet"
          description={
            isOwner
              ? "Fill out your headline, biography, expertise, and mentoring status to publish your profile."
              : "This user has not published a detailed professional profile yet."
          }
          action={
            isOwner ? (
              <Button onClick={() => navigate("edit-profile")}>Create Profile</Button>
            ) : null
          }
        />
      ) : (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {profile.profile_photo_url ? (
                <img
                  src={profile.profile_photo_url}
                  alt={profile.full_name}
                  className="h-20 w-20 rounded-2xl border border-[#D9DDE3] object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-[#0A66C2]/25 bg-[#E8F3FF] text-2xl font-bold text-[#0A66C2]">
                  {profile.full_name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-2xl font-bold text-[#191919]">{profile.full_name}</h3>
                {profile.headline && <p className="mt-0.5 text-sm text-[#0A66C2]">{profile.headline}</p>}
                <p className="mt-1 text-sm text-[#374151]">
                  {[profile.current_designation, profile.company].filter(Boolean).join(" at ") || "Role not specified"}
                  {profile.location ? ` · ${profile.location}` : ""}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Badge tone="indigo">{profile.years_of_experience || 0} yrs exp</Badge>
                  <Badge tone={profile.available_for_mentoring ? "emerald" : "slate"}>
                    {profile.available_for_mentoring ? "Open to Mentoring" : "Not Mentoring"}
                  </Badge>
                  <Badge tone="amber">{stats.total_points} pts</Badge>
                  <Badge tone="sky">{stats.confirmed_mentorship_sessions} confirmed sessions</Badge>
                </div>
              </div>
            </div>

            <div className="min-w-44 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#666666]">Profile Completion</span>
                <span className="font-semibold text-[#191919]">{profile.profile_completion?.percentage || 0}%</span>
              </div>
              <ProgressBar value={profile.profile_completion?.percentage || 0} />
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {profile.linkedin_url && (
                  <a href={profile.linkedin_url} target="_blank" rel="noreferrer" className="text-[#0A66C2] hover:underline">
                    LinkedIn ↗
                  </a>
                )}
                {profile.github_url && (
                  <a href={profile.github_url} target="_blank" rel="noreferrer" className="text-[#0A66C2] hover:underline">
                    GitHub ↗
                  </a>
                )}
                {profile.portfolio_url && (
                  <a href={profile.portfolio_url} target="_blank" rel="noreferrer" className="text-[#0A66C2] hover:underline">
                    Portfolio ↗
                  </a>
                )}
              </div>
            </div>
          </div>

          {profile.biography && (
            <div className="mt-5 border-t border-[#D9DDE3] pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#666666]">Biography</h4>
              <p className="mt-2 whitespace-pre-line text-sm text-[#191919]">{profile.biography}</p>
            </div>
          )}

          {profile.areas_of_expertise?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.areas_of_expertise.map((area) => (
                <Badge key={area} tone="indigo">{area}</Badge>
              ))}
            </div>
          )}

          {profile.contact_email && (
            <p className="mt-4 text-xs text-[#666666]">
              Contact Email: <span className="text-[#191919]">{profile.contact_email}</span>
              <span className="ml-2 text-[#666666]">(Phone hidden on public profile view)</span>
            </p>
          )}
        </Card>
      )}

      {/* Skills Split */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#191919]">Self-Reported Skills</h4>
            <Badge tone="amber">Unverified</Badge>
          </div>
          {self_reported_skills.length === 0 ? (
            <p className="text-xs text-[#666666]">No self-reported skills added yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {self_reported_skills.map((s) => (
                <Badge key={s.id} tone="slate">
                  {s.skill_name} · {s.proficiency_level}
                </Badge>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#191919]">Assessment-Verified Skills</h4>
            <Badge tone={verified_skills_info.assessment_module_available ? "emerald" : "amber"}>
              {verified_skills_info.assessment_module_available ? "Connected" : "Unavailable"}
            </Badge>
          </div>
          {verified_skills_info.verified_skills.length === 0 ? (
            <p className="text-xs text-[#666666]">{verified_skills_info.status_message}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {verified_skills_info.verified_skills.map((s, i) => (
                <Badge key={i} tone="emerald">{s.skill_name}</Badge>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Experience & Education */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h4 className="mb-3 text-sm font-semibold text-[#191919]">Work Experience ({experiences.length})</h4>
          {experiences.length === 0 ? (
            <p className="text-xs text-[#666666]">No work experience entries yet.</p>
          ) : (
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="border-l-2 border-[#0A66C2]/30 pl-3">
                  <p className="text-sm font-medium text-[#191919]">{exp.job_title}</p>
                  <p className="text-xs text-[#374151]">
                    {exp.company_name} · {exp.employment_type.replace("_", " ")}
                  </p>
                  <p className="text-xs text-[#666666]">
                    {exp.start_date} — {exp.is_current ? "Present" : exp.end_date || "—"}
                  </p>
                  {exp.description && <p className="mt-1 text-xs text-[#666666]">{exp.description}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h4 className="mb-3 text-sm font-semibold text-[#191919]">Education ({educations.length})</h4>
          {educations.length === 0 ? (
            <p className="text-xs text-[#666666]">No education entries yet.</p>
          ) : (
            <div className="space-y-4">
              {educations.map((edu) => (
                <div key={edu.id} className="border-l-2 border-[#0A66C2]/35 pl-3">
                  <p className="text-sm font-medium text-[#191919]">{edu.degree}</p>
                  <p className="text-xs text-[#374151]">{edu.institution}</p>
                  <p className="text-xs text-[#666666]">
                    {edu.field_of_study ? `${edu.field_of_study} · ` : ""}
                    {edu.start_year} — {edu.graduation_year || "Ongoing"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Certifications & Portfolio */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h4 className="mb-3 text-sm font-semibold text-[#191919]">Certifications ({certifications.length})</h4>
          {certifications.length === 0 ? (
            <p className="text-xs text-[#666666]">No certifications added yet.</p>
          ) : (
            <div className="space-y-3">
              {certifications.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-[#191919]">{c.title}</p>
                      <p className="text-xs text-[#666666]">{c.issuing_organization} · Issued {c.issue_date}</p>
                    </div>
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h4 className="mb-3 text-sm font-semibold text-[#191919]">Portfolio Projects ({portfolio_projects.length})</h4>
          {portfolio_projects.length === 0 ? (
            <p className="text-xs text-[#666666]">No portfolio projects added yet.</p>
          ) : (
            <div className="space-y-3">
              {portfolio_projects.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                  <p className="text-sm font-medium text-[#191919]">{p.title}</p>
                  {p.description && <p className="mt-1 text-xs text-[#666666]">{p.description}</p>}
                  {p.technologies?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.technologies.map((t) => (
                        <Badge key={t} tone="indigo">{t}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

const EMPTY_PROFILE = {
  full_name: "",
  headline: "",
  profile_photo_url: "",
  current_designation: "",
  company: "",
  location: "",
  years_of_experience: 0,
  biography: "",
  areas_of_expertise: "",
  linkedin_url: "",
  github_url: "",
  portfolio_url: "",
  available_for_mentoring: true,
  contact_email: "",
  contact_phone: "",
  is_public: true,
};

export function EditProfileView({ activeUser, navigate, notify, onSaved }) {
  const [form, setForm] = useState({ ...EMPTY_PROFILE, full_name: activeUser?.full_name || "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeUser?.user_id) return;
    let cancelled = false;
    setLoading(true);
    professionalApi
      .getProfile(activeUser.user_id)
      .then((res) => {
        if (cancelled) return;
        const p = res.data;
        setForm({
          full_name: p.full_name || "",
          headline: p.headline || "",
          profile_photo_url: p.profile_photo_url || "",
          current_designation: p.current_designation || "",
          company: p.company || "",
          location: p.location || "",
          years_of_experience: p.years_of_experience ?? 0,
          biography: p.biography || "",
          areas_of_expertise: (p.areas_of_expertise || []).join(", "),
          linkedin_url: p.linkedin_url || "",
          github_url: p.github_url || "",
          portfolio_url: p.portfolio_url || "",
          available_for_mentoring: Boolean(p.available_for_mentoring),
          contact_email: p.contact_email || activeUser.email || "",
          contact_phone: p.contact_phone || "",
          is_public: p.is_public !== false,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setForm({
            ...EMPTY_PROFILE,
            full_name: activeUser.full_name || "",
            contact_email: activeUser.email || "",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeUser?.user_id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (form.full_name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      await professionalApi.upsertProfile(activeUser.user_id, {
        ...form,
        years_of_experience: Number(form.years_of_experience) || 0,
        areas_of_expertise: splitCommaList(form.areas_of_expertise),
        profile_photo_url: form.profile_photo_url.trim() || null,
        linkedin_url: form.linkedin_url.trim() || null,
        github_url: form.github_url.trim() || null,
        portfolio_url: form.portfolio_url.trim() || null,
        contact_email: form.contact_email.trim() || null,
        contact_phone: form.contact_phone.trim() || null,
      });
      notify("Profile saved successfully.");
      onSaved?.();
      navigate("profile");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading profile editor..." />;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Edit Professional Profile"
        subtitle="Update your identity, experience summary, contact details, links, and mentoring availability."
        action={
          <Button variant="secondary" onClick={() => navigate("profile")}>
            Cancel
          </Button>
        }
      />

      {error && <Banner tone="rose" title="Validation or save error">{error}</Banner>}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Full Name" required>
              <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            </Field>
            <Field label="Professional Headline">
              <Input
                placeholder="e.g., Staff Backend Engineer | Distributed Systems Mentor"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
              />
            </Field>
            <Field label="Current Designation">
              <Input value={form.current_designation} onChange={(e) => setForm({ ...form, current_designation: e.target.value })} />
            </Field>
            <Field label="Company / Organization">
              <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </Field>
            <Field label="Location">
              <Input placeholder="e.g., Bengaluru, India" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </Field>
            <Field label="Years of Experience">
              <Input
                type="number"
                min="0"
                max="70"
                step="0.5"
                value={form.years_of_experience}
                onChange={(e) => setForm({ ...form, years_of_experience: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Professional Biography">
            <Textarea
              rows={4}
              placeholder="Describe your background, impact, and what you enjoy mentoring others on."
              value={form.biography}
              onChange={(e) => setForm({ ...form, biography: e.target.value })}
            />
          </Field>

          <Field label="Areas of Expertise" hint="Comma-separated list (e.g., Python, FastAPI, System Design, Cloud Architecture)">
            <Input
              value={form.areas_of_expertise}
              onChange={(e) => setForm({ ...form, areas_of_expertise: e.target.value })}
            />
          </Field>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Profile Photo URL">
              <Input type="url" placeholder="https://..." value={form.profile_photo_url} onChange={(e) => setForm({ ...form, profile_photo_url: e.target.value })} />
            </Field>
            <Field label="LinkedIn URL">
              <Input type="url" placeholder="https://linkedin.com/in/..." value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} />
            </Field>
            <Field label="GitHub URL">
              <Input type="url" placeholder="https://github.com/..." value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} />
            </Field>
            <Field label="Portfolio URL">
              <Input type="url" placeholder="https://..." value={form.portfolio_url} onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })} />
            </Field>
            <Field label="Contact Email">
              <Input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} />
            </Field>
            <Field label="Contact Phone" hint="Private — hidden on public profile views">
              <Input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
            </Field>
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#191919]">
              <input
                type="checkbox"
                checked={form.available_for_mentoring}
                onChange={(e) => setForm({ ...form, available_for_mentoring: e.target.checked })}
                className="h-4 w-4 accent-[#0A66C2]"
              />
              Available for Mentoring
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#191919]">
              <input
                type="checkbox"
                checked={form.is_public}
                onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                className="h-4 w-4 accent-[#0A66C2]"
              />
              Make Profile Publicly Discoverable
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => navigate("profile")}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
