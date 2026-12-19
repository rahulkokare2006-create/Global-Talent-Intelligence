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
          accent="text-[#0A66C2]"
        />
        <StatCard
          label="Total Points"
          value={data.total_points}
          sublabel="50 pts per confirmed mentorship"
          accent="text-[#188038]"
        />
        <StatCard
          label="Pending Mentorship Requests"
          value={ms.pending_requests}
          sublabel={`${ms.accepted_sessions} accepted · ${ms.confirmed_sessions} confirmed`}
          accent="text-[#B7791F]"
        />
        <StatCard
          label="Referrals Submitted"
          value={rs.total}
          sublabel={`${rs.reviewed} reviewed · ${rs.verified_hires} verified hires`}
          accent="text-[#0A66C2]"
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
                  className="h-14 w-14 rounded-xl border border-[#D9DDE3] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#0A66C2]/25 bg-[#E8F3FF] text-lg font-bold text-[#0A66C2]">
                  {(data.user?.full_name || "P").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-[#191919]">
                  {profile?.full_name || data.user?.full_name}
                </h3>
                <p className="text-sm text-[#374151]">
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
              <span className="font-medium text-[#374151]">Profile completion progress</span>
              <span className="font-semibold text-[#0A66C2]">{completion.percentage}%</span>
            </div>
            <ProgressBar value={completion.percentage} />
            {completion.missing_items.length > 0 && (
              <p className="text-xs text-[#666666]">
                Next to add: {completion.missing_items.slice(0, 4).join(", ")}
                {completion.missing_items.length > 4 ? ` (+${completion.missing_items.length - 4} more)` : ""}
              </p>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#D9DDE3] pt-4 sm:grid-cols-3">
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
                className="rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-left transition hover:border-[#0A66C2]/30"
              >
                <p className="text-xs text-[#666666]">{label}</p>
                <p className="mt-1 text-lg font-semibold text-[#191919]">{val}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#191919]">Quick Actions</h3>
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
                className="flex w-full items-center justify-between rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] px-3.5 py-2.5 text-sm text-[#191919] transition hover:border-[#0A66C2]/60 hover:text-[#191919]"
              >
                <span>{label}</span>
                <span className="text-xs text-[#0A66C2]">Open →</span>
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs text-[#666666]">
            <p className="font-medium text-[#191919]">Reward Policy</p>
            <p className="mt-1">
              50 pts awarded only after student confirms a completed mentorship (max 3 credited sessions/student/month). Referral points are disabled pending PRD alignment.
            </p>
          </div>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <h3 className="mb-3 text-sm font-semibold text-[#191919]">Recent Activities</h3>
        {data.recent_activities.length === 0 ? (
          <EmptyState
            title="No recent activity yet"
            description="Your referrals, mentorship sessions, and point awards will appear here as they happen."
          />
        ) : (
          <div className="divide-y divide-[#D9DDE3]">
            {data.recent_activities.map((item, idx) => (
              <div key={`${item.type}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={item.type === "points" ? "emerald" : item.type === "referral" ? "sky" : "indigo"}>
                      {item.type}
                    </Badge>
                    <span className="font-medium text-[#191919]">{item.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#666666]">{item.detail}</p>
                </div>
                <span className="text-xs text-[#666666]">{formatDateTime(item.timestamp)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
