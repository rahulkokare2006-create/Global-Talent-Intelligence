"""
Shared Social Network, Connections, Follows, and Notifications API for Credentia.

Connects Students, Professionals, and Companies in one persistent SQLite ecosystem
while sourcing author points and ranks directly from Member 2's ranking engine.
"""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session

from backend.auth import get_current_user, get_optional_user
from backend.database import get_db
from backend.models import (
    Notification,
    PostComment,
    PostLike,
    SocialPost,
    StudentProfile,
    User,
    UserConnection,
    UserFollow,
)
from backend.schemas import APIResponse, success_response
from professional.models import ProfessionalProfile
from ranking.models import RankingMemberProfile
from ranking.service import get_user_points_detail

router = APIRouter()
notifications_router = APIRouter()


class PostCreateRequest(BaseModel):
    post_type: str = Field("general", max_length=40)
    content: str = Field(..., min_length=1, max_length=5000)
    image_url: str = ""
    external_url: str = ""
    tags: list[str] = Field(default_factory=list)


class PostUpdateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    image_url: str | None = None
    external_url: str | None = None


class CommentCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class ConnectionRequestPayload(BaseModel):
    recipient_id: str = Field(..., min_length=1, max_length=36)


class ConnectionRespondPayload(BaseModel):
    action: str = Field(..., pattern="^(accept|reject)$")


def create_notification(
    db: Session,
    *,
    user_id: str,
    actor_id: str | None,
    kind: str,
    title: str,
    message: str,
    link: str = "",
) -> Notification:
    """Helper to persist a notification for any platform workflow."""
    item = Notification(
        user_id=user_id,
        actor_id=actor_id,
        kind=kind,
        title=title,
        message=message,
        link=link,
    )
    db.add(item)
    return item


def _compute_user_ranking_map(db: Session) -> dict[str, dict]:
    """Read authoritative points and ranks from Member 2's ranking engine per board."""
    profiles = db.query(RankingMemberProfile).all()
    by_board: dict[str, list[tuple[str, float]]] = {}
    for prof in profiles:
        board = prof.board or "student"
        detail = get_user_points_detail(db, prof.user_id)
        pts = float(detail.get("total_points", 0.0)) if detail else 0.0
        by_board.setdefault(board, []).append((prof.user_id, round(pts, 1)))

    result: dict[str, dict] = {}
    for board, entries in by_board.items():
        entries.sort(key=lambda x: (-x[1], x[0]))
        for idx, (uid, pts) in enumerate(entries, start=1):
            result[uid] = {"total_points": pts, "rank": idx, "board": board}
    return result


def _user_headline(db: Session, user: User) -> str:
    if user.role == "professional":
        prof = db.query(ProfessionalProfile).filter(ProfessionalProfile.user_id == user.user_id).first()
        if prof and prof.headline:
            return prof.headline
        return "Industry Professional"
    if user.role == "recruiter":
        return "Company Recruiter"
    stu = db.query(StudentProfile).filter(StudentProfile.user_id == user.user_id).first()
    if stu and stu.headline:
        return stu.headline
    return "Credentia Student"


