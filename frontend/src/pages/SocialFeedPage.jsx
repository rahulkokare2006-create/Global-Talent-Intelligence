import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, Briefcase, LayoutDashboard, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { POST_TYPES } from "../data/posts";
import PostCard from "../components/PostCard";
import RankBadge from "../components/RankBadge";

export default function SocialFeedPage() {
  const {
    currentUser,
    posts,
    addPost,
    totalAccumulatedPoints,
    dynamicOverallRank,
  } = useAuth();

  const [postText, setPostText] = useState("");
  const [postType, setPostType] = useState(POST_TYPES[2] || "knowledge");
  const [filterType, setFilterType] = useState("All");

  const visiblePosts =
    filterType === "All" ? posts : posts.filter((p) => p.postType === filterType);

  async function handlePublish(e) {
    e.preventDefault();
    if (!postText.trim()) return;
    await addPost({ content: postText, postType });
    setPostText("");
  }

  return (
    <div className="mx-auto max-w-[1128px] overflow-x-hidden px-4 py-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_minmax(0,1fr)_280px]">
        {/* LEFT SIDEBAR: Identity & Quick Role Workspace */}
        <aside className="min-w-0 space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: currentUser?.avatarColor || "#0A66C2" }}
              >
                {currentUser?.initials || "PR"}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-[#191919]">
                  {currentUser?.name}
                </h2>
                <p className="truncate text-xs text-[#666666]">
                  {currentUser?.headline || currentUser?.role}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <RankBadge
                rank={dynamicOverallRank}
                points={totalAccumulatedPoints}
                compact
              />
            </div>

            <div className="mt-4 space-y-2 border-t border-[#F3F2EF] pt-3 text-xs">
              {currentUser?.role === "Professional" && (
                <Link
                  to="/professional"
                  className="flex items-center gap-2 rounded px-2 py-1.5 font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Open Professional Workspace
                </Link>
              )}
              {currentUser?.role === "Company" && (
                <Link
                  to="/company"
                  className="flex items-center gap-2 rounded px-2 py-1.5 font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                >
                  <Briefcase className="h-4 w-4" />
                  Open Recruiter Dashboard
                </Link>
              )}
              <Link
                to="/network"
                className="flex items-center gap-2 rounded px-2 py-1.5 font-medium text-[#191919] hover:bg-[#F3F2EF]"
              >
                <Users className="h-4 w-4 text-[#0A66C2]" />
                My Network & Connections
              </Link>
            </div>
          </div>
        </aside>

        {/* CENTER: Post Composer & Shared LinkedIn-Style Feed */}
        <section className="min-w-0 space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4">
            <form onSubmit={handlePublish}>
              <div className="flex items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: currentUser?.avatarColor || "#0A66C2" }}
                >
                  {currentUser?.initials || "PR"}
                </div>
                <textarea
                  rows={3}
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  placeholder="Share industry insights, mentorship availability, project feedback, or announcements..."
                  className="w-full resize-none rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2 text-sm text-[#191919] placeholder-[#666666] focus:border-[#0A66C2] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F2EF] pt-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="feed-post-type" className="text-xs text-[#666666]">
                    Category:
                  </label>
                  <select
                    id="feed-post-type"
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs text-[#191919]"
                  >
                    {POST_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                    <option value="knowledge">knowledge</option>
                    <option value="announcement">announcement</option>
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

          <div className="flex flex-wrap items-center gap-1.5">
            {["All", "project", "knowledge", "announcement"].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${
                  filterType === t
                    ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                    : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {visiblePosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>

        {/* RIGHT SIDEBAR: Guidance for Professionals */}
        <aside className="min-w-0 space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs space-y-2.5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <Award className="h-4 w-4 text-[#0A66C2]" />
              Discover & Endorse Talent
            </h2>
            <p className="text-[#666666] leading-relaxed">
              From any student post on this feed, you can click their name to inspect verified skills,{" "}
              <strong>Send Invite</strong> to connect, or click <strong>Refer</strong> to recommend them for opportunities.
            </p>
            <Link
              to="/professional"
              className="inline-block rounded border border-[#0A66C2] bg-[#E8F3FF] px-3 py-1.5 font-semibold text-[#0A66C2] hover:bg-[#D8EAFF]"
            >
              Browse Verified Students →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
