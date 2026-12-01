"""create Learn users

Revision ID: 002_create_learn_users
Revises: 001_create_simulations
"""
from alembic import op
import sqlalchemy as sa

revision = '002_create_learn_users'
down_revision = '001_create_simulations'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'learn_users',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('username', sa.String(length=32), nullable=False),
        sa.Column('display_username', sa.String(length=32), nullable=False),
        sa.Column('password_hash', sa.String(length=256), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.UniqueConstraint('username', name='uq_learn_users_username'),
    )


def downgrade():
    op.drop_table('learn_users')
