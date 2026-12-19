import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  ClipboardCheck,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import {
  ASSESSMENT_CATALOG,
  ASSESSMENT_CATEGORIES,
  ASSESSMENT_QUESTIONS,
  PREVIOUS_ASSESSMENTS,
} from "../../data/assessments";
import { SKILL_LEVEL_LABELS } from "../../data/users";

const ASSESSMENT_TYPES = [
  "Multiple-choice questions",
  "Adaptive questions",
  "Practical coding challenges",
  "Debugging challenges",
  "Open-ended questions",
  "Explanation-based questions",
];

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function AssessmentPage() {
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(PREVIOUS_ASSESSMENTS);

  useEffect(() => {
    if (!activeAssessment || result) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAssessment, result]);

  function startAssessment(item) {
    setActiveAssessment(item);
    setQuestionIndex(0);
    setAnswers({});
    setSecondsLeft(item.durationMinutes * 60);
    setResult(null);
  }

  function handleSubmitAssessment() {
    const questions =
      ASSESSMENT_QUESTIONS[activeAssessment.id] || ASSESSMENT_QUESTIONS["asmt-sql-01"];

    let answeredCount = 0;
    let mcqCorrect = 0;
    let mcqTotal = 0;

    questions.forEach((q) => {
      const val = answers[q.id];
      if (q.options) {
        mcqTotal += 1;
        if (val !== undefined) answeredCount += 1;
        if (val === q.correctIndex) mcqCorrect += 1;
      } else if (typeof val === "string" && val.trim().length >= 12) {
        answeredCount += 1;
      }
    });

    let computedLevel = 2;
    if (answeredCount === questions.length && mcqCorrect === mcqTotal) {
      computedLevel = 3;
    } else if (answeredCount <= 1) {
      computedLevel = 1;
    }

    const levelLabel = SKILL_LEVEL_LABELS[computedLevel];
    const generatedResult = {
      assessmentTitle: activeAssessment.title,
      skillName: activeAssessment.targetSkill,
      level: computedLevel,
      levelLabel,
      evidence: `Completed ${answeredCount}/${questions.length} assessment tasks (${mcqCorrect}/${mcqTotal} objective checks accurate) in ${activeAssessment.type}.`,
      strengths: [
        "Structured reasoning on core concepts",
        answeredCount >= 3
          ? "Complete coverage across practical & explanation prompts"
          : "Accurate handling of foundational multiple-choice items",
      ],
      weakAreas:
        computedLevel < 3
          ? [
              "Include concrete edge-case reasoning in debugging & open-ended answers",
              "Review composite index ordering and failure-mode trade-offs",
            ]
          : ["Practice Level 4 multi-service concurrency under strict latency constraints"],
      confidenceLabel:
        answeredCount >= 3
          ? "High Evidence Confidence (Simulated Demo Evaluation)"
          : "Low-to-Moderate Confidence (Incomplete Written Responses — Demo)",
      improvements: [
        `Target ${activeAssessment.targetSkill} Level ${Math.min(4, computedLevel + 1)} through verified project evidence.`,
        "Submit a documented repository or architectural post-mortem to reinforce written prompts.",
      ],
    };

    setResult(generatedResult);
    setHistory((prev) => [
      {
        id: `hist-${Date.now()}`,
        title: activeAssessment.title,
        date: "Today",
        level: computedLevel,
        levelLabel,
        confidence: generatedResult.confidenceLabel,
        score: computedLevel === 3 ? "84 / 100 (Demo)" : computedLevel === 2 ? "68 / 100 (Demo)" : "45 / 100 (Demo)",
      },
      ...prev,
    ]);
  }

  const filteredCatalog =
    selectedCategory === "All Categories"
      ? ASSESSMENT_CATALOG
      : ASSESSMENT_CATALOG.filter((a) => a.category === selectedCategory);

  // ACTIVE ASSESSMENT INTERFACE OR RESULT VIEW
  if (activeAssessment) {
    const questions =
      ASSESSMENT_QUESTIONS[activeAssessment.id] || ASSESSMENT_QUESTIONS["asmt-sql-01"];
    const currentQuestion = questions[questionIndex];
    const progressPct = Math.round(((questionIndex + 1) / questions.length) * 100);

    return (
      <div className="mx-auto max-w-[900px] px-4 py-6">
        <button
          type="button"
          onClick={() => {
            setActiveAssessment(null);
            setResult(null);
          }}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Assessment Dashboard
        </button>

        {result ? (
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D9DDE3] pb-4">
              <div>
                <span className="inline-block rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
                  Mock Assessment Result
                </span>
                <h1 className="mt-2 text-xl font-bold text-[#191919]">
                  {result.assessmentTitle}
                </h1>
                <p className="mt-0.5 text-xs text-[#666666]">
                  Skill Evaluated: {result.skillName}
                </p>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] px-4 py-3 text-right">
                <div className="text-xs text-[#666666]">Assigned Skill Level (0–4)</div>
                <div className="text-xl font-bold text-[#0A66C2]">
                  Level {result.level} · {result.levelLabel}
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
                  Evidence Behind Result
                </h2>
                <p className="mt-1.5 text-sm text-[#191919]">{result.evidence}</p>
                <div className="mt-3 text-xs font-medium text-[#188038]">
                  Confidence: {result.confidenceLabel}
                </div>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
                  Strengths
                </h2>
                <ul className="mt-1.5 space-y-1.5 text-xs text-[#191919]">
                  {result.strengths.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#188038]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
                  Weak Areas
                </h2>
                <ul className="mt-1.5 space-y-1.5 text-xs text-[#666666]">
                  {result.weakAreas.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B7791F]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
                  Recommended Improvements
                </h2>
                <ul className="mt-1.5 space-y-1.5 text-xs text-[#191919]">
                  {result.improvements.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveAssessment(null);
                  setResult(null);
                }}
                className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                Return to Assessments
              </button>
              <Link
                to="/roadmap"
                className="rounded border border-[#D9DDE3] bg-white px-4 py-2 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
              >
                View Career Roadmap
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            {/* Header + Timer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
              <div>
                <h1 className="text-lg font-semibold text-[#191919]">{activeAssessment.title}</h1>
                <p className="text-xs text-[#666666]">
                  Question {questionIndex + 1} of {questions.length} · Format: {currentQuestion.format}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-1.5 text-xs font-semibold text-[#191919]">
                <Clock className="h-4 w-4 text-[#0A66C2]" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-[#666666]">
                <span>Progress</span>
                <span>{progressPct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-sm bg-[#E4E6EB]">
                <div
                  className="h-1.5 rounded-sm bg-[#0A66C2]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Question Area */}
            <div className="mt-5 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#0A66C2]">
                {currentQuestion.format}
              </div>
              <p className="whitespace-pre-line text-sm font-medium text-[#191919]">
                {currentQuestion.prompt}
              </p>
            </div>

            {/* Answer Area */}
            <div className="mt-4">
              {currentQuestion.options ? (
                <div className="space-y-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const checked = answers[currentQuestion.id] === idx;
                    return (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm ${
                          checked
                            ? "border-[#0A66C2] bg-[#E8F3FF] text-[#191919]"
                            : "border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F8F9FA]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={currentQuestion.id}
                          checked={checked}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                          }
                          className="text-[#0A66C2]"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#666666]">
                    Your Response / Code
                  </label>
                  <textarea
                    rows={6}
                    value={answers[currentQuestion.id] || ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [currentQuestion.id]: e.target.value,
                      }))
                    }
                    placeholder={currentQuestion.placeholder}
                    className="mt-1.5 w-full rounded-md border border-[#D9DDE3] bg-white p-3 font-mono text-xs text-[#191919] focus:border-[#0A66C2] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div className="mt-6 flex items-center justify-between border-t border-[#D9DDE3] pt-4">
              <button
                type="button"
                disabled={questionIndex === 0}
                onClick={() => setQuestionIndex((prev) => Math.max(0, prev - 1))}
                className="rounded border border-[#D9DDE3] bg-white px-4 py-2 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF] disabled:opacity-40"
              >
                Previous
              </button>

              <div className="flex items-center gap-2">
                {questionIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1))
                    }
                    className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitAssessment}
                    className="rounded bg-[#188038] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  >
                    Submit Assessment
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ASSESSMENT DASHBOARD VIEW
  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="text-xl font-semibold text-[#191919]">Skill Assessment Center</h1>
          <p className="mt-1 text-xs text-[#666666]">
            Earn Level 0–4 verification through practical coding, debugging, adaptive, and explanation-based tasks.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2">
            <span className="text-[#666666]">Completed: </span>
            <strong className="text-[#191919]">{history.length}</strong>
          </div>
          <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2">
            <span className="text-[#666666]">Progress: </span>
            <strong className="text-[#0A66C2]">4 of 5 Core Skills Verified</strong>
          </div>
        </div>
      </div>

      {/* Supported Assessment Formats */}
      <div className="mt-4 rounded-lg border border-[#D9DDE3] bg-white p-4">
        <div className="text-xs font-semibold text-[#191919]">
          Assessment Formats Used on Credentia
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {ASSESSMENT_TYPES.map((type) => (
            <span
              key={type}
              className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-2.5 py-1 text-xs text-[#666666]"
            >
              {type}
            </span>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="mt-4 flex flex-wrap gap-2">
        {ASSESSMENT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded border px-3 py-1.5 text-xs font-medium ${
              selectedCategory === cat
                ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Available Assessments */}
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredCatalog.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-lg border border-[#D9DDE3] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="rounded bg-[#E8F3FF] px-2 py-0.5 font-medium text-[#0A66C2]">
                    {item.category}
                  </span>
                  <span className="text-[#666666]">{item.difficulty}</span>
                </div>
                <h2 className="mt-2.5 text-base font-semibold text-[#191919]">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666666]">{item.description}</p>
                <div className="mt-3 space-y-1 text-xs text-[#666666]">
                  <div>Format: {item.type}</div>
                  <div>
                    Duration: {item.durationMinutes} mins · {item.questionCount} tasks
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startAssessment(item)}
                className="mt-4 w-full rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                Start Assessment
              </button>
            </div>
          ))}
        </div>

        {/* Previous Assessment History */}
        <aside className="rounded-lg border border-[#D9DDE3] bg-white p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#191919]">
            <ClipboardCheck className="h-4 w-4 text-[#0A66C2]" />
            Previous Assessment History
          </h2>
          <div className="mt-3 divide-y divide-[#F3F2EF]">
            {history.map((item) => (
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
