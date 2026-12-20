import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Briefcase, Calendar, CheckCircle2, MapPin, Search, XCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { recruitmentService } from "../../api/services";
import { formatSkillLabel } from "../../data/skills";

export function computeSkillMatch(job, userSkills) {
  const verifiedSet = new Set((userSkills || []).filter((s) => s.verified).map((s) => s.name));
  const reqs = (job.requiredSkills || job.required_skills || []).map((r) => r.skill_name || r);
  const matching = reqs.filter((skill) => verifiedSet.has(skill));
  const missing = reqs.filter((skill) => !verifiedSet.has(skill));
  const pct = reqs.length > 0 ? Math.round((matching.length / reqs.length) * 100) : 100;
  return { matching, missing, pct };
}

export default function RecruitmentPage() {
  const { savedJobIds, toggleSaveJob, searchQuery } = useAuth();

  const [tab, setTab] = useState("browse");
  const [keyword, setKeyword] = useState(searchQuery || "");
  const [locationQuery, setLocationQuery] = useState("");
  const [workTypeFilter, setWorkTypeFilter] = useState("All");

  const [jobs, setJobs] = useState([]);
  const [myApps, setMyApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [applyingJob, setApplyingJob] = useState(null);
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadJobsAndApps() {
    setLoading(true);
    setError("");
    try {
      const [jobsRes, appsRes] = await Promise.all([
        recruitmentService.listJobs(),
        recruitmentService.listMyApplications(),
      ]);
      setJobs(jobsRes?.data || []);
      setMyApps(appsRes?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load jobs.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobsAndApps();
  }, []);

  async function handleApplySubmit(e) {
    e.preventDefault();
    if (!applyingJob) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await recruitmentService.applyToJob(applyingJob.job_id, coverNote);
      setNotice(
        `Applied to ${applyingJob.title} (${res.data?.match_score ?? 0}% verified skill match).`
      );
      setApplyingJob(null);
      setCoverNote("");
      await loadJobsAndApps();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInterviewResponse(applicationId, action) {
    setError("");
    try {
      await recruitmentService.respondInterview(
        applicationId,
        action,
        action === "accept" ? "Confirmed availability for the scheduled slot." : "Unable to attend this slot."
      );
      setNotice(`Interview invitation ${action}ed.`);
      await loadJobsAndApps();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredJobs = jobs.filter((job) => {
    const q = keyword.trim().toLowerCase();
    const reqNames = (job.required_skills || []).map((s) => (s.skill_name || s).toLowerCase());
    if (
      q &&
      !job.title.toLowerCase().includes(q) &&
      !(job.company_name || "").toLowerCase().includes(q) &&
      !reqNames.some((s) => s.includes(q))
    ) {
      return false;
    }
    const loc = locationQuery.trim().toLowerCase();
    if (loc && !(job.location || "").toLowerCase().includes(loc)) return false;
    if (workTypeFilter !== "All" && job.work_type !== workTypeFilter) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* Header */}
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[#191919]">
              Jobs Matched to Your Verified Skills
            </h1>
            <p className="mt-0.5 text-xs text-[#666666]">
              AI matches your verified Credentia skills against live company openings.
            </p>
          </div>
          <div className="text-xs text-[#666666]">
            Saved: <strong className="text-[#191919]">{savedJobIds.length}</strong> · Applied:{" "}
            <strong className="text-[#188038]">{myApps.length}</strong>
          </div>
        </div>

        <div className="mt-4 flex gap-2 border-b border-[#D9DDE3]">
          <button
            type="button"
            onClick={() => setTab("browse")}
            className={`border-b-2 px-4 py-2 text-xs font-semibold ${
              tab === "browse"
                ? "border-[#0A66C2] text-[#0A66C2]"
                : "border-transparent text-[#666666]"
            }`}
          >
            Browse Jobs ({filteredJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("applications")}
            className={`border-b-2 px-4 py-2 text-xs font-semibold ${
              tab === "applications"
                ? "border-[#0A66C2] text-[#0A66C2]"
                : "border-transparent text-[#666666]"
            }`}
          >
            My Applications & Interviews ({myApps.length})
          </button>
        </div>

        {tab === "browse" && (
          <div className="mt-4 grid gap-2.5 md:grid-cols-[1fr_220px_160px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search job title, company, or skill..."
                className="w-full rounded border border-[#D9DDE3] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs focus:border-[#0A66C2] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="Location..."
                className="w-full rounded border border-[#D9DDE3] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs focus:border-[#0A66C2] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={workTypeFilter}
              onChange={(e) => setWorkTypeFilter(e.target.value)}
              className="rounded border border-[#D9DDE3] px-3 py-2 text-xs text-[#191919]"
            >
              <option value="All">All Work Types</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>
          </div>
        )}
      </div>

      {notice && (
        <div className="rounded-lg border border-[#BCE2C6] bg-[#E6F4EA] px-4 py-2.5 text-xs font-medium text-[#188038]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      {tab === "browse" && (
        <>
          {applyingJob && (
            <form
              onSubmit={handleApplySubmit}
              className="rounded-lg border border-[#0A66C2] bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#191919]">
                  Apply to {applyingJob.title} at {applyingJob.company_name}
                </h2>
                <button
                  type="button"
                  onClick={() => setApplyingJob(null)}
                  className="text-xs text-[#666666] hover:underline"
                >
                  Cancel
                </button>
              </div>
              <textarea
                rows={3}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Briefly highlight your verified projects or relevant experience..."
                className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                {submitting ? "Submitting..." : "Submit Blind Application"}
              </button>
            </form>
          )}

          {loading ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-xs text-[#666666]">
              Loading live job openings...
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-xs text-[#666666]">
              No matching published jobs found.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredJobs.map((job) => {
                const isSaved = savedJobIds.includes(job.job_id);
                const appliedStatus = job.my_application_status;
                return (
                  <div
                    key={job.job_id}
                    className="flex flex-col justify-between rounded-lg border border-[#D9DDE3] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link
                            to={`/jobs/${job.job_id}`}
                            className="text-sm font-bold text-[#191919] hover:text-[#0A66C2] hover:underline"
                          >
                            {job.title}
                          </Link>
                          <p className="mt-0.5 text-xs font-medium text-[#666666]">
                            {job.company_name} · {job.location} ({job.work_type})
                          </p>
                          <p className="mt-0.5 text-xs text-[#666666]">
                            {job.salary_range || "Competitive"} · {job.min_experience_years}+ yrs exp
                          </p>
                        </div>
                        <span className="shrink-0 rounded bg-[#E6F4EA] px-2 py-1 text-xs font-bold text-[#188038]">
                          {job.match_percentage ?? 0}% Match
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs text-[#191919] line-clamp-2">{job.description}</p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {(job.required_skills || []).map((req) => (
                          <span
                            key={req.skill_name || req}
                            className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                          >
                            {formatSkillLabel(req.skill_name || req)} (L{req.min_level || 2}+)
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F2EF] pt-3">
                      {appliedStatus ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#E6F4EA] px-3 py-1.5 text-xs font-semibold text-[#188038]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {appliedStatus.replace(/_/g, " ")}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setApplyingJob(job);
                            setCoverNote("");
                          }}
                          className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                        >
                          <Briefcase className="h-3.5 w-3.5" />
                          Apply Now
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSaveJob(job.job_id)}
                        className={`inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium ${
                          isSaved
                            ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                            : "border-[#D9DDE3] bg-white text-[#666666]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {isSaved ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "applications" && (
        <div className="space-y-3">
          {myApps.length === 0 ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-xs text-[#666666]">
              You haven’t applied to any jobs yet.
            </div>
          ) : (
            myApps.map((app) => (
              <div key={app.application_id} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[#191919]">{app.job_title}</h3>
                      <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-bold text-[#0A66C2]">
                        {app.match_score}% Match
                      </span>
                      <span className="rounded border border-[#D9DDE3] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#191919]">
                        {app.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      {app.company_name} · {app.location}
                    </p>
                    {app.recruiter_feedback && (
                      <p className="mt-2 rounded bg-[#F8FAFC] p-2.5 text-xs text-[#191919]">
                        <strong>Recruiter Feedback:</strong> {app.recruiter_feedback}
                      </p>
                    )}
                    {app.interview_datetime && (
                      <div className="mt-2 rounded border border-[#BCE2C6] bg-[#E6F4EA] p-3 text-xs text-[#1E3A25]">
                        <div className="flex items-center gap-1.5 font-semibold text-[#188038]">
                          <Calendar className="h-3.5 w-3.5" />
                          Interview Invitation: {app.interview_datetime} ({app.interview_mode})
                        </div>
                        {app.interview_location_or_link && (
                          <div className="mt-1">Link / Location: {app.interview_location_or_link}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {app.status === "interview_invited" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleInterviewResponse(app.application_id, "accept")}
                        className="inline-flex items-center gap-1 rounded bg-[#188038] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Accept Interview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInterviewResponse(app.application_id, "decline")}
                        className="inline-flex items-center gap-1 rounded border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
