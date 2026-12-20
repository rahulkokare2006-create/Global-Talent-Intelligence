import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { rankingApi } from "../../api/services";
import { formatSkillLabel } from "../../data/skills";
import RankBadge from "../../components/RankBadge";

export default function RankingPage() {
  const { totalAccumulatedPoints, dynamicOverallRank, backendRankLabel, backendWhySummary } =
    useAuth();

  const [board, setBoard] = useState("student");
  const [skillFilter, setSkillFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [probeReport, setProbeReport] = useState(null);
  const [probeLoading, setProbeLoading] = useState(false);

  async function fetchLeaderboard(nextBoard = board, nextSkill = skillFilter, nextLang = languageFilter) {
    setLoading(true);
    setError(null);
    try {
      const res = await rankingApi.getLeaderboard({
        board: nextBoard,
        skill: nextSkill,
        language: nextLang,
      });
      setItems(res.data?.items || []);
    } catch (err) {
      setError(err.message || "Failed to load leaderboard from Python backend.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchLeaderboard(board, skillFilter, languageFilter);
  }, [board, skillFilter, languageFilter]);

  async function handleRunFairnessProbe() {
    setProbeLoading(true);
    try {
      const res = await rankingApi.runFairnessProbe();
      setProbeReport(res.data);
    } catch (err) {
      setProbeReport({ error: err.message });
    } finally {
      setProbeLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* Personal Ranking + Total Points Summary */}
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#191919]">
              My Ranking & Credentia Leaderboard
            </h1>
            <p className="mt-1 text-xs text-[#666666]">
              Live rankings calculated by Python (`ranking/points.py` & `ranking/service.py`) — never likes, followers, college, or marks.
            </p>
            {backendWhySummary && (
              <p className="mt-1.5 text-xs text-[#188038]">{backendWhySummary}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <RankBadge
              rank={dynamicOverallRank}
              points={totalAccumulatedPoints}
              tier={backendRankLabel}
            />
            <Link
              to="/points"
              className="rounded border border-[#0A66C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
            >
              View Points History →
            </Link>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[
            { id: "student", label: "Student Leaderboard" },
            { id: "professional", label: "Professional Leaderboard" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBoard(tab.id)}
              className={`rounded border px-4 py-2 text-xs font-semibold ${
                board === tab.id
                  ? "border-[#0A66C2] bg-[#0A66C2] text-white"
                  : "border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F3F2EF]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => fetchLeaderboard(board, skillFilter, languageFilter)}
          className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-medium text-[#191919] hover:bg-[#F3F2EF]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Live
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-lg border border-[#D9DDE3] bg-white p-4 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-[#666666]">
            Filter by Skill (Backend Query)
          </label>
          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
          >
            <option value="">All Skills</option>
            <option value="python">Python</option>
            <option value="sql">SQL</option>
            <option value="git">Git</option>
            <option value="react">React</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#666666]">
            Filter by Language (Filter Only — Never Scores)
          </label>
          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
          >
            <option value="">All Languages</option>
            <option value="en">English (en)</option>
            <option value="hi">Hindi (hi)</option>
            <option value="kn">Kannada (kn)</option>
          </select>
        </div>
      </div>

      {/* Leaderboard List */}
      <div className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#666666]">
            Loading live rankings from Python engine...
          </div>
        ) : error ? (
          <div className="p-6 text-center text-sm text-[#C5221F]">
            Backend connection error: {error}
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#666666]">
            No ranked members match the selected filters.
          </div>
        ) : (
          <div className="divide-y divide-[#D9DDE3]">
            {items.map((entry) => (
              <div
                key={entry.user_id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#F8F9FA]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#F3F2EF] text-sm font-bold text-[#191919]">
                    #{entry.rank}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[#191919]">
                        {entry.alias}
                      </h2>
                      <span className="rounded bg-[#F3F2EF] px-2 py-0.5 text-[11px] text-[#666666]">
                        {entry.goal_role}
                      </span>
                      <span className="text-[11px] text-[#666666]">{entry.rank_label}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#666666]">{entry.why}</p>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(entry.skills || []).map((sk) => (
                        <span
                          key={sk.skill_name}
                          className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                        >
                          {formatSkillLabel(sk.skill_name)} · Lvl {sk.level} ({sk.points} pts)
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1 text-sm font-bold text-[#0A66C2]">
                      <Award className="h-4 w-4" />
                      {Number(entry.total_points).toLocaleString()} pts
                    </div>
                    <div className="text-[11px] font-semibold text-[#191919]">
                      Overall Rank #{entry.rank}
                    </div>
                  </div>

                  <Link
                    to={`/students/${entry.user_id}`}
                    className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                  >
                    Points Breakdown
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Fairness Engine Probe */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
              <ShieldCheck className="h-4 w-4 text-[#0A66C2]" />
              Live Fairness & Rule Engine Verification
            </h2>
            <p className="mt-0.5 text-xs text-[#666666]">
              Executes Member 2&apos;s 17 automated PRD v2 fairness, anti-gaming, and blindness probes on `/api/v1/ranking/fairness-probe`.
            </p>
          </div>
          <button
            type="button"
            disabled={probeLoading}
            onClick={handleRunFairnessProbe}
            className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
          >
            {probeLoading ? "Running Probes..." : "Run 17 Fairness Probes"}
          </button>
        </div>

        {probeReport && !probeReport.error && (
          <div className="mt-4 space-y-2">
            <div className="rounded border border-[#188038]/30 bg-[#E6F4EA] px-3 py-2 text-xs font-semibold text-[#188038]">
              Passed: {probeReport.passed_count} / {probeReport.total_checks} probes
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(probeReport.checks || []).map((chk) => (
                <div
                  key={chk.name}
                  className="flex items-start gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 text-xs"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#188038]" />
                  <div>
                    <div className="font-medium text-[#191919]">{chk.name}</div>
                    <div className="text-[11px] text-[#666666]">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {probeReport?.error && (
          <div className="mt-3 text-xs text-[#C5221F]">{probeReport.error}</div>
        )}
      </section>
    </div>
  );
}
