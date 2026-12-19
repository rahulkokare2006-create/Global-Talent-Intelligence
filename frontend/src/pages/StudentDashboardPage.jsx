import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { STUDENT_PROFILE } from "../data/users";
import { POST_TYPES } from "../data/posts";
import { JOBS_LIST } from "../data/jobs";
import { NETWORK_PEOPLE } from "../data/network";
import RankBadge from "../components/RankBadge";
import PostCard from "../components/PostCard";

export default function StudentDashboardPage() {
  const {
    currentUser,
    posts,
    addPost,
    connectedIds,
    toggleConnect,
  } = useAuth();

  const profile = currentUser.role === "Student" ? currentUser : STUDENT_PROFILE;
  const [postText, setPostText] = useState("");
  const [postType, setPostType] = useState(POST_TYPES[0]);
  const [filterType, setFilterType] = useState("All");

  const verifiedSkills = profile.skills.filter((s) => s.verified);
  const visiblePosts =
    filterType === "All" ? posts : posts.filter((p) => p.postType === filterType);

  function handlePublish(e) {
    e.preventDefault();
    if (!postText.trim()) return;
    addPost({ content: postText, postType });
    setPostText("");
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6">
      <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)_300px]">
        {/* LEFT SIDEBAR */}
        <aside className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
            <div className="h-14 bg-[#E8F3FF]" />
            <div className="px-4 pb-4">
              <div
                className="-mt-8 flex h-16 w-16 items-center justify-center rounded-full border-2 border-white text-lg font-bold text-white"
                style={{ backgroundColor: profile.avatarColor }}
              >
                {profile.initials}
              </div>

              <Link
                to="/profile"
                className="mt-2.5 block text-base font-semibold text-[#191919] hover:text-[#0A66C2] hover:underline"
              >
                {profile.name}
              </Link>
              <p className="mt-0.5 text-xs leading-snug text-[#666666]">{profile.headline}</p>

              <div className="mt-2.5">
                <RankBadge rank={profile.credentiaRank} compact />
              </div>
            </div>

            <div className="border-t border-[#D9DDE3] px-4 py-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#666666]">Profile completion</span>
                <span className="font-semibold text-[#191919]">{profile.profileCompletion}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-sm bg-[#E4E6EB]">
                <div
                  className="h-1.5 rounded-sm bg-[#0A66C2]"
                  style={{ width: `${profile.profileCompletion}%` }}
                />
              </div>

              <div className="mt-3 space-y-1.5 border-t border-[#F3F2EF] pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-[#666666]">Achievement points</span>
                  <span className="font-semibold text-[#191919]">
                    {profile.achievementPoints.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#666666]">Verified skills</span>
                  <span className="font-semibold text-[#188038]">
                    {verifiedSkills.length} of {profile.skills.length}
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-[#D9DDE3] px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#666666]">
                Verified Skill Summary
              </div>
              <ul className="mt-2 space-y-1.5 text-xs">
                {verifiedSkills.slice(0, 3).map((skill) => (
                  <li key={skill.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate text-[#191919]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#188038]" />
                      <span className="truncate">{skill.name}</span>
                    </span>
                    <span className="shrink-0 font-medium text-[#0A66C2]">
                      Lvl {skill.verifiedLevel}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to="/assessments"
                className="mt-3 block text-xs font-semibold text-[#0A66C2] hover:underline"
              >
                Verify another skill →
              </Link>
            </div>
          </div>
        </aside>

        {/* CENTRE SECTION: Post Composer & Feed */}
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
                    className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs text-[#191919] focus:border-[#0A66C2] focus:outline-none"
                  >
                    {POST_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={!postText.trim()}
                  className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Publish Post
                </button>
              </div>
              <p className="mt-2 text-[11px] text-[#666666]">
                Note: Posts, likes, comments, and followers never increase Credentia ranking — only verified skills, projects, and achievements do.
              </p>
            </form>
          </div>

          {/* Feed Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {["All", ...POST_TYPES].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterType(tab)}
                className={`whitespace-nowrap rounded border px-3 py-1 text-xs font-medium transition-colors ${
                  filterType === tab
                    ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                    : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Activity Feed */}
          <div className="space-y-3">
            {visiblePosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-4">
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
            <div className="mt-3 space-y-3">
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
                  <div className="mt-1 inline-block rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                    Strong skill match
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
                Suggested Connections
              </h2>
              <Link to="/network" className="text-xs font-medium text-[#0A66C2] hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-3 space-y-3">
              {NETWORK_PEOPLE.slice(0, 3).map((person) => {
                const isConnected = connectedIds.includes(person.id);
                return (
                  <div key={person.id} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: person.avatarColor }}
                      >
                        {person.initials}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#191919]">{person.name}</div>
                        <div className="text-[11px] text-[#666666]">{person.headline}</div>
                        <div className="mt-0.5 text-[11px] font-medium text-[#0A66C2]">
                          {person.rank}
                        </div>
                      </div>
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

          {/* Learning & Skill Improvement */}
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <BookOpen className="h-4 w-4 text-[#0A66C2]" />
              Skill & Learning Focus
            </h2>
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5">
                <div className="flex items-center gap-1.5 font-semibold text-[#191919]">
                  <TrendingUp className="h-3.5 w-3.5 text-[#B7791F]" />
                  Verify Apache Kafka Claim
                </div>
                <p className="mt-1 text-[11px] text-[#666666]">
                  Currently listed as Level 0 (No evidence). Take an assessment or link a verified project.
                </p>
              </div>
              <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5">
                <div className="font-semibold text-[#191919]">
                  Docker & CI/CD: Level 1 → Level 3
                </div>
                <p className="mt-1 text-[11px] text-[#666666]">
                  Recommended next milestone for Production Backend Engineer roles.
                </p>
                <Link
                  to="/roadmap"
                  className="mt-1.5 inline-block font-semibold text-[#0A66C2] hover:underline"
                >
                  Open Career Roadmap →
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
