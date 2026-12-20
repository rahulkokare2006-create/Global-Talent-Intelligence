import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FileText,
  Flame,
  TrendingUp,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { POST_TYPES } from "../data/posts";
import { JOBS_LIST } from "../data/jobs";
import { NETWORK_PEOPLE } from "../data/network";
import { PEER_STUDENTS } from "../data/scoring";
import RankBadge from "../components/RankBadge";
import PostCard from "../components/PostCard";

const TRENDING_SKILLS = [
  { name: "Python & FastAPI", demand: "+34% recruiter searches" },
  { name: "SQL & Query Optimization", demand: "+29% recruiter searches" },
  { name: "React & TypeScript", demand: "+24% recruiter searches" },
  { name: "Docker & CI/CD", demand: "+21% recruiter searches" },
];

export default function StudentDashboardPage() {
  const {
    currentUser,
    studentProfile,
    posts,
    addPost,
    certificates,
    courses,
    projects,
    studentAchievements,
    totalAccumulatedPoints,
    dynamicOverallRank,
    pointsThisMonth,
    connectedIds,
    toggleConnect,
  } = useAuth();

  const profile = studentProfile;
  const [postText, setPostText] = useState("");
  const [postType, setPostType] = useState(POST_TYPES[0]);
  const [filterType, setFilterType] = useState("All");

  const verifiedSkills = profile.skills.filter((s) => s.verified);
  const verifiedAchievementsCount = studentAchievements.filter((a) => a.status === "Verified").length;
  const visiblePosts =
    filterType === "All" ? posts : posts.filter((p) => p.postType === filterType);

  function handlePublish(e) {
    e.preventDefault();
    if (!postText.trim()) return;
    addPost({ content: postText, postType });
    setPostText("");
  }

  const metricCards = [
    { label: "Total Accumulated Points", value: totalAccumulatedPoints.toLocaleString(), to: "/points" },
    { label: "Overall Ranking", value: `#${dynamicOverallRank}`, to: "/leaderboard" },
    { label: "Points This Month", value: `+${pointsThisMonth}`, to: "/points" },
    { label: "Verified Achievements", value: verifiedAchievementsCount, to: "/achievements" },
    { label: "Verified Skills", value: `${verifiedSkills.length} / ${profile.skills.length}`, to: "/profile" },
    { label: "Certificates", value: certificates.length, to: "/certificates" },
    { label: "Projects", value: projects.length, to: "/projects" },
    { label: "Completed Courses", value: courses.length, to: "/certificates" },
  ];

  return (
    <div className="mx-auto max-w-[1128px] space-y-5 overflow-x-hidden px-4 py-6">
      {/* DASHBOARD HEADER & QUICK ACTIONS */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold text-white"
              style={{ backgroundColor: profile.avatarColor }}
            >
              {profile.initials}
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#191919]">
                Welcome back, {profile.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-[#666666]">
                <RankBadge
                  rank={dynamicOverallRank}
                  points={totalAccumulatedPoints}
                  compact
                />
                <span>
                  Profile completion:{" "}
                  <strong className="text-[#191919]">{profile.profileCompletion}%</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#0A66C2]" />
              Complete My Profile
            </Link>
            <Link
              to="/evidence"
              className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-[#0A66C2]" />
              Submit My Evidence
            </Link>
            <Link
              to="/assessments"
              className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Verify My Skills
            </Link>
            <Link
              to="/resume-builder"
              className="inline-flex items-center gap-1.5 rounded border border-[#0A66C2] bg-[#E8F3FF] px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#D8EAFF]"
            >
              <FileText className="h-3.5 w-3.5" />
              Build My Resume
            </Link>
          </div>
        </div>

        {/* MAIN DASHBOARD CARDS */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {metricCards.map((card) => (
            <Link
              key={card.label}
              to={card.to}
              className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3 hover:border-[#0A66C2]"
            >
              <div className="text-[11px] leading-tight text-[#666666]">{card.label}</div>
              <div className="mt-1 text-base font-bold text-[#191919]">{card.value}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
        {/* LEFT SIDEBAR */}
        <aside className="min-w-0 space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
              Verified Skill Summary
            </h2>
            <ul className="mt-2.5 space-y-2 text-xs">
              {verifiedSkills.map((skill) => (
                <li key={skill.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate text-[#191919]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#188038]" />
                    <span className="truncate">{skill.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-[#0A66C2]">
                    Lvl {skill.verifiedLevel}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-[#F3F2EF] pt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#666666]">
                Recent Achievements
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-[#666666]">
                {studentAchievements.slice(0, 2).map((ach) => (
                  <li key={ach.id} className="flex items-start gap-1.5">
                    <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A66C2]" />
                    <span>{ach.title}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-[#F3F2EF] pt-3 space-y-1.5 text-xs">
              <Link to="/points" className="block font-semibold text-[#0A66C2] hover:underline">
                View Points History →
              </Link>
              <Link to="/achievements" className="block font-medium text-[#0A66C2] hover:underline">
                My Achievements →
              </Link>
              <Link to="/projects" className="block font-medium text-[#0A66C2] hover:underline">
                My Projects →
              </Link>
              <Link to="/certificates" className="block font-medium text-[#0A66C2] hover:underline">
                Certificates & Courses →
              </Link>
              <Link to="/platforms" className="block font-medium text-[#0A66C2] hover:underline">
                GitHub, CodeChef & LinkedIn →
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <Compass className="h-4 w-4 text-[#0A66C2]" />
              Career Roadmap Progress
            </h2>
            <p className="mt-1 text-[#666666]">Production Backend Engineer</p>
            <div className="mt-2 flex justify-between text-[11px]">
              <span className="text-[#666666]">Milestones</span>
              <span className="font-semibold text-[#0A66C2]">50% complete</span>
            </div>
            <div className="mt-1 h-1.5 w-full rounded-sm bg-[#E4E6EB]">
              <div className="h-1.5 w-1/2 rounded-sm bg-[#0A66C2]" />
            </div>
            <Link to="/roadmap" className="mt-2.5 inline-block font-semibold text-[#0A66C2] hover:underline">
              Continue Roadmap →
            </Link>
          </div>
        </aside>

        {/* CENTRE SECTION: Post Composer & Activity Feed */}
        <section className="min-w-0 space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <form onSubmit={handlePublish}>
              <div className="flex items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: currentUser.avatarColor }}
                >
                  {currentUser.initials}
                </div>
                <textarea
                  rows={3}
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  placeholder="Share your achievements, certificates, projects or technical knowledge..."
                  className="w-full resize-none rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2 text-sm text-[#191919] placeholder-[#666666] focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F2EF] pt-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="post-category" className="text-xs text-[#666666]">
                    Category:
                  </label>
                  <select
                    id="post-category"
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs text-[#191919]"
                  >
                    {POST_TYPES.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={!postText.trim()}
                  className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
                >
                  Publish Post
                </button>
              </div>
            </form>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {["All", ...POST_TYPES].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterType(tab)}
                className={`whitespace-nowrap rounded border px-3 py-1 text-xs font-medium ${
                  filterType === tab
                    ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                    : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visiblePosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-4">
          {/* Top Verified Students (Always Total Points + Rank) */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#191919]">Top Verified Students</h2>
              <Link to="/leaderboard" className="text-xs font-medium text-[#0A66C2] hover:underline">
                Leaderboard
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {PEER_STUDENTS.slice(0, 3).map((stu, idx) => (
                <Link
                  key={stu.id}
                  to={`/students/${stu.id}`}
                  className="flex items-center justify-between rounded border border-[#F3F2EF] p-2 hover:border-[#D9DDE3] hover:bg-[#F8F9FA]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[#191919]">
                      #{idx + 1} · {stu.name}
                    </div>
                    <div className="truncate text-[11px] text-[#666666]">
                      {stu.verifiedSkillsCount} verified skills
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-semibold text-[#0A66C2]">
                    {stu.totalPoints.toLocaleString()} pts
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Trending Skills */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <span className="font-bold text-[#0A66C2]">
                {totalAccumulatedPoints.toLocaleString()} pts
              </span>
              <Flame className="h-4 w-4 text-[#0A66C2]" />
              <span>Trending Skills</span>
            </h2>
            <div className="mt-2.5 space-y-2 text-xs">
              {TRENDING_SKILLS.map((sk) => (
                <div key={sk.name} className="flex items-center justify-between">
                  <span className="font-medium text-[#191919]">{sk.name}</span>
                  <span className="text-[11px] text-[#188038]">{sk.demand}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Jobs */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
                <Briefcase className="h-4 w-4 text-[#0A66C2]" />
                Recommended Jobs
              </h2>
              <Link to="/jobs" className="text-xs font-medium text-[#0A66C2] hover:underline">
                See all
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {JOBS_LIST.slice(0, 2).map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="block rounded border border-[#F3F2EF] p-2.5 hover:border-[#D9DDE3] hover:bg-[#F8F9FA]"
                >
                  <div className="text-xs font-semibold text-[#191919]">{job.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#666666]">
                    {job.company} · {job.location}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Suggested Connections */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
                <UserPlus className="h-4 w-4 text-[#0A66C2]" />
                Recommended Connections
              </h2>
              <Link to="/network" className="text-xs font-medium text-[#0A66C2] hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {NETWORK_PEOPLE.slice(0, 2).map((person) => {
                const isConnected = connectedIds.includes(person.id);
                return (
                  <div key={person.id} className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#191919]">{person.name}</div>
                      <div className="truncate text-[11px] text-[#666666]">{person.headline}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleConnect(person.id)}
                      className={`shrink-0 rounded border px-2.5 py-1 text-[11px] font-medium ${
                        isConnected
                          ? "border-[#D9DDE3] bg-[#F3F2EF] text-[#666666]"
                          : "border-[#0A66C2] bg-white text-[#0A66C2] hover:bg-[#E8F3FF]"
                      }`}
                    >
                      {isConnected ? "Connected" : "Connect"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Learning Suggestions */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <BookOpen className="h-4 w-4 text-[#0A66C2]" />
              Skill Improvement
            </h2>
            <div className="mt-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#191919]">
                <TrendingUp className="h-3.5 w-3.5 text-[#B7791F]" />
                Verify Apache Kafka (Level 0)
              </div>
              <p className="mt-0.5 text-[11px] text-[#666666]">
                Submit a project or pass assessment to earn verified points.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
