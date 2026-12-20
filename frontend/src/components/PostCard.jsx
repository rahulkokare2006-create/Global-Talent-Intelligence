import { useState } from "react";
import { MessageSquare, Share2, ThumbsUp, FileBarChart2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function PostCard({ post }) {
  const { togglePostLike, addPostComment, incrementPostShare } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sharedNotice, setSharedNotice] = useState(false);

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
              <h3 className="text-sm font-semibold text-[#191919]">{post.authorName}</h3>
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

      <div className="mt-1.5 grid grid-cols-3 gap-1">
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
      </div>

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
