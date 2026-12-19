import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Briefcase, MapPin, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { JOBS_LIST } from "../../data/jobs";
import { STUDENT_PROFILE } from "../../data/users";

export function computeSkillMatch(job, userSkills) {
  const verifiedSet = new Set(
    (userSkills || []).filter((s) => s.verified).map((s) => s.name)
  );
  const matching = job.requiredSkills.filter((skill) => verifiedSet.has(skill));
  const missing = job.requiredSkills.filter((skill) => !verifiedSet.has(skill));
  const pct =
    job.requiredSkills.length > 0
      ? Math.round((matching.length / job.requiredSkills.length) * 100)
      : 100;
  return { matching, missing, pct };
}

export default function RecruitmentPage() {
  const {
    currentUser,
    savedJobIds,
    toggleSaveJob,
    appliedJobIds,
    applyToJob,
    searchQuery,
  } = useAuth();

  const [keyword, setKeyword] = useState(searchQuery || "");
  const [locationQuery, setLocationQuery] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("All");
  const [experienceFilter, setExperienceFilter] = useState("All");
  const [skillFilter, setSkillFilter] = useState("All");
  const [salaryFilter, setSalaryFilter] = useState("All");

  const activeSkills = currentUser.skills || STUDENT_PROFILE.skills;

  const allSkills = [
    "All",
    ...Array.from(new Set(JOBS_LIST.flatMap((j) => j.requiredSkills))),
  ];

  const filteredJobs = JOBS_LIST.filter((job) => {
    const q = keyword.trim().toLowerCase();
    if (
      q &&
      !job.title.toLowerCase().includes(q) &&
      !job.company.toLowerCase().includes(q) &&
      !job.requiredSkills.some((s) => s.toLowerCase().includes(q))
    ) {
      return false;
    }
    const loc = locationQuery.trim().toLowerCase();
    if (loc && !job.location.toLowerCase().includes(loc)) return false;
    if (jobTypeFilter !== "All" && job.jobType !== jobTypeFilter) return false;
    if (experienceFilter !== "All" && job.experienceBucket !== experienceFilter) return false;
    if (skillFilter !== "All" && !job.requiredSkills.includes(skillFilter)) return false;
    if (salaryFilter === "Internship / Stipend" && !job.salary.includes("/ month")) return false;
    if (salaryFilter === "₹10–20 LPA" && (!job.salary.includes("LPA") || job.salary.includes("32"))) return false;
    if (salaryFilter === "₹20+ LPA" && !job.salary.includes("32")) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6">
      {/* Naukri-inspired Search Header */}
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[#191919]">
              Jobs Matched to Your Verified Skills
            </h1>
            <p className="mt-0.5 text-xs text-[#666666]">
              Compare required skills against your verified Credentia profile before applying.
            </p>
          </div>
          <div className="text-xs text-[#666666]">
            Saved: <strong className="text-[#191919]">{savedJobIds.length}</strong> · Applied:{" "}
            <strong className="text-[#188038]">{appliedJobIds.length}</strong>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 md:grid-cols-[1fr_240px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search job title, company, or skill..."
              className="h-10 w-full rounded border border-[#D9DDE3] bg-white pl-9 pr-3 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
            />
          </div>

          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            <input
              type="search"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Location (e.g. Pune, Remote)"
              className="h-10 w-full rounded border border-[#D9DDE3] bg-white pl-9 pr-3 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setKeyword("");
              setLocationQuery("");
              setJobTypeFilter("All");
              setExperienceFilter("All");
              setSkillFilter("All");
            }}
            className="h-10 rounded border border-[#D9DDE3] bg-[#F8F9FA] px-4 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
          >
            Reset Filters
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* LEFT FILTERS */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <h2 className="text-sm font-semibold text-[#191919]">Filter Jobs</h2>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-[#191919]">Job Type</label>
                <select
                  value={jobTypeFilter}
                  onChange={(e) => setJobTypeFilter(e.target.value)}
                  className="mt-1.5 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-xs text-[#191919]"
                >
                  <option value="All">All Types</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#191919]">Experience</label>
                <select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  className="mt-1.5 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-xs text-[#191919]"
                >
                  <option value="All">All Experience Levels</option>
                  <option value="Internship">Internship</option>
                  <option value="Entry / 0–2 yrs">Entry / 0–2 yrs</option>
                  <option value="Senior (5+ yrs)">Senior (5+ yrs)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#191919]">Required Skill</label>
                <select
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  className="mt-1.5 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-xs text-[#191919]"
                >
                  {allSkills.map((sk) => (
                    <option key={sk} value={sk}>{sk}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#191919]">Salary Range</label>
                <select
                  value={salaryFilter}
                  onChange={(e) => setSalaryFilter(e.target.value)}
                  className="mt-1.5 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-2 text-xs text-[#191919]"
                >
                  <option value="All">All Salary Ranges</option>
                  <option value="Internship / Stipend">Internship / Stipend</option>
                  <option value="₹10–20 LPA">₹10–20 LPA</option>
                  <option value="₹20+ LPA">₹20+ LPA</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* JOB CARDS */}
        <div className="space-y-3">
          {filteredJobs.length === 0 ? (
            <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-center text-sm text-[#666666]">
              No jobs match your current filters. Try clearing location or skill filters.
            </div>
          ) : (
            filteredJobs.map((job) => {
              const { pct } = computeSkillMatch(job, activeSkills);
              const isSaved = savedJobIds.includes(job.id);
              const isApplied = appliedJobIds.includes(job.id);

              return (
                <article
                  key={job.id}
                  className="rounded-lg border border-[#D9DDE3] bg-white p-5 hover:border-[#B6C2CF]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#D9DDE3] text-sm font-bold text-white"
                        style={{ backgroundColor: job.companyColor }}
                      >
                        {job.companyInitials}
                      </div>

                      <div>
                        <Link
                          to={`/jobs/${job.id}`}
                          className="text-base font-semibold text-[#191919] hover:text-[#0A66C2] hover:underline"
                        >
                          {job.title}
                        </Link>
                        <div className="mt-0.5 text-xs font-medium text-[#191919]">
                          {job.company}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#666666]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5" />
                            {job.experience}
                          </span>
                          <span>{job.jobType}</span>
                          <span>{job.salary}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`inline-block rounded px-2.5 py-1 text-xs font-semibold ${
                          pct >= 67
                            ? "bg-[#E6F4EA] text-[#188038]"
                            : "bg-[#FEF7E0] text-[#B7791F]"
                        }`}
                      >
                        {pct}% Skill Match
                      </div>
                      <div className="mt-1 text-[11px] text-[#666666]">{job.posted}</div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-2.5 py-0.5 text-xs text-[#191919]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F2EF] pt-3">
                    <Link
                      to={`/jobs/${job.id}`}
                      className="text-xs font-semibold text-[#0A66C2] hover:underline"
                    >
                      View Job Details & Skill Breakdown →
                    </Link>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSaveJob(job.id)}
                        className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold ${
                          isSaved
                            ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                            : "border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F3F2EF]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {isSaved ? "Saved" : "Save Job"}
                      </button>

                      <button
                        type="button"
                        disabled={isApplied}
                        onClick={() => applyToJob(job.id)}
                        className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] disabled:bg-[#188038]"
                      >
                        {isApplied ? "Applied" : "Apply"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
