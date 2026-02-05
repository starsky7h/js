"""
Jira project and board selection model for storing user's selected project and board.
"""
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.models.base import Base


class JiraProjectBoard(Base):
    """User's selected Jira project and board."""
    
    __tablename__ = "jira_project_board"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    
    # Project data (stored as JSON)
    project_id = Column(String(255), nullable=False)
    project_key = Column(String(255), nullable=False)
    project_name = Column(String(500), nullable=False)
    project_data = Column(Text, nullable=False)  # Full project object as JSON
    
    # Board data (stored as JSON)
    board_id = Column(Integer, nullable=False)
    board_name = Column(String(500), nullable=False)
    board_type = Column(String(50), nullable=False)  # "kanban", "scrum", etc.
    board_data = Column(Text, nullable=False)  # Full board object as JSON
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relationship to user
    user = relationship("User", back_populates="project_board")
    
    def __repr__(self):
        return f"<JiraProjectBoard(id={self.id}, user_id={self.user_id}, project={self.project_key}, board={self.board_id})>"
