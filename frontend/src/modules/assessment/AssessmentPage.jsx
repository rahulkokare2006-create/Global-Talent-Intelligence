import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ClipboardCheck, Code2, ShieldAlert } from "lucide-react";
import { rankingApi } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import { PREVIOUS_ASSESSMENTS } from "../../data/assessments";
import { formatSkillLabel } from "../../data/skills";

export default function AssessmentPage() {
  const { studentProfile, refreshBackendRanking } = useAuth();
  const [mode, setMode] = useState("hub"); // hub | adaptive | challenge

  // Live Python Challenges
  const [challenges, setChallenges] = useState([]);
  const [challengesLoading, setChallengesLoading] = useState(true);
  const [challengesError, setChallengesError] = useState(null);

  // Adaptive Rasch Session state
  const [adaptiveSkill, setAdaptiveSkill] = useState("python");
  const [adaptiveSession, setAdaptiveSession] = useState(null);
  const [currentItem, setCurrentItem] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [pastedFlag, setPastedFlag] = useState(false);
  const [adaptiveSummary, setAdaptiveSummary] = useState(null);
  const [adaptiveScoreResult, setAdaptiveScoreResult] = useState(null);
  const [adaptivePointsSummary, setAdaptivePointsSummary] = useState(null);
  const [adaptiveLoading, setAdaptiveLoading] = useState(false);
  const [adaptiveError, setAdaptiveError] = useState(null);
  const itemStartTimeRef = useRef(Date.now());

  // Challenge Evaluation state
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [sourceCode, setSourceCode] = useState("");
  const [predictedOutput, setPredictedOutput] = useState("");
  const [explanation, setExplanation] = useState("");
  const [challengeResult, setChallengeResult] = useState(null);
  const [challengeEvalLoading, setChallengeEvalLoading] = useState(false);
  const [challengeEvalError, setChallengeEvalError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setChallengesLoading(true);
    rankingApi
      .listChallenges()
      .then((res) => {
        if (!cancelled) setChallenges(res.data || []);
      })
      .catch((err) => {
        if (!cancelled) setChallengesError(err.message || "Failed to load coding challenges.");
      })
      .finally(() => {
        if (!cancelled) setChallengesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleStartAdaptive() {
    setAdaptiveLoading(true);
    setAdaptiveError(null);
    setAdaptiveSummary(null);
    setAdaptiveScoreResult(null);
    setAdaptivePointsSummary(null);
    setSelectedOption(null);
    setPastedFlag(false);
    try {
      const res = await rankingApi.startAdaptiveSession({
        user_id: studentProfile.user_id,
        skill: adaptiveSkill,
      });
      setAdaptiveSession(res.data.session);
      setCurrentItem(res.data.next_item);
      itemStartTimeRef.current = Date.now();
      setMode("adaptive");
    } catch (err) {
      setAdaptiveError(err.message || "Could not start adaptive session.");
    } finally {
      setAdaptiveLoading(false);
    }
  }

  async function handleSubmitAdaptiveAnswer() {
    if (selectedOption === null || !currentItem || !adaptiveSession) return;
    setAdaptiveLoading(true);
    setAdaptiveError(null);
    const elapsedSec = Math.max(0.5, (Date.now() - itemStartTimeRef.current) / 1000);
    try {
      const res = await rankingApi.submitAdaptiveAnswer({
        session: adaptiveSession,
        item_id: currentItem.item_id,
        selected_index: selectedOption,
        response_time_sec: Number(elapsedSec.toFixed(2)),
        pasted: pastedFlag,
      });
      const updatedSession = res.data.session;
      setAdaptiveSession(updatedSession);
      setSelectedOption(null);
      setPastedFlag(false);

      if (updatedSession.complete) {
        setCurrentItem(null);
        setAdaptiveSummary(res.data.summary);
        setAdaptiveScoreResult(res.data.score_result || null);
        setAdaptivePointsSummary(res.data.points_summary || null);
        refreshBackendRanking(studentProfile.user_id);
      } else {
        setCurrentItem(res.data.next_item || null);
        itemStartTimeRef.current = Date.now();
      }
    } catch (err) {
      setAdaptiveError(err.message || "Failed to submit adaptive answer.");
    } finally {
      setAdaptiveLoading(false);
    }
  }

  function handleOpenChallenge(ch) {
    setActiveChallenge(ch);
    setSourceCode(ch.starter_code || "");
    setPredictedOutput("");
    setExplanation("");
    setChallengeResult(null);
    setChallengeEvalError(null);
    setMode("challenge");
  }

  async function handleEvaluateChallenge(e) {
    e.preventDefault();
    if (!activeChallenge) return;
    setChallengeEvalLoading(true);
    setChallengeEvalError(null);
    try {
      const res = await rankingApi.evaluateChallenge({
        challenge_id: activeChallenge.challenge_id,
        user_id: studentProfile.user_id,
        source_code: sourceCode,
        predicted_output: predictedOutput.trim() ? predictedOutput : null,
        explanation: explanation.trim() ? explanation : null,
      });
      setChallengeResult(res.data);
      refreshBackendRanking(studentProfile.user_id);
    } catch (err) {
      setChallengeEvalError(err.message || "Challenge evaluation failed.");
    } finally {
      setChallengeEvalLoading(false);
    }
  }

  // ADAPTIVE RASCH RUNNER VIEW
  if (mode === "adaptive") {
    const answeredCount = adaptiveSession?.answered?.length ?? 0;

    return (
      <div className="mx-auto max-w-[880px] px-4 py-6">
        <button
          type="button"
          onClick={() => setMode("hub")}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Skill Assessment Center
        </button>

        {adaptiveSummary ? (
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
              <div>
                <span className="rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
                  Adaptive Rasch Engine Result (Live Python)
                </span>
                <h1 className="mt-2 text-xl font-bold text-[#191919]">
                  {formatSkillLabel(adaptiveSummary.skill)} ({adaptiveSummary.skill})
                </h1>
              </div>
              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-4 py-2.5 text-right">
                <div className="text-xs text-[#666666]">
                  {adaptiveScoreResult ? `Verified Level ${adaptiveScoreResult.level}` : "Adaptive Score"}
                </div>
                <div className="text-xl font-bold text-[#0A66C2]">
                  {Math.round((adaptiveSummary.adaptive_score || 0) * 100)}% ({adaptiveSummary.correct_count}/
                  {adaptiveSummary.items_answered} correct)
                </div>
              </div>
            </div>

            {adaptiveScoreResult && (
              <div className="rounded border border-[#D9DDE3] bg-[#E8F3FF] p-3.5 text-xs space-y-1">
                <div>
                  <strong>Status:</strong> {adaptiveScoreResult.status} ·{" "}
                  <strong>Confidence:</strong> {adaptiveScoreResult.confidence} ·{" "}
                  <strong>Plausible Range:</strong> [{adaptiveScoreResult.plausible_range?.join(", ")}]
                </div>
                <div className="text-[#191919]">{adaptiveScoreResult.why}</div>
              </div>
            )}

            {adaptivePointsSummary && (
              <div className="rounded border border-[#188038]/30 bg-[#E6F4EA] p-3 text-xs text-[#191919]">
                <strong>Updated Backend Ranking:</strong> TOTAL POINTS:{" "}
                <strong>{Number(adaptivePointsSummary.total_points).toLocaleString()}</strong> ·{" "}
                <strong>{adaptivePointsSummary.rank_label}</strong>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5">
                <div className="font-semibold text-[#191919]">Timing & Paste Signals (Rule V10)</div>
                <div className="mt-1 text-[#666666]">
                  Fast responses (&lt;3s):{" "}
                  <strong className="text-[#191919]">
                    {(adaptiveSummary.response_times_sec || []).filter((t) => t < 3).length} /{" "}
                    {adaptiveSummary.items_answered}
                  </strong>
                </div>
                <div className="mt-0.5 text-[#666666]">
                  Pasted flags:{" "}
                  <strong className="text-[#0A66C2]">
                    {(adaptiveSummary.pasted_flags || []).filter(Boolean).length}
                  </strong>{" "}
                  (down-weights confidence without accusation)
                </div>
              </div>

              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5">
                <div className="font-semibold text-[#191919]">Rasch Psychometrics</div>
                <div className="mt-1 text-[#666666]">
                  Items Answered: {adaptiveSummary.items_answered} · Theta: {adaptiveSummary.theta} (SE{" "}
                  {adaptiveSummary.standard_error})
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode("hub")}
              className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Return to Assessments
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-3">
              <div>
                <h1 className="text-lg font-semibold text-[#191919]">
                  Adaptive Rasch Assessment ({formatSkillLabel(adaptiveSkill)})
                </h1>
                <p className="text-xs text-[#666666]">
                  Theta: {adaptiveSession?.theta ?? 0} · Items answered: {answeredCount}
                </p>
              </div>
              <span className="rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-medium text-[#0A66C2]">
                Live Engine (V1 + V10)
              </span>
            </div>

            {adaptiveError && (
              <div className="rounded border border-[#FCE8E6] bg-[#FCE8E6]/40 p-3 text-xs text-[#C5221F]">
                {adaptiveError}
              </div>
            )}

            {currentItem && (
              <>
                <div
                  className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-4 text-sm font-medium text-[#191919]"
                  onCopy={() => setPastedFlag(true)}
                >
                  {currentItem.prompt}
                </div>

                <div className="space-y-2">
                  {(currentItem.options || []).map((opt, idx) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-3 rounded border px-3.5 py-2.5 text-sm ${
                        selectedOption === idx
                          ? "border-[#0A66C2] bg-[#E8F3FF]"
                          : "border-[#D9DDE3] bg-white hover:bg-[#F8F9FA]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="adaptive-opt"
                        checked={selectedOption === idx}
                        onChange={() => setSelectedOption(idx)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#D9DDE3] pt-4">
                  <span className="text-[11px] text-[#666666]">
                    Fairness Rule V10: Rapid/pasted responses lower confidence rather than accusing.
                  </span>
                  <button
                    type="button"
                    disabled={selectedOption === null || adaptiveLoading}
                    onClick={handleSubmitAdaptiveAnswer}
                    className="rounded bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
                  >
                    {adaptiveLoading ? "Scoring..." : "Submit Answer"}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // PRACTICAL CODING CHALLENGE RUNNER VIEW
  if (mode === "challenge" && activeChallenge) {
    return (
      <div className="mx-auto max-w-[920px] px-4 py-6">
        <button
          type="button"
          onClick={() => setMode("hub")}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Skill Assessment Center
        </button>

        <form onSubmit={handleEvaluateChallenge} className="rounded-lg border border-[#D9DDE3] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9DDE3] pb-3">
            <div>
              <h1 className="text-lg font-semibold text-[#191919]">{activeChallenge.title}</h1>
              <p className="text-xs text-[#666666]">
                Skill: {formatSkillLabel(activeChallenge.skill)} ({activeChallenge.skill}) · Runs{" "}
                {activeChallenge.hidden_test_count} hidden tests in restricted Python sandbox (Engines V2 + V3)
              </p>
            </div>
            <span className="rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
              {activeChallenge.kind}
            </span>
          </div>

          <p className="text-sm text-[#191919]">{activeChallenge.prompt}</p>

          <div>
            <label className="block text-xs font-semibold text-[#191919]">Python Solution Code</label>
            <textarea
              rows={8}
              required
              value={sourceCode}
              onChange={(e) => setSourceCode(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 font-mono text-xs text-[#191919] focus:border-[#0A66C2] focus:bg-white focus:outline-none"
            />
          </div>

          {activeChallenge.understanding_prompt && (
            <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-4 space-y-3">
              <div className="text-xs font-semibold text-[#191919]">
                V3 Understanding Check: {activeChallenge.understanding_prompt.question}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={predictedOutput}
                  onChange={(e) => setPredictedOutput(e.target.value)}
                  placeholder="Predicted output (e.g. [2, 1, 5])"
                  className="rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs"
                />
                <input
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Explain loop, return value, and edge cases..."
                  className="rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
          )}

          {challengeEvalError && (
            <div className="rounded border border-[#FCE8E6] bg-[#FCE8E6]/40 p-3 text-xs text-[#C5221F]">
              {challengeEvalError}
            </div>
          )}

          <button
            type="submit"
            disabled={challengeEvalLoading}
            className="rounded bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
          >
            {challengeEvalLoading ? "Running Hidden Tests..." : "Run Hidden Tests & Evaluate"}
          </button>

          {challengeResult && (
            <div className="mt-4 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#191919]">
                  Hidden Tests Passed: {challengeResult.passed} / {challengeResult.total}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 font-semibold ${
                    challengeResult.passed === challengeResult.total && !challengeResult.blocked
                      ? "bg-[#E6F4EA] text-[#188038]"
                      : "bg-[#FEF7E0] text-[#B7791F]"
                  }`}
                >
                  {challengeResult.passed === challengeResult.total && !challengeResult.blocked ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {challengeResult.blocked
                    ? "Blocked by Sandbox"
                    : challengeResult.passed === challengeResult.total
                      ? "All Hidden Tests Passed"
                      : "Needs Revision"}
                </span>
              </div>

              {challengeResult.error && (
                <div className="text-[#C5221F]">Sandbox / Runtime: {challengeResult.error}</div>
              )}

              {challengeResult.understanding_check && (
                <div className="rounded border border-[#D9DDE3] bg-white p-2.5 text-[#191919]">
                  <strong>V3 Understanding Check: </strong>
                  <span
                    className={
                      challengeResult.understanding_check.understanding_passed
                        ? "font-semibold text-[#188038]"
                        : "font-semibold text-[#B7791F]"
                    }
                  >
                    {challengeResult.understanding_check.understanding_passed ? "Passed" : "Needs Review"}
                  </span>{" "}
                  — {challengeResult.understanding_check.why}
                </div>
              )}

              {challengeResult.score_result && (
                <div className="rounded border border-[#D9DDE3] bg-white p-2.5 text-[#191919]">
                  <strong>Skill Evaluation:</strong> Level {challengeResult.score_result.level} (
                  {challengeResult.score_result.status} · Confidence:{" "}
                  {challengeResult.score_result.confidence}) — {challengeResult.score_result.why}
                </div>
              )}

              {challengeResult.points_summary && (
                <div className="rounded border border-[#188038]/30 bg-[#E6F4EA] p-2.5 text-[#191919]">
                  <strong>Updated Backend Ranking:</strong> TOTAL POINTS:{" "}
                  <strong>{Number(challengeResult.points_summary.total_points).toLocaleString()}</strong> ·{" "}
                  <strong>{challengeResult.points_summary.rank_label}</strong>
                </div>
              )}
            </div>
          )}
        </form>
      </div>
    );
  }

  // ASSESSMENT HUB VIEW
  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="text-xl font-semibold text-[#191919]">
            Skill Assessment Center (Connected to Python AI Engines)
          </h1>
          <p className="mt-1 text-xs text-[#666666]">
            Run live Rasch Adaptive Tests (`V1 + V10`) and Practical Coding Challenges with 5 hidden sandbox tests (`V2 + V3`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={adaptiveSkill}
            onChange={(e) => setAdaptiveSkill(e.target.value)}
            className="rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs text-[#191919]"
          >
            <option value="python">Adaptive Track: {formatSkillLabel("python")}</option>
            <option value="sql">Adaptive Track: {formatSkillLabel("sql")}</option>
            <option value="javascript">Adaptive Track: {formatSkillLabel("javascript")}</option>
            <option value="algorithms">Adaptive Track: {formatSkillLabel("algorithms")}</option>
          </select>
          <button
            type="button"
            disabled={adaptiveLoading}
            onClick={handleStartAdaptive}
            className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            {adaptiveLoading ? "Starting..." : "Start Adaptive Rasch Test"}
          </button>
        </div>
      </div>

      {adaptiveError && (
        <div className="rounded border border-[#FCE8E6] bg-[#FCE8E6]/40 p-3 text-xs text-[#C5221F]">
          {adaptiveError}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Live Practical Coding Challenges */}
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
            <Code2 className="h-4 w-4 text-[#0A66C2]" />
            Practical Coding Challenges (5 Hidden Sandbox Tests)
          </h2>

          {challengesLoading ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-6 text-xs text-[#666666]">
              Loading challenges from `/api/v1/ranking/challenges`...
            </div>
          ) : challengesError ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-6 text-xs text-[#C5221F]">
              {challengesError}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {challenges.map((ch) => (
                <div
                  key={ch.challenge_id}
                  className="flex flex-col justify-between rounded-lg border border-[#D9DDE3] bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="rounded bg-[#E8F3FF] px-2 py-0.5 font-medium text-[#0A66C2]">
                        {formatSkillLabel(ch.skill)}
                      </span>
                      <span className="text-[#666666]">{ch.kind}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-semibold text-[#191919]">{ch.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#666666]">{ch.prompt}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenChallenge(ch)}
                    className="mt-4 w-full rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Open Coding Challenge
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Previous Assessment History */}
        <aside className="rounded-lg border border-[#D9DDE3] bg-white p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#191919]">
            <ClipboardCheck className="h-4 w-4 text-[#0A66C2]" />
            Previous Assessment History
          </h2>
          <div className="mt-3 divide-y divide-[#F3F2EF]">
            {PREVIOUS_ASSESSMENTS.map((item) => (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                <div className="text-xs font-semibold text-[#191919]">{item.title}</div>
                <div className="mt-0.5 text-[11px] text-[#666666]">
                  {item.date} · Score: {item.score}
                </div>
                <div className="mt-1 inline-block rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                  Level {item.level} ({item.levelLabel})
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
