import { Award, Calendar, CheckCircle2, Clock, Info, RefreshCw, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import RankBadge from "../components/RankBadge";

export default function PointsHistoryPage() {
  const {
    backendPointsDetail,
    backendRankingLoading,
    backendRankingError,
    refreshBackendRanking,
    totalAccumulatedPoints,
    dynamicOverallRank,
    backendRankLabel,
    backendWhySummary,
    pointsThisMonth,
    pointsTransactions,
  } = useAuth();

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* Summary Header */}
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191919]">
              <Award className="h-5 w-5 text-[#0A66C2]" />
              Points History & Breakdown (Live Python Engine)
            </h1>
            <p className="mt-1 text-xs text-[#666666]">
              Calculated directly by `ranking/points.py`. Only verified achievements award points; pending uploads and posts earn 0.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RankBadge
              rank={dynamicOverallRank}
              points={totalAccumulatedPoints}
              tier={backendRankLabel}
            />
            <button
              type="button"
              onClick={() => refreshBackendRanking()}
              className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-medium text-[#191919] hover:bg-[#F3F2EF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {backendRankingLoading ? (
          <div className="mt-4 text-xs text-[#666666]">Loading points breakdown from FastAPI...</div>
        ) : backendRankingError ? (
          <div className="mt-4 rounded border border-[#FCE8E6] bg-[#FCE8E6]/40 p-3 text-xs text-[#C5221F]">
            {backendRankingError}
          </div>
        ) : (
          <>
            {backendWhySummary && (
              <div className="mt-4 rounded border border-[#D9DDE3] bg-[#E8F3FF] px-3.5 py-2.5 text-xs text-[#191919]">
                <strong>Why these points:</strong> {backendWhySummary}
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <div className="text-xs text-[#666666]">Total Accumulated Points</div>
                <div className="mt-1 text-2xl font-bold text-[#0A66C2]">
                  {Number(totalAccumulatedPoints).toLocaleString()}
                </div>
                <div className="mt-0.5 text-[11px] text-[#666666]">
                  Avg confidence: {backendPointsDetail?.average_confidence ?? 0}
                </div>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <div className="text-xs text-[#666666]">Overall Student Ranking</div>
                <div className="mt-1 text-2xl font-bold text-[#191919]">
                  {dynamicOverallRank ? `#${dynamicOverallRank}` : "—"}
                </div>
                <div className="mt-0.5 text-[11px] text-[#666666]">
                  {backendRankLabel || "Within the cohort"}
                </div>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <div className="flex items-center gap-1 text-xs text-[#666666]">
                  <Calendar className="h-3.5 w-3.5 text-[#188038]" />
                  Points Earned This Month
                </div>
                <div className="mt-1 text-2xl font-bold text-[#188038]">
                  +{pointsThisMonth.toLocaleString()}
                </div>
                <div className="mt-0.5 text-[11px] text-[#666666]">December 2026 verified</div>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <div className="text-xs text-[#666666]">Excluded 0-Point Items</div>
                <div className="mt-1 text-2xl font-bold text-[#B7791F]">
                  {backendPointsDetail?.excluded_zero_count ?? 0}
                </div>
                <div className="mt-0.5 text-[11px] text-[#666666]">Pending / unverified / uploads</div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Category Breakdown */}
      {backendPointsDetail && (
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
            <TrendingUp className="h-4 w-4 text-[#0A66C2]" />
            Points Breakdown by Engine Category
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            {[
              { label: "Verified Skill Points (P1)", value: backendPointsDetail.skill_points },
              { label: "Verified Evidence (P2)", value: backendPointsDetail.evidence_points },
              { label: "Growth Bonus (P3)", value: backendPointsDetail.growth_points },
              { label: "Professional Points (P5)", value: backendPointsDetail.professional_points },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3.5 py-3 text-xs"
              >
                <span className="font-medium text-[#191919]">{row.label}</span>
                <span className="font-bold text-[#0A66C2]">{row.value} pts</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Transaction Ledger Table */}
      <section className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9DDE3] px-5 py-4">
          <h2 className="text-base font-semibold text-[#191919]">
            Points Transaction & Skill Ledger
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#666666]">
            <Info className="h-3.5 w-3.5 text-[#0A66C2]" />
            Direct output from `/api/v1/ranking/points/{'{user_id}'}`
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[#666666]">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Skill / Event</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 text-right font-semibold">Points</th>
                <th className="px-4 py-3 font-semibold">Explanation (Why)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F2EF]">
              {pointsTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[#666666]">
                    No ledger items available.
                  </td>
                </tr>
              ) : (
                pointsTransactions.map((tx, idx) => (
                  <tr key={`${tx.category}-${tx.skill_name || "item"}-${idx}`} className="hover:bg-[#F8F9FA]">
                    <td className="px-4 py-3 font-medium capitalize text-[#191919]">
                      {tx.category}
                    </td>
                    <td className="px-4 py-3 text-[#191919]">
                      {tx.skill_name || tx.event_type || "General"}
                    </td>
                    <td className="px-4 py-3">
                      {tx.points > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#E6F4EA] px-2 py-0.5 font-semibold text-[#188038]">
                          <CheckCircle2 className="h-3 w-3" />
                          {tx.status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-[#FEF7E0] px-2 py-0.5 font-semibold text-[#B7791F]">
                          <Clock className="h-3 w-3" />
                          {tx.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#666666]">{tx.event_date || "—"}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#0A66C2]">
                      {tx.points > 0 ? `+${tx.points}` : "0"}
                    </td>
                    <td className="px-4 py-3 text-[#666666]">{tx.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
