import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bookmark, CheckCircle2, MapPin, XCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { JOBS_LIST } from "../data/jobs";
import { STUDENT_PROFILE } from "../data/users";
import { computeSkillMatch } from "../modules/recruitment/RecruitmentPage";

export default function JobDetailPage() {
  const { jobId } = useParams();
  const {
    currentUser,
    savedJobIds,
    toggleSaveJob,
    appliedJobIds,
    applyToJob,
  } = useAuth();

  const job = JOBS_LIST.find((j) => j.id === jobId) || JOBS_LIST[0];
  const activeSkills = currentUser.skills || STUDENT_PROFILE.skills;
  const { matching, missing, pct } = computeSkillMatch(job, activeSkills);

  const isSaved = savedJobIds.includes(job.id);
  const isApplied = appliedJobIds.includes(job.id);

  return (
    <div className="mx-auto max-w-[960px] px-4 py-6">
      <Link
        to="/jobs"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Jobs
      </Link>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          {/* Job Header */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-[#D9DDE3] text-base font-bold text-white"
                  style={{ backgroundColor: job.companyColor }}
                >
                  {job.companyInitials}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-[#191919]">{job.title}</h1>
                  <div className="mt-0.5 text-sm font-medium text-[#191919]">{job.company}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#666666]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                    <span>· {job.experience}</span>
                    <span>· {job.jobType}</span>
                    <span>· {job.salary}</span>
                  </div>
                </div>
              </div>

              <span className="rounded bg-[#E8F3FF] px-3 py-1 text-xs font-semibold text-[#0A66C2]">
                {pct}% Skill Match
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#F3F2EF] pt-4">
              <button
                type="button"
                disabled={isApplied}
                onClick={() => applyToJob(job.id)}
                className="rounded bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182] disabled:bg-[#188038]"
              >
                {isApplied ? "Application Submitted" : "Apply with Verified Profile"}
              </button>

              <button
                type="button"
                onClick={() => toggleSaveJob(job.id)}
                className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-4 py-2 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
              >
                <Bookmark className="h-3.5 w-3.5" />
                {isSaved ? "Saved" : "Save Job"}
              </button>
            </div>
          </div>

          {/* Description & Responsibilities */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <h2 className="text-base font-semibold text-[#191919]">Job Description</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#191919]">{job.description}</p>

            <h3 className="mt-5 text-sm font-semibold text-[#191919]">Responsibilities</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#191919]">
              {job.responsibilities.map((resp) => (
                <li key={resp}>{resp}</li>
              ))}
            </ul>

            <h3 className="mt-5 text-sm font-semibold text-[#191919]">Required Skills</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.requiredSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-2.5 py-1 text-xs font-medium text-[#191919]"
                >
                  {sk}
                </span>
              ))}
            </div>

            <h3 className="mt-5 text-sm font-semibold text-[#191919]">Preferred Skills</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.preferredSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs text-[#666666]"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* SKILL MATCH BREAKDOWN SIDEBAR */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <h2 className="text-sm font-semibold text-[#191919]">Your Skill Alignment</h2>

            <div className="mt-3">
              <div className="text-xs font-semibold text-[#188038]">
                Matching Skills ({matching.length})
              </div>
              <ul className="mt-2 space-y-1.5 text-xs">
                {matching.length === 0 ? (
                  <li className="text-[#666666]">No verified matching skills yet.</li>
                ) : (
                  matching.map((sk) => (
                    <li key={sk} className="flex items-center gap-2 text-[#191919]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#188038]" />
                      <span>{sk}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="mt-4 border-t border-[#F3F2EF] pt-3">
              <div className="text-xs font-semibold text-[#B7791F]">
                Missing Skills ({missing.length})
              </div>
              <ul className="mt-2 space-y-1.5 text-xs">
                {missing.length === 0 ? (
                  <li className="text-[#188038]">You meet all required skills!</li>
                ) : (
                  missing.map((sk) => (
                    <li key={sk} className="flex items-center gap-2 text-[#666666]">
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-[#B7791F]" />
                      <span>{sk}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            {missing.length > 0 && (
              <div className="mt-4 border-t border-[#F3F2EF] pt-3 space-y-2">
                <Link
                  to="/assessments"
                  className="block rounded bg-[#0A66C2] px-3 py-2 text-center text-xs font-semibold text-white hover:bg-[#004182]"
                >
                  Verify Missing Skill
                </Link>
                <Link
                  to="/roadmap"
                  className="block rounded border border-[#D9DDE3] bg-white px-3 py-2 text-center text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
                >
                  View Career Roadmap
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
