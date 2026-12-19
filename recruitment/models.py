"""
SQLAlchemy models for the Recruitment module (Developer 4).

Import `Base` from `backend.database` and prefix table names with `recruitment_`.
Link candidate records to `users.user_id` (`String(36)`) and recruiter records
to `recruiter_id` (`String(36)` referencing `users.user_id`).
"""

from backend.database import Base  # noqa: F401
