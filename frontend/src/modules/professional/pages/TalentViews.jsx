import { useEffect, useState } from "react";
import { formatDateTime, professionalApi } from "../api";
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
// Browse Verified Students
// ---------------------------------------------------------------------------

export function BrowseStudentsView({ navigate, onSelectStudent }) {
  const [filters, setFilters] = useState({ search: "", skill: "", education: "", verification_status: "all" });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(activeFilters = filters) {
    setLoading(true);
    setError("");
    try {
      const res = await professionalApi.browseStudents(activeFilters);
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    load(filters);
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Browse Verified Students"
        subtitle="Discover candidates using real shared data. Verified skills appear only when published by Developer 1's assessment module."
      />

      {data?.notice && (
        <Banner tone="amber" title="Assessment Module Integration Status">
          {data.notice}
        </Banner>
      )}
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <form onSubmit={handleSearch} className="grid gap-3 md:grid-cols-5">
          <Input
            placeholder="Search by name or location"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <Input
            placeholder="Filter by skill"
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
          />
          <Input
            placeholder="Filter by education"
            value={filters.education}
            onChange={(e) => setFilters({ ...filters, education: e.target.value })}
          />
          <Select
            value={filters.verification_status}
            onChange={(e) => setFilters({ ...filters, verification_status: e.target.value })}
          >
            <option value="all">All verification states</option>
            <option value="verified">Assessment-Verified Only</option>
            <option value="self_reported">Has Self-Reported Skills</option>
            <option value="unavailable">Verification Unavailable</option>
          </Select>
          <Button type="submit">Apply Filters</Button>
        </form>
      </Card>

      {loading ? (
        <LoadingState label="Searching students..." />
      ) : !data?.items?.length ? (
        <EmptyState
          title="No matching students found"
          description="Try broadening your search filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                const cleared = { search: "", skill: "", education: "", verification_status: "all" };
                setFilters(cleared);
                load(cleared);
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map((student) => (
            <Card key={student.user_id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-base font-semibold text-[#191919]">{student.full_name}</h4>
                  <p className="text-xs text-[#666666]">
                    {student.headline || "Candidate account"}
                    {student.location ? ` · ${student.location}` : ""}
                  </p>
                </div>
                <Badge tone={statusTone(student.verification_status)}>
                  {student.verification_status === "verified" ? "Verified" : "Verification unavailable"}
                </Badge>
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <div>
                  <span className="text-[#666666]">Assessment-verified skills: </span>
                  {student.verified_skills.length > 0 ? (
                    <span className="text-[#188038]">{student.verified_skills.map((s) => s.skill_name).join(", ")}</span>
                  ) : (
                    <span className="text-[#666666]">None available</span>
                  )}
                </div>
                <div>
                  <span className="text-[#666666]">Self-reported skills: </span>
                  {student.self_reported_skills.length > 0 ? (
                    <span className="text-[#191919]">{student.self_reported_skills.map((s) => s.skill_name).join(", ")}</span>
                  ) : (
                    <span className="text-[#666666]">None added</span>
                  )}
                </div>
                <div>
                  <span className="text-[#666666]">Education: </span>
                  {student.educations.length > 0 ? (
                    <span className="text-[#191919]">{student.educations[0].degree} · {student.educations[0].institution}</span>
                  ) : (
                    <span className="text-[#666666]">Not listed</span>
                  )}
                </div>
                <div>
                  <span className="text-[#666666]">Portfolio projects: </span>
                  <span className="text-[#191919]">{student.portfolio_count}</span>
                </div>
              </div>

              <div className="mt-4 flex justify-end gap-2 border-t border-[#D9DDE3] pt-3">
                <Button
                  size="sm"
                  onClick={() => {
                    onSelectStudent(student.user_id);
                    navigate("student-detail");
                  }}
                >
                  View Student Profile
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Student Profile View
// ---------------------------------------------------------------------------

export function StudentDetailView({ studentId, activeUser, navigate, onReferStudent }) {
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    professionalApi
      .getStudentDetail(studentId)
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
  }, [studentId]);

  if (!studentId) {
    return (
      <EmptyState
        title="No student selected"
        description="Choose a student from Browse Students to inspect their profile, skills, and portfolio."
        action={<Button onClick={() => navigate("students")}>Browse Students</Button>}
      />
    );
  }
  if (loading) return <LoadingState label="Loading student profile..." />;
  if (error) return <Banner tone="rose">{error}</Banner>;
  if (!bundle) return null;

  const { user, profile, self_reported_skills, verified_skills_info, educations, portfolio_projects } = bundle;

  return (
    <div className="space-y-6">
      <SectionHeader
        title={user?.full_name || "Student Profile"}
        subtitle={profile?.headline || user?.email}
        action={
          <>
            <Button variant="secondary" onClick={() => navigate("students")}>← Back</Button>
            {activeUser?.user_id !== studentId && (
              <Button
                onClick={() => {
                  onReferStudent(studentId);
                  navigate("referrals");
                }}
              >
                Refer This Student
              </Button>
            )}
          </>
        }
      />

      <Card>
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <h4 className="mb-2 text-sm font-semibold text-[#191919]">Assessment-Verified Skills & Evidence</h4>
            {verified_skills_info.verified_skills.length === 0 ? (
              <Banner tone="amber" title="Unavailable">
                {verified_skills_info.status_message}
              </Banner>
            ) : (
              <div className="flex flex-wrap gap-2">
                {verified_skills_info.verified_skills.map((s, idx) => (
                  <Badge key={idx} tone="emerald">{s.skill_name}</Badge>
                ))}
              </div>
            )}
          </div>
          <div>
            <h4 className="mb-2 text-sm font-semibold text-[#191919]">Self-Reported Skills (Unverified)</h4>
            {self_reported_skills.length === 0 ? (
              <p className="text-xs text-[#666666]">No self-reported skills listed.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {self_reported_skills.map((s) => (
                  <Badge key={s.id} tone="slate">{s.skill_name} · {s.proficiency_level}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h4 className="mb-3 text-sm font-semibold text-[#191919]">Education ({educations.length})</h4>
          {educations.length === 0 ? (
            <p className="text-xs text-[#666666]">No education records listed.</p>
          ) : (
            <div className="space-y-3">
              {educations.map((e) => (
                <div key={e.id} className="rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                  <p className="text-sm font-medium text-[#191919]">{e.degree}</p>
                  <p className="text-xs text-[#374151]">{e.institution}</p>
                  <p className="text-xs text-[#666666]">{e.field_of_study || "—"} · {e.start_year}–{e.graduation_year || "Ongoing"}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card>
          <h4 className="mb-3 text-sm font-semibold text-[#191919]">Portfolio Projects ({portfolio_projects.length})</h4>
          {portfolio_projects.length === 0 ? (
            <p className="text-xs text-[#666666]">No portfolio projects listed.</p>
          ) : (
            <div className="space-y-3">
              {portfolio_projects.map((p) => (
                <div key={p.id} className="rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                  <p className="text-sm font-medium text-[#191919]">{p.title}</p>
                  {p.description && <p className="mt-1 text-xs text-[#666666]">{p.description}</p>}
                  {p.technologies?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.technologies.map((t) => <Badge key={t} tone="indigo">{t}</Badge>)}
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

// ---------------------------------------------------------------------------
// Student Referrals
// ---------------------------------------------------------------------------

export function ReferralsView({ activeUser, preselectedStudentId, notify, onChanged }) {
  const [students, setStudents] = useState([]);
  const [oppInfo, setOppInfo] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [scope, setScope] = useState(activeUser?.role === "recruiter" || activeUser?.role === "admin" ? "all" : "submitted");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    student_id: preselectedStudentId || "",
    opportunity_id: "",
    opportunity_title: "",
    company_name: "",
    message: "",
  });

  useEffect(() => {
    if (preselectedStudentId) {
      setForm((f) => ({ ...f, student_id: preselectedStudentId }));
    }
  }, [preselectedStudentId]);

  async function load(targetScope = scope) {
    setLoading(true);
    setError("");
    try {
      const [stuRes, oppRes, refRes] = await Promise.all([
        professionalApi.browseStudents({ page_size: 100 }),
        professionalApi.listOpportunities(),
        professionalApi.listReferrals(activeUser.user_id, { scope: targetScope, page_size: 50 }),
      ]);
      setStudents((stuRes.data?.items || []).filter((s) => s.user_id !== activeUser.user_id));
      setOppInfo(oppRes.data);
      setReferrals(refRes.data?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser?.user_id) load(scope);
  }, [activeUser?.user_id, scope]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await professionalApi.createReferral(activeUser.user_id, {
        ...form,
        opportunity_id: form.opportunity_id.trim() || null,
        company_name: form.company_name.trim() || null,
      });
      notify("Referral submitted successfully.");
      setForm({ student_id: "", opportunity_id: "", opportunity_title: "", company_name: "", message: "" });
      await load(scope);
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(referralId, newStatus) {
    try {
      await professionalApi.updateReferralStatus(activeUser.user_id, referralId, {
        status: newStatus,
        note: `Updated to ${newStatus} from Professional Dashboard.`,
      });
      notify(`Referral marked as ${newStatus}.`);
      await load(scope);
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Student Referrals"
        subtitle="Refer students to opportunities and track statuses: Submitted → Reviewed → Verified Hire."
      />

      <Banner tone="sky" title="Referral Points Policy">
        Referral reward points are intentionally disabled pending team PRD alignment. Referrals are tracked strictly for hiring pipeline transparency.
      </Banner>

      {oppInfo && !oppInfo.recruitment_module_available && (
        <Banner tone="amber" title="Opportunities Feed">
          {oppInfo.status_message}
        </Banner>
      )}
      {error && <Banner tone="rose">{error}</Banner>}

      <Card>
        <h3 className="mb-4 text-sm font-semibold text-[#191919]">Submit a Referral</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Select Student" required>
              <Select
                value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                required
              >
                <option value="">Choose a student...</option>
                {students.map((s) => (
                  <option key={s.user_id} value={s.user_id}>
                    {s.full_name}
                  </option>
                ))}
              </Select>
            </Field>
            {oppInfo?.opportunities?.length > 0 ? (
              <Field label="Select Opportunity">
                <Select
                  value={form.opportunity_id}
                  onChange={(e) => {
                    const opp = oppInfo.opportunities.find((o) => o.id === e.target.value);
                    setForm({
                      ...form,
                      opportunity_id: e.target.value,
                      opportunity_title: opp?.title || form.opportunity_title,
                      company_name: opp?.company_name || form.company_name,
                    });
                  }}
                >
                  <option value="">Custom opportunity...</option>
                  {oppInfo.opportunities.map((o) => (
                    <option key={o.id} value={o.id}>{o.title}{o.company_name ? ` (${o.company_name})` : ""}</option>
                  ))}
                </Select>
              </Field>
            ) : (
              <Field label="Opportunity Reference ID (optional)">
                <Input
                  value={form.opportunity_id}
                  onChange={(e) => setForm({ ...form, opportunity_id: e.target.value })}
                  placeholder="e.g., JOB-104"
                />
              </Field>
            )}
            <Field label="Opportunity Title" required>
              <Input
                value={form.opportunity_title}
                onChange={(e) => setForm({ ...form, opportunity_title: e.target.value })}
                placeholder="e.g., Junior Backend Engineer"
                required
              />
            </Field>
            <Field label="Company Name">
              <Input
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="e.g., Acme Labs"
              />
            </Field>
          </div>
          <Field label="Referral Message" required>
            <Textarea
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Explain why this student is a strong fit based on their work and evidence."
              required
            />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>{saving ? "Submitting..." : "Submit Referral"}</Button>
          </div>
        </form>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        {["submitted", "received", ...(activeUser?.role === "recruiter" || activeUser?.role === "admin" ? ["all"] : [])].map((s) => (
          <Button key={s} size="sm" variant={scope === s ? "primary" : "secondary"} onClick={() => setScope(s)}>
            {s === "submitted" ? "Submitted by Me" : s === "received" ? "Received as Student" : "All Referrals"}
          </Button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : referrals.length === 0 ? (
        <EmptyState title="No referrals found" description="Referrals in this view will appear here once submitted." />
      ) : (
        <div className="space-y-3">
          {referrals.map((ref) => {
            const canUpdate =
              ref.professional_id === activeUser.user_id ||
              activeUser.role === "recruiter" ||
              activeUser.role === "admin";
            return (
              <Card key={ref.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-semibold text-[#191919]">{ref.opportunity_title}</h4>
                      <Badge tone={statusTone(ref.status)}>{ref.status}</Badge>
                      {ref.company_name && <Badge tone="slate">{ref.company_name}</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-[#666666]">
                      Student: <span className="text-[#191919]">{ref.student?.full_name || ref.student_id}</span>
                      {" · "}Referred by: <span className="text-[#191919]">{ref.professional?.full_name || ref.professional_id}</span>
                    </p>
                    <p className="mt-2 text-sm text-[#374151]">{ref.message}</p>
                    <p className="mt-2 text-xs text-[#666666]">
                      Submitted {formatDateTime(ref.created_at)} · History entries: {ref.status_history?.length || 0}
                    </p>
                  </div>
                  {canUpdate && ref.status !== "Verified Hire" && (
                    <div className="flex flex-wrap gap-2">
                      {ref.status === "Submitted" && (
                        <Button size="sm" variant="secondary" onClick={() => handleStatusChange(ref.id, "Reviewed")}>
                          Mark Reviewed
                        </Button>
                      )}
                      <Button size="sm" variant="success" onClick={() => handleStatusChange(ref.id, "Verified Hire")}>
                        Mark Verified Hire
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