def _serialize_post(
    post: SocialPost,
    *,
    db: Session,
    viewer_id: str | None,
    ranking_map: dict[str, dict],
) -> dict:
    author = db.query(User).filter(User.user_id == post.author_id).first()
    likes = db.query(PostLike).filter(PostLike.post_id == post.post_id).all()
    comments = (
        db.query(PostComment)
        .filter(PostComment.post_id == post.post_id)
        .order_by(PostComment.created_at.asc())
        .all()
    )
    comment_authors = {
        u.user_id: u
        for u in db.query(User)
        .filter(User.user_id.in_([c.author_id for c in comments]))
        .all()
    } if comments else {}

    rank_info = ranking_map.get(post.author_id, {"total_points": 0.0, "rank": None, "board": "student"})
    try:
        tags = json.loads(post.tags_json or "[]")
    except Exception:
        tags = []

    return {
        "post_id": post.post_id,
        "author_id": post.author_id,
        "author_name": author.full_name if author else "Credentia Member",
        "author_role": author.role if author else "candidate",
        "author_headline": _user_headline(db, author) if author else "",
        "author_points": rank_info["total_points"],
        "author_rank": rank_info["rank"],
        "post_type": post.post_type,
        "content": post.content,
        "image_url": post.image_url,
        "external_url": post.external_url,
        "tags": tags,
        "likes_count": len(likes),
        "liked_by_me": bool(viewer_id and any(l.user_id == viewer_id for l in likes)),
        "comments": [
            {
                "comment_id": c.comment_id,
                "author_id": c.author_id,
                "author_name": comment_authors[c.author_id].full_name if c.author_id in comment_authors else "Member",
                "author_role": comment_authors[c.author_id].role if c.author_id in comment_authors else "candidate",
                "content": c.content,
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
            for c in comments
        ],
        "created_at": post.created_at.isoformat() if post.created_at else None,
        "updated_at": post.updated_at.isoformat() if post.updated_at else None,
    }


@router.get("/feed", response_model=APIResponse)
def get_social_feed(
    post_type: str | None = Query(default=None),
    limit: int = Query(default=40, ge=1, le=100),
    viewer: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Return shared social posts with real author points/rank, likes, and comments."""
    query = db.query(SocialPost)
    if post_type and post_type != "all":
        query = query.filter(SocialPost.post_type == post_type)
    posts = query.order_by(SocialPost.created_at.desc()).limit(limit).all()
    ranking_map = _compute_user_ranking_map(db)
    viewer_id = viewer.user_id if viewer else None
    return success_response(
        message="Social feed retrieved.",
        data=[_serialize_post(p, db=db, viewer_id=viewer_id, ranking_map=ranking_map) for p in posts],
    )


@router.post("/posts", response_model=APIResponse, status_code=201)
def create_social_post(
    payload: PostCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a persistent social post (Student, Professional, or Company announcement)."""
    post = SocialPost(
        author_id=user.user_id,
        post_type=payload.post_type.strip() or "general",
        content=payload.content.strip(),
        image_url=payload.image_url.strip(),
        external_url=payload.external_url.strip(),
        tags_json=json.dumps([t.strip() for t in payload.tags if t.strip()]),
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    ranking_map = _compute_user_ranking_map(db)
    return success_response(
        message="Post published.",
        data=_serialize_post(post, db=db, viewer_id=user.user_id, ranking_map=ranking_map),
    )


@router.patch("/posts/{post_id}", response_model=APIResponse)
def update_social_post(
    post_id: str,
    payload: PostUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Edit own social post."""
    post = db.query(SocialPost).filter(SocialPost.post_id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id != user.user_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the post author can edit this post.")
    post.content = payload.content.strip()
    if payload.image_url is not None:
        post.image_url = payload.image_url.strip()
    if payload.external_url is not None:
        post.external_url = payload.external_url.strip()
    post.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(post)
    ranking_map = _compute_user_ranking_map(db)
    return success_response(
        message="Post updated.",
        data=_serialize_post(post, db=db, viewer_id=user.user_id, ranking_map=ranking_map),
    )


@router.delete("/posts/{post_id}", response_model=APIResponse)
def delete_social_post(
    post_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete own social post."""
    post = db.query(SocialPost).filter(SocialPost.post_id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id != user.user_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the post author can delete this post.")
    db.delete(post)
    db.commit()
    return success_response(message="Post deleted.", data={"post_id": post_id})


@router.post("/posts/{post_id}/like", response_model=APIResponse)
def toggle_post_like(
    post_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Toggle like on a post (never awards Credentia ranking points)."""
    post = db.query(SocialPost).filter(SocialPost.post_id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    existing = (
        db.query(PostLike)
        .filter(PostLike.post_id == post_id, PostLike.user_id == user.user_id)
        .first()
    )
    if existing:
        db.delete(existing)
        liked = False
    else:
        db.add(PostLike(post_id=post_id, user_id=user.user_id))
        liked = True
        if post.author_id != user.user_id:
            create_notification(
                db,
                user_id=post.author_id,
                actor_id=user.user_id,
                kind="post_like",
                title="New reaction on your post",
                message=f"{user.full_name} liked your post.",
                link="/dashboard",
            )
    db.commit()
    likes_count = db.query(PostLike).filter(PostLike.post_id == post_id).count()
    return success_response(
        message="Like updated.",
        data={"post_id": post_id, "liked": liked, "likes_count": likes_count},
    )


@router.post("/posts/{post_id}/comments", response_model=APIResponse, status_code=201)
def add_post_comment(
    post_id: str,
    payload: CommentCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a comment to a post."""
    post = db.query(SocialPost).filter(SocialPost.post_id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")
    comment = PostComment(
        post_id=post_id,
        author_id=user.user_id,
        content=payload.content.strip(),
    )
    db.add(comment)
    if post.author_id != user.user_id:
        create_notification(
            db,
            user_id=post.author_id,
            actor_id=user.user_id,
            kind="post_comment",
            title="New comment on your post",
            message=f"{user.full_name} commented: {payload.content.strip()[:80]}",
            link="/dashboard",
        )
    db.commit()
    db.refresh(comment)
    return success_response(
        message="Comment added.",
        data={
            "comment_id": comment.comment_id,
            "author_id": user.user_id,
            "author_name": user.full_name,
            "author_role": user.role,
            "content": comment.content,
            "created_at": comment.created_at.isoformat() if comment.created_at else None,
        },
    )


@router.get("/people", response_model=APIResponse)
def search_people(
    q: str = Query(default=""),
    role: str = Query(default=""),
    viewer: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Discover students and professionals with real points, rank, connection & follow status."""
    query = db.query(User).filter(User.role.in_(["candidate", "professional"]))
    if role:
        query = query.filter(User.role == role.strip().lower())
    if q.strip():
        like_pat = f"%{q.strip()}%"
        query = query.filter(or_(User.full_name.ilike(like_pat), User.email.ilike(like_pat)))
    users = query.order_by(User.full_name.asc()).all()

    ranking_map = _compute_user_ranking_map(db)
    viewer_id = viewer.user_id if viewer else None

    connections = (
        db.query(UserConnection)
        .filter(or_(UserConnection.requester_id == viewer_id, UserConnection.recipient_id == viewer_id))
        .all()
        if viewer_id
        else []
    )
    following_ids = (
        {f.following_id for f in db.query(UserFollow).filter(UserFollow.follower_id == viewer_id).all()}
        if viewer_id
        else set()
    )

    items = []
    for u in users:
        if viewer_id and u.user_id == viewer_id:
            continue
        conn_status = "none"
        conn_id = None
        for c in connections:
            if c.requester_id == u.user_id or c.recipient_id == u.user_id:
                conn_id = c.connection_id
                if c.status == "accepted":
                    conn_status = "connected"
                elif c.status == "pending":
                    conn_status = "outgoing_pending" if c.requester_id == viewer_id else "incoming_pending"
                break
        rank_info = ranking_map.get(u.user_id, {"total_points": 0.0, "rank": None, "board": "student"})
        items.append(
            {
                "user_id": u.user_id,
                "full_name": u.full_name,
                "email": u.email,
                "role": u.role,
                "headline": _user_headline(db, u),
                "total_points": rank_info["total_points"],
                "rank": rank_info["rank"],
                "connection_status": conn_status,
                "connection_id": conn_id,
                "is_following": u.user_id in following_ids,
            }
        )
    return success_response(message="People retrieved.", data=items)


@router.get("/connections", response_model=APIResponse)
def list_connections(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List accepted connections and pending incoming/outgoing requests."""
    rows = (
        db.query(UserConnection)
        .filter(or_(UserConnection.requester_id == user.user_id, UserConnection.recipient_id == user.user_id))
        .order_by(UserConnection.created_at.desc())
        .all()
    )
    peer_ids = {r.recipient_id if r.requester_id == user.user_id else r.requester_id for r in rows}
    peers = {u.user_id: u for u in db.query(User).filter(User.user_id.in_(peer_ids)).all()} if peer_ids else {}
    ranking_map = _compute_user_ranking_map(db)

    accepted, incoming, outgoing = [], [], []
    for r in rows:
        is_requester = r.requester_id == user.user_id
        peer_id = r.recipient_id if is_requester else r.requester_id
        peer = peers.get(peer_id)
        if not peer:
            continue
        rank_info = ranking_map.get(peer_id, {"total_points": 0.0, "rank": None})
        entry = {
            "connection_id": r.connection_id,
            "user_id": peer.user_id,
            "full_name": peer.full_name,
            "role": peer.role,
            "headline": _user_headline(db, peer),
            "total_points": rank_info["total_points"],
            "rank": rank_info["rank"],
            "status": r.status,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        if r.status == "accepted":
            accepted.append(entry)
        elif r.status == "pending":
            (outgoing if is_requester else incoming).append(entry)

    return success_response(
        message="Connections retrieved.",
        data={"accepted": accepted, "incoming": incoming, "outgoing": outgoing},
    )


@router.post("/connections/request", response_model=APIResponse, status_code=201)
def send_connection_request(
    payload: ConnectionRequestPayload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a connection request to another user."""
    if payload.recipient_id == user.user_id:
        raise HTTPException(status_code=400, detail="Cannot connect with yourself.")
    target = db.query(User).filter(User.user_id == payload.recipient_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Target user not found.")

    existing = (
        db.query(UserConnection)
        .filter(
            or_(
                (UserConnection.requester_id == user.user_id) & (UserConnection.recipient_id == payload.recipient_id),
                (UserConnection.requester_id == payload.recipient_id) & (UserConnection.recipient_id == user.user_id),
            )
        )
        .first()
    )
    if existing:
        if existing.status == "rejected":
            existing.status = "pending"
            existing.requester_id = user.user_id
            existing.recipient_id = payload.recipient_id
            existing.updated_at = datetime.now(timezone.utc)
            db.commit()
            return success_response(message="Connection request re-sent.", data={"connection_id": existing.connection_id})
        raise HTTPException(status_code=409, detail=f"Connection already {existing.status}.")

    conn = UserConnection(requester_id=user.user_id, recipient_id=payload.recipient_id, status="pending")
    db.add(conn)
    create_notification(
        db,
        user_id=payload.recipient_id,
        actor_id=user.user_id,
        kind="connection_request",
        title="New connection request",
        message=f"{user.full_name} wants to connect with you.",
        link="/network",
    )
    db.commit()
    db.refresh(conn)
    return success_response(
        message="Connection request sent.",
        data={"connection_id": conn.connection_id, "status": conn.status},
    )


@router.post("/connections/{connection_id}/respond", response_model=APIResponse)
def respond_connection_request(
    connection_id: str,
    payload: ConnectionRespondPayload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Accept or reject an incoming connection request."""
    conn = db.query(UserConnection).filter(UserConnection.connection_id == connection_id).first()
    if not conn:
        raise HTTPException(status_code=404, detail="Connection request not found.")
    if conn.recipient_id != user.user_id:
        raise HTTPException(status_code=403, detail="Only the recipient can respond to this request.")

    conn.status = "accepted" if payload.action == "accept" else "rejected"
    conn.updated_at = datetime.now(timezone.utc)
    if conn.status == "accepted":
        create_notification(
            db,
            user_id=conn.requester_id,
            actor_id=user.user_id,
            kind="connection_accepted",
            title="Connection accepted",
            message=f"{user.full_name} accepted your connection request.",
            link="/network",
        )
    db.commit()
    return success_response(
        message=f"Connection {conn.status}.",
        data={"connection_id": conn.connection_id, "status": conn.status},
    )


@router.post("/follow/{target_user_id}", response_model=APIResponse)
def toggle_follow(
    target_user_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Toggle follow on a user."""
    if target_user_id == user.user_id:
        raise HTTPException(status_code=400, detail="Cannot follow yourself.")
    existing = (
        db.query(UserFollow)
        .filter(UserFollow.follower_id == user.user_id, UserFollow.following_id == target_user_id)
        .first()
    )
    if existing:
        db.delete(existing)
        following = False
    else:
        db.add(UserFollow(follower_id=user.user_id, following_id=target_user_id))
        following = True
    db.commit()
    return success_response(message="Follow status updated.", data={"following": following})


@notifications_router.get("", response_model=APIResponse)
def list_notifications(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return persistent notifications for the authenticated user."""
    rows = (
        db.query(Notification)
        .filter(Notification.user_id == user.user_id)
        .order_by(Notification.created_at.desc())
        .limit(50)
        .all()
    )
    unread_count = sum(1 for r in rows if not r.is_read)
    return success_response(
        message="Notifications retrieved.",
        data={
            "unread_count": unread_count,
            "items": [
                {
                    "notification_id": r.notification_id,
                    "kind": r.kind,
                    "title": r.title,
                    "message": r.message,
                    "link": r.link,
                    "is_read": r.is_read,
                    "created_at": r.created_at.isoformat() if r.created_at else None,
                }
                for r in rows
            ],
        },
    )


@notifications_router.post("/{notification_id}/read", response_model=APIResponse)
def mark_notification_read(
    notification_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark a single notification as read."""
    row = db.query(Notification).filter(Notification.notification_id == notification_id).first()
    if not row or row.user_id != user.user_id:
        raise HTTPException(status_code=404, detail="Notification not found.")
    row.is_read = True
    db.commit()
    return success_response(message="Notification marked as read.", data={"notification_id": notification_id})


@notifications_router.post("/read-all", response_model=APIResponse)
def mark_all_notifications_read(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark all notifications as read for the authenticated user."""
    db.query(Notification).filter(Notification.user_id == user.user_id, Notification.is_read.is_(False)).update(
        {"is_read": True}
    )
    db.commit()
    return success_response(message="All notifications marked as read.")
