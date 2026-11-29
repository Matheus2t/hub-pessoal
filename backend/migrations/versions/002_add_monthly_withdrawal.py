from alembic import op
import sqlalchemy as sa

revision='002_add_monthly_withdrawal'
down_revision='001_create_simulations'
branch_labels=None
depends_on=None

def upgrade():
    op.add_column('simulations', sa.Column('monthly_withdrawal', sa.Numeric(15, 2), nullable=False, server_default='0.00'))
    op.alter_column('simulations', 'monthly_withdrawal', server_default=None)

def downgrade():
    op.drop_column('simulations', 'monthly_withdrawal')
