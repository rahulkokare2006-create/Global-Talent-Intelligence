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
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { POST_TYPES } from "../data/posts";
import { JOBS_LIST } from "../data/jobs";
import { NETWORK_PEOPLE } from "../data/network";
import RankBadge from "../components/RankBadge";
import PostCard from "../components/PostCard";

export default function StudentDashboardPage() {
  const {
    currentUser,
    studentProfile,
    posts,
    addPost,
    credentials,
    evidenceItems,
    connectedIds,
    toggleConnect,
  } = useAuth();

  const profile = currentUser.role === "Student" ? studentProfile : studentProfile;
  const [postText, setPostText] = useState("");
  const [postType, setPostType] = useState(POST_TYPES[0]);
  const [filterType, setFilterType] = useState("All");

  const verifiedSkills = profile.skills.filter((s) => s.verified);
  const pendingEvidenceCount = evidenceItems.filter(
    (e) => e.status === "Pending Review" || e.status === "Under Assessment" || e.status === "Needs More Evidence"
  ).length;
  const activeCredentialsCount = credentials.filter((c) => c.status === "Active").length;
  const visiblePosts =
    filterType === "All" ? posts : posts.filter((p) => p.postType === filterType);

  function handlePublish(e) {
    e.preventDefault();
    if (!postText.trim()) return;
    addPost({ content: postText, postType });
    setPostText("");
  }

  const metricCards = [
    { label: "Verified Skills", value: `${verifiedSkills.length} / ${profile.skills.length}`, to: "/profile" },
    { label: "Pending Evidence", value: pendingEvidenceCount, to: "/evidence" },
    { label: "Total Achievements", value: profile.achievements.length, to: "/profile" },
    { label: "Digital Credentials", value: activeCredentialsCount, to: "/credentials" },
    { label: "Assessment Progress", value: "75%", to: "/assessments" },
    { label: "Current Ranking", value: `#${profile.credentiaRank}`, to: "/leaderboard" },
  ];

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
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
                <RankBadge rank={profile.credentiaRank} tier={profile.rankTier} compact />
                <span>Profile completion: <strong className="text-[#191919]">{profile.profileCompletion}%</strong></span>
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

        {/* MAIN 6 DASHBOARD CARDS */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {metricCards.map((card) => (
            <Link
              key={card.label}
              to={card.to}
              className="rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3 hover:border-[#0A66C2]"
            >
              <div className="text-[11px] text-[#666666]">{card.label}</div>
              <div className="mt-1 text-lg font-bold text-[#191919]">{card.value}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3-COLUMN WORKSPACE */}
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
        {/* LEFT SIDEBAR */}
        <aside className="space-y-4">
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
                {profile.achievements.slice(0, 2).map((ach) => (
                  <li key={ach} className="flex items-start gap-1.5">
                    <Award className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A66C2]" />
                    <span>{ach}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-[#F3F2EF] pt-3 space-y-1.5 text-xs">
              <Link to="/projects" className="block font-medium text-[#0A66C2] hover:underline">
                Manage My Projects →
              </Link>
              <Link to="/certificates" className="block font-medium text-[#0A66C2] hover:underline">
                My Certificates & Courses →
              </Link>
              <Link to="/platforms" className="block font-medium text-[#0A66C2] hover:underline">
                Connect Developer Profiles →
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
        <section className="space-y-4">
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
                  placeholder="Share your achievements, projects or knowledge..."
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
              <p className="mt-2 text-[11px] text-[#666666]">
                Note: Posts, likes, comments, and followers never increase Credentia ranking — only verified evidence does.
              </p>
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
            <div className="mt-3 space-y-2.5">
              {JOBS_LIST.slice(0, 3).map((job) => (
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

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
                <UserPlus className="h-4 w-4 text-[#0A66C2]" />
                Suggested Connections
              </h2>
              <Link to="/network" className="text-xs font-medium text-[#0A66C2] hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-3 space-y-3">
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

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <BookOpen className="h-4 w-4 text-[#0A66C2]" />
              Learning & Skill Suggestions
            </h2>
            <div className="mt-2.5 space-y-2">
              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#191919]">
                  <TrendingUp className="h-3.5 w-3.5 text-[#B7791F]" />
                  Verify Apache Kafka (Level 0)
                </div>
                <p className="mt-0.5 text-[11px] text-[#666666]">
                  Listed as unverified claim — link a project or take an assessment.
                </p>
              </div>
              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#191919]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2]" />
                  Docker & CI/CD: Level 1 → Level 3
                </div>
                <p className="mt-0.5 text-[11px] text-[#666666]">
                  Recommended for Production Backend Engineer roles.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
