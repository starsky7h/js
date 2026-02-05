"""Add jira_project_board table for storing selected project and board

Revision ID: 002
Revises: 001
Create Date: 2024-01-02 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '002'
down_revision = '001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create jira_project_board table
    op.create_table(
        'jira_project_board',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('project_id', sa.String(length=255), nullable=False),
        sa.Column('project_key', sa.String(length=255), nullable=False),
        sa.Column('project_name', sa.String(length=500), nullable=False),
        sa.Column('project_data', sa.Text(), nullable=False),
        sa.Column('board_id', sa.Integer(), nullable=False),
        sa.Column('board_name', sa.String(length=500), nullable=False),
        sa.Column('board_type', sa.String(length=50), nullable=False),
        sa.Column('board_data', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )
    op.create_index(op.f('ix_jira_project_board_user_id'), 'jira_project_board', ['user_id'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_jira_project_board_user_id'), table_name='jira_project_board')
    op.drop_table('jira_project_board')
