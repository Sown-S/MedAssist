"""Bệnh theo độ tuổi (applicable_age_min, applicable_age_max) cho Node 2 (ERD v2.4)

Revision ID: 0013
Revises: 0012
Create Date: 2026-11-29
"""

import sqlalchemy as sa
from alembic import op

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None

_AGE_CHECK = (
    "(applicable_age_min IS NULL OR applicable_age_min BETWEEN 0 AND 120)"
    " AND (applicable_age_max IS NULL OR applicable_age_max BETWEEN 1 AND 150)"
    " AND (applicable_age_min IS NULL OR applicable_age_max IS NULL OR applicable_age_min < applicable_age_max)"
)


def upgrade() -> None:
    op.add_column("condition", sa.Column("applicable_age_min", sa.SmallInteger()))
    op.add_column("condition", sa.Column("applicable_age_max", sa.SmallInteger()))
    op.create_check_constraint("chk_condition_applicable_age", "condition", _AGE_CHECK)


def downgrade() -> None:
    op.drop_constraint("chk_condition_applicable_age", "condition", type_="check")
    op.drop_column("condition", "applicable_age_max")
    op.drop_column("condition", "applicable_age_min")
