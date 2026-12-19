"""
SQLAlchemy models for the Ranking module (Developer 2).

All tables inherit from ``backend.database.Base``, use the ``ranking_``
prefix, and reference ``users.user_id`` (``String(36)`` UUID v4) as required
by ``docs/API_CONTRACTS.md``.

Protected attributes (college, marks, gender, country, real name) are
intentionally NOT stored in scoring tables (PRD v2 Principle 4).
"""

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text

from backend.database import Base


class RankingMemberProfile(Base):
    """Blind ranking metadata per platform user (alias only, no protected fields)."""

    __tablename__ = "ranking_member_profiles"

    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
    )
    alias = Column(String(64), nullable=False, unique=True)
    board = Column(String(32), nullable=False, default="student", index=True)  # "student" | "professional"
    goal_role = Column(String(120), nullable=False, default="Backend Engineer")
    language = Column(String(16), nullable=False, default="en")  # Filter only; never scores
    claimed_skills_json = Column(Text, nullable=False, default="[]")
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class RankingSkillLevel(Base):
    """Verified/provisional skill levels linked to ``users.user_id`` (PRD v2: S1, S2, V8)."""

    __tablename__ = "ranking_skill_levels"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    skill_name = Column(String(80), nullable=False, index=True)
    level = Column(Integer, nullable=False, default=0)  # 0..4
    status = Column(String(40), nullable=False, default="Provisional")
    confidence = Column(String(20), nullable=False, default="provisional")  # good | provisional | low
    plausible_range = Column(String(16), nullable=False, default="[0, 1]")
    why = Column(Text, nullable=False, default="")
    credential_jti = Column(String(120), nullable=True)
    variant_id = Column(String(80), nullable=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class RankingPointEvent(Base):
    """Append-only points audit events for P2-P5 calculations (rules P1-P5)."""

    __tablename__ = "ranking_point_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    event_type = Column(String(40), nullable=False, index=True)
    skill_name = Column(String(80), nullable=True)
    title = Column(String(180), nullable=False, default="")
    status = Column(String(40), nullable=False, default="Verified")
    confidence = Column(String(20), nullable=False, default="good")
    target_user_id = Column(String(36), nullable=True)  # Used for mentoring cap (max 3/student/month)
    source_ref = Column(String(120), nullable=True)
    event_date = Column(String(10), nullable=False)  # UTC YYYY-MM-DD
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
