"""
Shared core SQLAlchemy models and test seed data for Global-Talent-Intelligence.

All domain modules (`assessment`, `ranking`, `professional`, `recruitment`)
reference `users.user_id` (`String(36)` UUID v4) as their common foreign key.
"""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, String
from sqlalchemy.orm import Session

from backend.database import Base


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
    existing_ids = {
        row[0]
        for row in db.query(User.user_id)
        .filter(User.user_id.in_([u["user_id"] for u in DEFAULT_TEST_USERS]))
        .all()
    }
    created = False
    for user_data in DEFAULT_TEST_USERS:
        if user_data["user_id"] not in existing_ids:
            db.add(User(**user_data))
            created = True
    if created:
        db.commit()
