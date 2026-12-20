import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Award, CheckCircle2 } from "lucide-react";
import { rankingApi } from "../api/services";
import { useAuth } from "../context/AuthContext";
import { formatSkillLabel } from "../data/skills";
import RankBadge from "../components/RankBadge";

export default function PublicStudentProfilePage() {
  const { studentId } = useParams();
  const {
    currentUser,
    savedCandidateIds,
    toggleSaveCandidate,
    shortlistedCandidateIds,
    toggleShortlistCandidate,
  } = useAuth();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isRecruiter = currentUser.role === "Company" || currentUser.role === "Recruiter";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    rankingApi
      .getUserPoints(studentId)
      .then((res) => {
        if (!cancelled) setDetail(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load student points record.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const isSaved = savedCandidateIds.includes(studentId);
  const isShortlisted = shortlistedCandidateIds.includes(studentId);

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <Link
        to={isRecruiter ? "/company?tab=discover" : "/leaderboard"}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {isRecruiter ? "Back to Discover Students" : "Back to Leaderboard"}
      </Link>

      {loading ? (
        <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-sm text-[#666666]">
          Loading live student points breakdown from Python engine...
        </div>
      ) : error || !detail ? (
        <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-sm text-[#C5221F]">
          {error || "Student record not found."}
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
            <div className="h-20 bg-[#E8F3FF]" />
            <div className="px-6 pb-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-[#0A66C2] text-xl font-bold text-white">
                  {detail.alias.slice(0, 2).toUpperCase()}
                </div>

                {isRecruiter && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSaveCandidate(studentId)}
                      className={`rounded border px-3.5 py-1.5 text-xs font-semibold ${
                        isSaved
                          ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                          : "border-[#D9DDE3] bg-white text-[#191919]"
                      }`}
                    >
                      {isSaved ? "Saved Candidate" : "Save Candidate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleShortlistCandidate(studentId)}
                      className={`rounded border px-3.5 py-1.5 text-xs font-semibold ${
                        isShortlisted
                          ? "border-[#188038] bg-[#E6F4EA] text-[#188038]"
                          : "border-[#0A66C2] bg-[#0A66C2] text-white"
                      }`}
                    >
                      {isShortlisted ? "Shortlisted" : "Shortlist"}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3">
                <h1 className="text-2xl font-bold text-[#191919]">{detail.alias}</h1>
                <p className="mt-0.5 text-sm text-[#666666]">
                  Goal Role: {detail.goal_role} · Board: {detail.board} ({detail.cohort_scope})
                </p>

                <div className="mt-3">
                  <RankBadge
                    rank={detail.rank}
                    points={detail.total_points}
                    tier={detail.rank_label}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">Total Points</div>
                    <div className="text-lg font-bold text-[#0A66C2]">
                      {Number(detail.total_points).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">Overall Rank</div>
                    <div className="text-lg font-bold text-[#191919]">#{detail.rank}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">
                      Verified Skills
                    </div>
                    <div className="text-lg font-bold text-[#188038]">
                      {(detail.skills || []).length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">
                      Avg Confidence
                    </div>
                    <div className="text-lg font-bold text-[#191919]">
                      {detail.average_confidence}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <Award className="h-4 w-4 text-[#0A66C2]" />
                Why Points Were Awarded
              </h2>
              <p className="mt-2 rounded border border-[#D9DDE3] bg-[#E8F3FF] p-3 text-xs text-[#191919]">
                {detail.why}
              </p>

              <div className="mt-3 space-y-2 text-xs">
                {(detail.breakdown || []).map((item, i) => (
                  <div
                    key={`${item.category}-${i}`}
                    className="flex items-start justify-between gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5"
                  >
                    <div>
                      <div className="font-semibold text-[#191919]">
                        {item.skill_name || item.event_type || item.category} ({item.status})
                      </div>
                      <div className="text-[#666666]">{item.reason}</div>
                    </div>
                    <span className="shrink-0 font-bold text-[#0A66C2]">
                      {item.points > 0 ? `+${item.points}` : "0"} pts
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
              <h2 className="text-base font-semibold text-[#191919]">Verified Skills & Evidence</h2>
              <div className="mt-3 space-y-2.5 text-xs">
                {(detail.skills || []).map((sk) => (
                  <div
                    key={sk.skill_name}
                    className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#191919]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                        {formatSkillLabel(sk.skill_name)} (Level {sk.level})
                      </span>
                      <span className="font-bold text-[#0A66C2]">{sk.points} pts</span>
                    </div>
                    <div className="mt-1 text-[#666666]">{sk.why}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
