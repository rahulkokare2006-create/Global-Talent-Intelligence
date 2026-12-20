import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, MessageSquare, Share2, ThumbsUp, FileBarChart2, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { professionalApi, socialService } from "../api/services";

export default function PostCard({ post }) {
  const { currentUser, togglePostLike, addPostComment, incrementPostShare } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sharedNotice, setSharedNotice] = useState(false);
  const [inviteStatus, setInviteStatus] = useState("");
  const [showReferForm, setShowReferForm] = useState(false);
  const [referRole, setReferRole] = useState("Backend Engineer");
  const [referCompany, setReferCompany] = useState(currentUser?.company || "NavaPay Infrastructure");
  const [referMsg, setReferMsg] = useState("");

  const isProViewingStudent =
    currentUser?.role === "Professional" &&
    post.authorRole === "Student" &&
    Boolean(post.authorId);

  async function handleSendInvite() {
    if (!post.authorId) return;
    try {
      await socialService.requestConnection(post.authorId);
      setInviteStatus("Invite sent!");
    } catch (err) {
      setInviteStatus(err.message || "Already connected/invited");
    }
  }

  async function handleSubmitReferral(e) {
    e.preventDefault();
    if (!post.authorId) return;
    try {
      await professionalApi.createReferral(currentUser.user_id, {
        student_id: post.authorId,
        opportunity_title: referRole,
        company_name: referCompany,
        message: referMsg || `Strong work demonstrated in post: "${post.content.slice(0, 80)}"`,
      });
      setInviteStatus("Referral submitted!");
      setShowReferForm(false);
      setReferMsg("");
    } catch (err) {
      setInviteStatus(err.message);
    }
  }

  function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    addPostComment(post.id, commentText);
    setCommentText("");
  }

  function handleShare() {
    incrementPostShare(post.id);
    setSharedNotice(true);
    setTimeout(() => setSharedNotice(false), 2000);
  }

  return (
    <article className="rounded-lg border border-[#D9DDE3] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
            style={{ backgroundColor: post.authorColor }}
          >
            {post.authorInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {post.authorRole === "Student" && post.authorId ? (
                <Link
                  to={`/students/${post.authorId}`}
                  className="text-sm font-semibold text-[#191919] hover:text-[#0A66C2] hover:underline"
                >
                  {post.authorName}
                </Link>
              ) : (
                <h3 className="text-sm font-semibold text-[#191919]">{post.authorName}</h3>
              )}
              <span className="rounded bg-[#F3F2EF] px-2 py-0.5 text-[11px] font-medium text-[#666666]">
                {post.postType}
              </span>
            </div>
            <p className="text-xs text-[#666666]">{post.authorHeadline}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="inline-block rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-semibold text-[#0A66C2]">
                🔥{" "}
                {post.authorPoints !== undefined
                  ? `TOTAL POINTS: ${Number(post.authorPoints).toLocaleString()} · OVERALL RANK: #${post.authorRankNumber || 1}`
                  : post.authorRank}
              </span>
              <span className="text-[11px] text-[#666666]">· {post.timestamp}</span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#191919]">
        {post.content}
      </p>

      {post.imageLabel && (
        <div className="mt-3 flex items-center gap-3 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3">
          <FileBarChart2 className="h-5 w-5 shrink-0 text-[#0A66C2]" />
          <div>
            <div className="text-xs font-medium text-[#191919]">Attached Benchmark Summary</div>
            <div className="text-xs text-[#666666]">{post.imageLabel}</div>
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-b border-[#F3F2EF] pb-2 text-xs text-[#666666]">
        <span>
          {post.likes} likes · {post.comments.length} comments · {post.shares} shares
        </span>
        <span className="text-[11px]" title="Social engagement does not alter Credentia rank">
          Engagement does not affect rank
        </span>
      </div>

      <div className={`mt-1.5 grid gap-1 ${isProViewingStudent ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-3"}`}>
        <button
          type="button"
          onClick={() => togglePostLike(post.id)}
          className={`flex items-center justify-center gap-1.5 rounded py-2 text-xs font-medium transition-colors ${
            post.liked
              ? "bg-[#E8F3FF] text-[#0A66C2]"
              : "text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
          }`}
        >
          <ThumbsUp className="h-4 w-4" />
          <span>{post.liked ? "Liked" : "Like"}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((prev) => !prev)}
          className="flex items-center justify-center gap-1.5 rounded py-2 text-xs font-medium text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Comment</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-1.5 rounded py-2 text-xs font-medium text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
        >
          <Share2 className="h-4 w-4" />
          <span>{sharedNotice ? "Shared" : "Share"}</span>
        </button>

        {isProViewingStudent && (
          <>
            <button
              type="button"
              onClick={handleSendInvite}
              className="flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Send Invite</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReferForm((prev) => !prev)}
              className="flex items-center justify-center gap-1.5 rounded py-2 text-xs font-semibold text-[#188038] hover:bg-[#E6F4EA]"
            >
              <Award className="h-4 w-4" />
              <span>Refer</span>
            </button>
          </>
        )}
      </div>

      {inviteStatus && (
        <div className="mt-2 rounded bg-[#E8F3FF] px-3 py-1.5 text-xs font-medium text-[#0A66C2]">
          {inviteStatus}
        </div>
      )}

      {showReferForm && isProViewingStudent && (
        <form onSubmit={handleSubmitReferral} className="mt-3 space-y-2 rounded border border-[#D9DDE3] bg-[#F8FAFC] p-3 text-xs">
          <div className="font-semibold text-[#191919]">Refer {post.authorName}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={referRole}
              onChange={(e) => setReferRole(e.target.value)}
              placeholder="Role / Opportunity Title"
              className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5"
            />
            <input
              type="text"
              required
              value={referCompany}
              onChange={(e) => setReferCompany(e.target.value)}
              placeholder="Company Name"
              className="rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5"
            />
          </div>
          <input
            type="text"
            value={referMsg}
            onChange={(e) => setReferMsg(e.target.value)}
            placeholder="Endorsement note (optional)..."
            className="w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5"
          />
          <div className="flex gap-2">
            <button type="submit" className="rounded bg-[#188038] px-3 py-1.5 font-semibold text-white">
              Submit Referral
            </button>
            <button type="button" onClick={() => setShowReferForm(false)} className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-[#666666]">
              Cancel
            </button>
          </div>
        </form>
      )}

      {showComments && (
        <div className="mt-3 border-t border-[#D9DDE3] pt-3">
          {post.comments.length > 0 && (
            <div className="mb-3 space-y-2">
              {post.comments.map((comment) => (
                <div key={comment.id} className="rounded bg-[#F3F2EF] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#191919]">{comment.author}</span>
                    <span className="text-[11px] text-[#0A66C2]">{comment.rank}</span>
                  </div>
                  <p className="mt-0.5 text-[#191919]">{comment.text}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleCommentSubmit} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a constructive comment..."
              className="flex-1 rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs text-[#191919] placeholder-[#666666] focus:border-[#0A66C2] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-[#0A66C2] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#004182]"
            >
              Post
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
