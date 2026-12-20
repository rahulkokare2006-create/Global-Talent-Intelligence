import { useEffect, useState } from "react";
import { formatDateTime, professionalApi } from "../api";
import { rankingApi } from "../../../api/services";
import { Badge, Banner, Button, Card, EmptyState, LoadingState, SectionHeader, StatCard } from "../components/ui";

export function PointsView({ activeUser }) {
  const [data, setData] = useState(null);
  const [rankingPoints, setRankingPoints] = useState(null);
  const [cohortItems, setCohortItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeUser?.user_id) return;
    setLoading(true);
    Promise.all([
      professionalApi.getPoints(activeUser.user_id, { page_size: 50 }),
      rankingApi.getUserPoints(activeUser.user_id).catch(() => ({ data: null })),
      rankingApi.getLeaderboard({ board: "professional", pageSize: 20 }).catch(() => ({ data: { items: [] } })),
    ])
      .then(([profRes, rankRes, lbRes]) => {
        setData(profRes.data);
        setRankingPoints(rankRes?.data || null);
        setCohortItems(lbRes?.data?.items || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeUser?.user_id]);

  if (loading) return <LoadingState label="Loading points ledger..." />;
  if (error) return <Banner tone="rose">{error}</Banner>;
  if (!data) return null;

  const txItems = data.transactions?.items || [];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Professional Points"
        subtitle="Immutable database-backed point transactions awarded exclusively for student-confirmed mentorship sessions."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Cohort Points"
          value={rankingPoints ? Number(rankingPoints.total_points).toLocaleString() : data.total_points}
          sublabel={rankingPoints?.rank_label || "Professional Cohort"}
          accent="text-[#188038]"
        />
        <StatCard label="Confirmed Mentorship Sessions" value={data.confirmed_mentorship_sessions} accent="text-[#0A66C2]" />
        <StatCard label="Credited Sessions" value={data.credited_sessions} sublabel="Max 3/student/month" accent="text-[#0A66C2]" />
      </div>

      <Banner tone="sky" title="Active Reward Rules">
        {data.rule.points_per_confirmed_mentorship} points per student-confirmed mentorship session · Cap:{" "}
        {data.rule.max_credited_sessions_per_student_per_month} credited sessions per student per UTC month · Duplicate credits prevented by DB constraint.
      </Banner>

      {rankingPoints && (
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#191919]">
                Member 2 Ranking Engine Summary (Professional Cohort)
              </h3>
              <p className="mt-0.5 text-xs text-[#666666]">{rankingPoints.why}</p>
            </div>
            <Badge tone="indigo">
              TOTAL POINTS: {Number(rankingPoints.total_points).toLocaleString()} · {rankingPoints.rank_label}
            </Badge>
          </div>
        </Card>
      )}

      {txItems.length === 0 ? (
        <EmptyState
          title="No point transactions yet"
          description="Complete a mentorship session and have the student confirm it to earn your first 50 points."
        />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Points</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3">Awarded At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {txItems.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#F3F2EF]">
                  <td className="px-4 py-3"><Badge tone="emerald">+{tx.points}</Badge></td>
                  <td className="px-4 py-3 text-[#191919]">{tx.reason}</td>
                  <td className="px-4 py-3 text-[#374151]">{tx.student_name || tx.student_id}</td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{tx.credit_month}</td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{formatDateTime(tx.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {cohortItems.length > 0 && (
        <div className="space-y-3">
          <SectionHeader
            title="Professional Cohort Ranking (Member 2 Engine)"
            subtitle="Separate from student rankings — computed by `/api/v1/ranking/leaderboard?board=professional`."
          />
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Alias</th>
                  <th className="px-4 py-3">Goal Role</th>
                  <th className="px-4 py-3">Total Points</th>
                  <th className="px-4 py-3">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DDE3]">
                {cohortItems.map((c) => (
                  <tr key={c.user_id} className="hover:bg-[#F3F2EF]">
                    <td className="px-4 py-3"><Badge tone="indigo">#{c.rank}</Badge></td>
                    <td className="px-4 py-3 font-medium text-[#191919]">{c.alias}</td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{c.goal_role}</td>
                    <td className="px-4 py-3 font-semibold text-[#0A66C2]">{Number(c.total_points).toLocaleString()} pts</td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{c.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}

export function LeaderboardView({ navigate, onViewProfile }) {
  const [items, setItems] = useState([]);
  const [cohortItems, setCohortItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      professionalApi.getLeaderboard({ page_size: 50 }),
      rankingApi.getLeaderboard({ board: "professional", pageSize: 20 }).catch(() => ({ data: { items: [] } })),
    ])
      .then(([profRes, rankRes]) => {
        setItems(profRes.data?.items || []);
        setCohortItems(rankRes.data?.items || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Global Professional Leaderboard"
        subtitle="Live SQL-aggregated rankings based strictly on student-confirmed mentorship sessions and credited points."
      />
      {error && <Banner tone="rose">{error}</Banner>}
      {loading ? (
        <LoadingState label="Calculating leaderboard..." />
      ) : items.length === 0 ? (
        <EmptyState
          title="Leaderboard is empty"
          description="No mentorship sessions have been confirmed by students yet. Once confirmed, mentors appear here automatically."
        />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Professional</th>
                <th className="px-4 py-3">Total Points</th>
                <th className="px-4 py-3">Confirmed Sessions</th>
                <th className="px-4 py-3">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {items.map((row) => (
                <tr key={row.professional_id} className="hover:bg-[#F3F2EF]">
                  <td className="px-4 py-3">
                    <Badge tone={row.rank === 1 ? "emerald" : row.rank <= 3 ? "indigo" : "slate"}>
                      #{row.rank}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#191919]">{row.full_name}</p>
                    <p className="text-xs text-[#666666]">
                      {[row.current_designation, row.company].filter(Boolean).join(" at ") || row.headline || "Mentor"}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#188038]">{row.total_points}</td>
                  <td className="px-4 py-3 text-[#191919]">{row.confirmed_mentorship_sessions}</td>
                  <td className="px-4 py-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        onViewProfile(row.professional_id);
                        navigate("public-profile");
                      }}
                    >
                      View Profile →
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {cohortItems.length > 0 && (
        <div className="space-y-3">
          <SectionHeader
            title="Professional Cohort Ranking (Member 2 Engine)"
            subtitle="Separate from student rankings — computed by `/api/v1/ranking/leaderboard?board=professional`."
          />
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Alias</th>
                  <th className="px-4 py-3">Goal Role</th>
                  <th className="px-4 py-3">Total Points</th>
                  <th className="px-4 py-3">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DDE3]">
                {cohortItems.map((c) => (
                  <tr key={c.user_id} className="hover:bg-[#F3F2EF]">
                    <td className="px-4 py-3"><Badge tone="indigo">#{c.rank}</Badge></td>
                    <td className="px-4 py-3 font-medium text-[#191919]">{c.alias}</td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{c.goal_role}</td>
                    <td className="px-4 py-3 font-semibold text-[#0A66C2]">{Number(c.total_points).toLocaleString()} pts</td>
                    <td className="px-4 py-3 text-xs text-[#666666]">{c.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}
