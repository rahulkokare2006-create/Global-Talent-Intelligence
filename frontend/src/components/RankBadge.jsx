import { Award } from "lucide-react";

export default function RankBadge({ rank, tier, compact = false }) {
  if (!rank) return null;

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded bg-[#E8F3FF] text-[#0A66C2] ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      } font-medium`}
      title="Credentia Rank is computed strictly from verified skills, projects, experience, and achievements — never from likes or followers."
    >
      <Award className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      <span>
        Credentia Rank #{rank}
        {tier ? ` · ${tier}` : ""}
      </span>
    </div>
  );
}
