import { Award } from "lucide-react";

/**
 * Displays BOTH Total Accumulated Points and Overall Ranking together.
 * Never renders ranking without total points.
 */
export default function RankBadge({ rank, points, tier, compact = false }) {
  if (!rank && points === undefined) return null;

  const formattedPoints =
    typeof points === "number" ? points.toLocaleString() : points || "0";

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 rounded bg-[#E8F3FF] text-[#0A66C2] ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      } font-semibold`}
      title="Credentia Rank is determined strictly by total verified accumulated points."
    >
      <Award className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      <span>TOTAL POINTS: {formattedPoints}</span>
      {rank && <span>· OVERALL RANK: #{rank}</span>}
      {tier && !compact && <span className="font-medium">· {tier}</span>}
    </div>
  );
}
