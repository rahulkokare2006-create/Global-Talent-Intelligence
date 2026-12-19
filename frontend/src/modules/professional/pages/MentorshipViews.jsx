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
  Textarea,
  statusTone,
} from "../components/ui";

export function MentorshipRequestsView({ activeUser, notify, onChanged }) {
  const [mentors, setMentors] = useState([]);
  const [items, setItems] = useState([]);
  const [roleView, setRoleView] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reqForm, setReqForm] = useState({ mentor_id: "", topic: "", message: "" });
  const [scheduleDraft, setScheduleDraft] = useState({});
  const [saving, setSaving] = useState(false);

  async function load(view = roleView) {
    setLoading(true);
    setError("");
    try {
      const [mentorRes, listRes] = await Promise.all([
        professionalApi.listMentors(),
        professionalApi.listMentorships(activeUser.user_id, { role_view: view, page_size: 50 }),
      ]);
      setMentors((mentorRes.data || []).filter((m) => m.user_id !== activeUser.user_id));
      setItems(listRes.data?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeUser?.user_id) load(roleView);
  }, [activeUser?.user_id, roleView]);

  async function handleRequest(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await professionalApi.requestMentorship(activeUser.user_id, reqForm);
      notify("Mentorship request submitted.");
      setReqForm({ mentor_id: "", topic: "", message: "" });
      await load(roleView);
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function runAction(fn, okMsg) {
    try {
      const res = await fn();
      const extra = res?.data?.points_skip_reason
        ? ` Note: ${res.data.points_skip_reason}`
        : res?.data?.points_awarded
        ? " (+50 points awarded!)"
        : "";
      notify(`${okMsg}${extra}`);
      await load(roleView);
      onChanged?.();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  const activeItems = items.filter((m) => ["Requested", "Accepted"].includes(m.status) || m.awaiting_student_confirmation);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Mentorship Requests & Active Sessions"
        subtitle="Browse available mentors, request sessions, accept/reject, schedule, complete, and confirm sessions."
      />

      <Banner tone="sky" title="Points Rule">
        Marking a session Completed does <strong>not</strong> award points. Points (50 pts) are awarded only after the student confirms completion, capped at 3 credited sessions per student per UTC month.
      </Banner>
      {error && <Banner tone="rose">{error}</Banner>}

      {/* Student Request Form */}
      <Card>
        <h3 className="mb-3 text-sm font-semibold text-[#191919]">Request Mentorship (Browse Available Mentors)</h3>
        {mentors.length === 0 ? (
          <EmptyState
            title="No other mentors currently available"
            description="Switch to another user account and enable 'Available for Mentoring' on their profile to test requesting mentorship."
          />
        ) : (
          <form onSubmit={handleRequest} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Select Mentor" required>
                <select
                  className="w-full rounded-lg border border-[#D9DDE3] bg-white px-3 py-2 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
                  value={reqForm.mentor_id}
                  onChange={(e) => setReqForm({ ...reqForm, mentor_id: e.target.value })}
                  required
                >
                  <option value="">Choose an available mentor...</option>
                  {mentors.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name} — {m.headline || m.company || "Mentor"} ({m.total_points} pts)
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Mentorship Topic" required>
                <Input
                  value={reqForm.topic}
                  onChange={(e) => setReqForm({ ...reqForm, topic: e.target.value })}
                  placeholder="e.g., System Design Review & API Trade-offs"
                  required
                />
              </Field>
            </div>
            <Field label="Request Message">
              <Textarea
                rows={2}
                value={reqForm.message}
                onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                placeholder="Share your goals or questions for the session."
              />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>{saving ? "Sending..." : "Send Mentorship Request"}</Button>
            </div>
          </form>
        )}
      </Card>

      <div className="flex flex-wrap gap-2">
        {[
          ["all", "All My Mentorships"],
          ["mentor", "As Mentor"],
          ["student", "As Student"],
        ].map(([val, label]) => (
          <Button key={val} size="sm" variant={roleView === val ? "primary" : "secondary"} onClick={() => setRoleView(val)}>
            {label}
          </Button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : activeItems.length === 0 ? (
        <EmptyState title="No active mentorship requests" description="Pending, accepted, and awaiting-confirmation sessions appear here." />
      ) : (
        <div className="space-y-4">
          {activeItems.map((m) => {
            const isMentor = m.mentor_id === activeUser.user_id;
            const isStudent = m.student_id === activeUser.user_id;
            const draft = scheduleDraft[m.id] || { scheduled_at: "", session_link: "" };
            return (
              <Card key={m.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-semibold text-[#191919]">{m.topic}</h4>
                      <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                      {m.awaiting_student_confirmation && (
                        <Badge tone="amber">Awaiting Student Confirmation</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#666666]">
                      Mentor: <span className="text-[#191919]">{m.mentor?.full_name}</span>
                      {" · "}Student: <span className="text-[#191919]">{m.student?.full_name}</span>
                    </p>
                    {m.message && <p className="mt-2 text-sm text-[#374151]">{m.message}</p>}
                    {m.scheduled_at && (
                      <p className="mt-2 text-xs text-[#0A66C2]">
                        Scheduled: {formatDateTime(m.scheduled_at)}
                        {m.session_link && (
                          <a href={m.session_link} target="_blank" rel="noreferrer" className="ml-2 underline">
                            Join Link ↗
                          </a>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {isMentor && m.status === "Requested" && (
                      <>
                        <Button size="sm" variant="success" onClick={() => runAction(() => professionalApi.acceptMentorship(activeUser.user_id, m.id), "Request accepted.")}>
                          Accept
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => runAction(() => professionalApi.rejectMentorship(activeUser.user_id, m.id, { mentor_notes: "Unable to accept at this time." }), "Request rejected.")}>
                          Reject
                        </Button>
                      </>
                    )}
                    {isMentor && m.status === "Accepted" && (
                      <Button size="sm" variant="primary" onClick={() => runAction(() => professionalApi.completeMentorship(activeUser.user_id, m.id, { mentor_notes: "Completed via dashboard." }), "Marked Completed. Awaiting student confirmation.")}>
                        Mark Completed (0 pts yet)
                      </Button>
                    )}
                    {isStudent && m.awaiting_student_confirmation && (
                      <Button size="sm" variant="success" onClick={() => runAction(() => professionalApi.confirmMentorship(activeUser.user_id, m.id, { student_feedback: "Confirmed via dashboard." }), "Session confirmed!")}>
                        Confirm Completion
                      </Button>
                    )}
                    {(isStudent || isMentor) && ["Requested", "Accepted"].includes(m.status) && (
                      <Button size="sm" variant="danger" onClick={() => runAction(() => professionalApi.cancelMentorship(activeUser.user_id, m.id), "Mentorship cancelled.")}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>

                {isMentor && m.status === "Accepted" && (
                  <div className="mt-4 grid gap-3 border-t border-[#D9DDE3] pt-4 md:grid-cols-3">
                    <Input
                      type="datetime-local"
                      value={draft.scheduled_at}
                      onChange={(e) => setScheduleDraft({ ...scheduleDraft, [m.id]: { ...draft, scheduled_at: e.target.value } })}
                    />
                    <Input
                      type="url"
                      placeholder="Session link (https://...)"
                      value={draft.session_link}
                      onChange={(e) => setScheduleDraft({ ...scheduleDraft, [m.id]: { ...draft, session_link: e.target.value } })}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!draft.scheduled_at}
                      onClick={() =>
                        runAction(
                          () =>
                            professionalApi.scheduleMentorship(activeUser.user_id, m.id, {
                              scheduled_at: new Date(draft.scheduled_at).toISOString(),
                              session_link: draft.session_link.trim() || null,
                            }),
                          "Session scheduled."
                        )
                      }
                    >
                      Save Schedule
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MentorshipHistoryView({ activeUser }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeUser?.user_id) return;
    setLoading(true);
    professionalApi
      .listMentorships(activeUser.user_id, { role_view: "all", page_size: 50 })
      .then((res) => setItems(res.data?.items || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeUser?.user_id]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Mentorship History"
        subtitle="Complete audit log of all mentorship requests, confirmations, and point award outcomes."
      />
      {error && <Banner tone="rose">{error}</Banner>}
      {loading ? (
        <LoadingState />
      ) : items.length === 0 ? (
        <EmptyState title="No mentorship history yet" description="Requests and completed sessions will appear here." />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Topic</th>
                <th className="px-4 py-3">Mentor</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Points</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {items.map((m) => (
                <tr key={m.id} className="hover:bg-[#F3F2EF]">
                  <td className="px-4 py-3 font-medium text-[#191919]">{m.topic}</td>
                  <td className="px-4 py-3 text-[#374151]">{m.mentor?.full_name}</td>
                  <td className="px-4 py-3 text-[#374151]">{m.student?.full_name}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {m.points_awarded ? (
                      <Badge tone="emerald">+50 pts</Badge>
                    ) : m.points_skip_reason ? (
                      <span className="text-[#B7791F]">{m.points_skip_reason}</span>
                    ) : m.awaiting_student_confirmation ? (
                      <span className="text-[#B7791F]">Pending confirm</span>
                    ) : (
                      <span className="text-[#666666]">0 pts</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{formatDateTime(m.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
