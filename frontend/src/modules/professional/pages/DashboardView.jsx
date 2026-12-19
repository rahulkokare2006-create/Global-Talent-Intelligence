import { useEffect, useState } from "react";
import { formatDateTime, professionalApi } from "../api";
import { Badge, Banner, Button, Card, EmptyState, LoadingState, ProgressBar, SectionHeader, StatCard } from "../components/ui";

export default function DashboardView({ activeUser, navigate, refreshKey }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeUser?.user_id) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    professionalApi
      .getDashboard(activeUser.user_id)
      .then((res) => {
        if (!cancelled) setData(res.data);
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
  }, [activeUser?.user_id, refreshKey]);

  if (loading) return <LoadingState label="Loading professional dashboard..." />;
  if (error) {
    return (
      <Banner tone="rose" title="Failed to load dashboard">
        {error}
      </Banner>
    );
  }
  if (!data) return null;

  const { profile_summary: profile, profile_completion: completion, mentorship_stats: ms, referral_stats: rs, counts } = data;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Professional Dashboard"
        subtitle={`Welcome back, ${data.user?.full_name || activeUser.full_name}. Manage your profile, mentor students, and track referrals.`}
        action={
          <>
            <Button variant="secondary" onClick={() => navigate("profile")}>
              View Public Profile
            </Button>
            <Button onClick={() => navigate("edit-profile")}>
              {data.has_profile ? "Edit Profile" : "Create Profile"}
            </Button>
          </>
        }
      />

      {!data.has_profile && (
        <Banner tone="amber" title="Complete your professional profile">
          You have not created a professional profile yet. Set up your headline, role, expertise, and mentoring availability so students can discover you.
        </Banner>
      )}

      {/* Top stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Profile Completion"
          value={`${completion.percentage}%`}
          sublabel={`${completion.completed_count} of ${completion.total_checks} sections complete`}
          accent="text-indigo-300"
        />
        <StatCard
          label="Total Points"
          value={data.total_points}
          sublabel="50 pts per confirmed mentorship"
          accent="text-emerald-300"
        />
        <StatCard
          label="Pending Mentorship Requests"
          value={ms.pending_requests}
          sublabel={`${ms.accepted_sessions} accepted · ${ms.confirmed_sessions} confirmed`}
          accent="text-amber-300"
        />
        <StatCard
          label="Referrals Submitted"
          value={rs.total}
          sublabel={`${rs.reviewed} reviewed · ${rs.verified_hires} verified hires`}
          accent="text-sky-300"
        />
      </div>

      {/* Summary & Completion */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {profile?.profile_photo_url ? (
                <img
                  src={profile.profile_photo_url}
                  alt={profile.full_name}
                  className="h-14 w-14 rounded-xl border border-slate-700 object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-lg font-bold text-indigo-300">
                  {(data.user?.full_name || "P").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {profile?.full_name || data.user?.full_name}
                </h3>
                <p className="text-sm text-slate-300">
                  {profile?.headline || "Add a professional headline to stand out"}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge tone="indigo">{data.user?.role}</Badge>
                  {profile?.available_for_mentoring ? (
                    <Badge tone="emerald">Available for Mentoring</Badge>
                  ) : (
                    <Badge tone="slate">Mentoring Paused</Badge>
                  )}
                  {profile?.location && <Badge tone="slate">{profile.location}</Badge>}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">Profile completion progress</span>
              <span className="font-semibold text-indigo-300">{completion.percentage}%</span>
            </div>
            <ProgressBar value={completion.percentage} />
            {completion.missing_items.length > 0 && (
              <p className="text-xs text-slate-400">
                Next to add: {completion.missing_items.slice(0, 4).join(", ")}
                {completion.missing_items.length > 4 ? ` (+${completion.missing_items.length - 4} more)` : ""}
              </p>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-3">
            {[
              ["Experience", counts.experiences, "experience"],
              ["Education", counts.educations, "education"],
              ["Certifications", counts.certifications, "certifications"],
              ["Self-Reported Skills", counts.self_reported_skills, "skills"],
              ["Portfolio Projects", counts.portfolio_projects, "portfolio"],
              ["Resumes", counts.resumes, "resumes"],
            ].map(([label, val, target]) => (
              <button
                key={label}
                type="button"
                onClick={() => navigate(target)}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-left transition hover:border-indigo-500/40"
              >
                <p className="text-xs text-slate-400">{label}</p>
                <p className="mt-1 text-lg font-semibold text-white">{val}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Quick Actions</h3>
          </div>
          <div className="space-y-2">
            {[
              ["Browse Verified Students", "students"],
              ["Manage Mentorship Requests", "mentorship-requests"],
              ["Submit Student Referral", "referrals"],
              ["View Points Ledger", "points"],
              ["Global Leaderboard", "leaderboard"],
            ].map(([label, target]) => (
              <button
                key={target}
                type="button"
                onClick={() => navigate(target)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
              >
                <span>{label}</span>
                <span className="text-xs text-indigo-400">Open →</span>
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400">
            <p className="font-medium text-slate-200">Reward Policy</p>
            <p className="mt-1">
              50 pts awarded only after student confirms a completed mentorship (max 3 credited sessions/student/month). Referral points are disabled pending PRD alignment.
            </p>
          </div>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <h3 className="mb-3 text-sm font-semibold text-white">Recent Activities</h3>
        {data.recent_activities.length === 0 ? (
          <EmptyState
            title="No recent activity yet"
            description="Your referrals, mentorship sessions, and point awards will appear here as they happen."
          />
        ) : (
          <div className="divide-y divide-slate-800">
            {data.recent_activities.map((item, idx) => (
              <div key={`${item.type}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={item.type === "points" ? "emerald" : item.type === "referral" ? "sky" : "indigo"}>
                      {item.type}
                    </Badge>
                    <span className="font-medium text-slate-100">{item.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
                </div>
                <span className="text-xs text-slate-500">{formatDateTime(item.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
