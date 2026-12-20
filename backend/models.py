"""
Shared core SQLAlchemy models and test seed data for Global-Talent-Intelligence.

All domain modules (`assessment`, `ranking`, `professional`, `recruitment`)
reference `users.user_id` (`String(36)` UUID v4) as their common foreign key.
"""

import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Session

from backend.database import Base


def hash_password(password: str) -> str:
    """Hash a plaintext password using PBKDF2-HMAC-SHA256 with a random salt."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    """Verify a plaintext password against a stored PBKDF2-HMAC-SHA256 hash."""
    if not stored_hash or "$" not in stored_hash:
        return False
    salt, expected = stored_hash.split("$", 1)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    return hmac.compare_digest(digest, expected)


class User(Base):
    """Shared platform user table across all four modules."""

    __tablename__ = "users"

    user_id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="candidate")
    password_hash = Column(String(255), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


DEFAULT_TEST_USERS = [
    {
        "user_id": "11111111-1111-4111-8111-111111111111",
        "email": "candidate1@gti.local",
        "full_name": "Aarav Sharma (Test Candidate 1)",
        "role": "candidate",
    },
    {
        "user_id": "22222222-2222-4222-8222-222222222222",
        "email": "candidate2@gti.local",
        "full_name": "Maya Lin (Test Candidate 2)",
        "role": "candidate",
    },
    {
        "user_id": "55555555-5555-4555-8555-555555555555",
        "email": "professional@gti.local",
        "full_name": "Meera Deshmukh (Test Professional)",
        "role": "professional",
    },
    {
        "user_id": "33333333-3333-4333-8333-333333333333",
        "email": "recruiter@gti.local",
        "full_name": "Elena Vance (Test Recruiter)",
        "role": "recruiter",
    },
    {
        "user_id": "44444444-4444-4444-8444-444444444444",
        "email": "admin@gti.local",
        "full_name": "Platform Admin",
        "role": "admin",
    },
]


def seed_default_users(db: Session) -> None:
    """Seed deterministic test users documented in `docs/API_CONTRACTS.md` if absent."""
    existing_users = {
        u.user_id: u
        for u in db.query(User)
        .filter(User.user_id.in_([u["user_id"] for u in DEFAULT_TEST_USERS]))
        .all()
    }
    created = False
    default_hash = hash_password("demo-password")
    for user_data in DEFAULT_TEST_USERS:
        existing = existing_users.get(user_data["user_id"])
        if not existing:
            db.add(User(**user_data, password_hash=default_hash))
            created = True
        elif not existing.password_hash:
            existing.password_hash = default_hash
            created = True
    if created:
        db.commit()


class UploadedFile(Base):
    """Metadata for securely uploaded resumes, certificates, avatars, and project files."""

    __tablename__ = "uploaded_files"

    file_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    owner_user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(40), nullable=False, default="general")
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False, unique=True)
    content_type = Column(String(120), nullable=False, default="application/octet-stream")
    size_bytes = Column(Integer, nullable=False, default=0)
    is_public = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class StudentProfile(Base):
    """Persistent student profile, education, experience, claimed skills, and developer handles."""

    __tablename__ = "student_profiles"

    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), primary_key=True)
    headline = Column(String(255), nullable=False, default="Computer Science Student")
    about = Column(Text, nullable=False, default="")
    location = Column(String(120), nullable=False, default="India")
    college = Column(String(255), nullable=False, default="")
    degree = Column(String(120), nullable=False, default="B.Tech Computer Science")
    graduation_year = Column(String(16), nullable=False, default="2026")
    avatar_url = Column(String(500), nullable=False, default="")
    resume_file_id = Column(String(36), nullable=True)
    education_json = Column(Text, nullable=False, default="[]")
    experience_json = Column(Text, nullable=False, default="[]")
    claimed_skills_json = Column(Text, nullable=False, default="[]")
    external_links_json = Column(Text, nullable=False, default="{}")
    platform_profiles_json = Column(Text, nullable=False, default="{}")
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class StudentEvidenceItem(Base):
    """Persistent student certificates, courses, projects, and achievements."""

    __tablename__ = "student_evidence_items"

    item_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    item_type = Column(String(32), nullable=False, index=True)  # certificate | course | project | achievement
    title = Column(String(255), nullable=False)
    issuer_or_org = Column(String(255), nullable=False, default="")
    category = Column(String(80), nullable=False, default="Technical")
    description = Column(Text, nullable=False, default="")
    skills_json = Column(Text, nullable=False, default="[]")
    date_label = Column(String(40), nullable=False, default="")
    credential_id = Column(String(120), nullable=False, default="")
    external_url = Column(String(500), nullable=False, default="")
    demo_url = Column(String(500), nullable=False, default="")
    file_id = Column(String(36), nullable=True)
    verification_status = Column(String(40), nullable=False, default="Pending Review")
    points_awarded = Column(Float, nullable=False, default=0.0)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class SocialPost(Base):
    """Shared social feed posts across students, professionals, and companies."""

    __tablename__ = "social_posts"

    post_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    author_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    post_type = Column(String(40), nullable=False, default="general")
    content = Column(Text, nullable=False)
    image_url = Column(String(500), nullable=False, default="")
    external_url = Column(String(500), nullable=False, default="")
    tags_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class PostLike(Base):
    """Unique per-user likes on social posts."""

    __tablename__ = "post_likes"
    __table_args__ = (UniqueConstraint("post_id", "user_id", name="uq_post_like_user"),)

    like_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    post_id = Column(String(36), ForeignKey("social_posts.post_id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class PostComment(Base):
    """Comments on social feed posts."""

    __tablename__ = "post_comments"

    comment_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    post_id = Column(String(36), ForeignKey("social_posts.post_id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class UserConnection(Base):
    """Peer-to-peer connection requests and accepted connections."""

    __tablename__ = "user_connections"

    connection_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    requester_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    recipient_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(24), nullable=False, default="pending")  # pending | accepted | rejected
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class UserFollow(Base):
    """Asymmetric follow relationships between users."""

    __tablename__ = "user_follows"
    __table_args__ = (UniqueConstraint("follower_id", "following_id", name="uq_user_follow"),)

    follow_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    follower_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    following_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class Notification(Base):
    """Persistent backend notifications across connections, mentorship, referrals, and recruitment."""

    __tablename__ = "notifications"

    notification_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    user_id = Column(String(36), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    actor_id = Column(String(36), nullable=True)
    kind = Column(String(48), nullable=False, default="system")
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    link = Column(String(255), nullable=False, default="")
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
