import { CheckCircle2, AlertCircle } from "lucide-react";
import { SKILL_LEVEL_LABELS } from "../data/users";

export default function SkillBadge({ skill }) {
  const levelLabel = SKILL_LEVEL_LABELS[skill.verifiedLevel] || "No evidence";

  return (
    <div
      className={`rounded-md border p-3.5 ${
        skill.verified
          ? "border-[#D9DDE3] bg-white"
          : "border-dashed border-[#D9DDE3] bg-[#F8F9FA]"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#191919]">{skill.name}</span>
            {skill.verified ? (
              <span className="inline-flex items-center gap-1 rounded bg-[#E8F3FF] px-2 py-0.5 text-xs font-medium text-[#0A66C2]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                Verified · Level {skill.verifiedLevel} ({levelLabel})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-[#FEF7E0] px-2 py-0.5 text-xs font-medium text-[#B7791F]">
                <AlertCircle className="h-3.5 w-3.5" />
                Unverified Claim (Level 0 — No evidence)
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#666666]">{skill.evidence}</p>
        </div>

        <div className="text-right text-xs text-[#666666]">
          <div>
            Claimed: <span className="font-medium text-[#191919]">Lvl {skill.claimedLevel}</span>
          </div>
          <div>
            Verified:{" "}
            <span
              className={`font-semibold ${
                skill.verified ? "text-[#188038]" : "text-[#B7791F]"
              }`}
            >
              Lvl {skill.verifiedLevel}
            </span>
          </div>
        </div>
      </div>

      {/* 4-segment skill level bar */}
      <div className="mt-2.5 flex items-center gap-1.5" aria-label={`Verified level ${skill.verifiedLevel} of 4`}>
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-1.5 flex-1 rounded-sm ${
              step <= skill.verifiedLevel ? "bg-[#0A66C2]" : "bg-[#E4E6EB]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
