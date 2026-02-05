"""
Jira settings model for storing user's Jira connection configuration.
"""
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, CheckConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid

from app.models.base import Base


class JiraSettings(Base):
    """Jira connection settings model."""
    
    __tablename__ = "jira_settings"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    jira_type = Column(String(10), nullable=False)  # "server" or "cloud"
    jira_url = Column(String(500), nullable=False)
    
    # Cloud-specific fields
    email = Column(String(255), nullable=True)
    encrypted_token = Column(Text, nullable=True)
    
    # Server-specific fields
    username = Column(String(255), nullable=True)
    encrypted_password = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Relationship to user
    user = relationship("User", back_populates="settings")
    
    # Check constraint for jira_type
    __table_args__ = (
        CheckConstraint("jira_type IN ('server', 'cloud')", name="check_jira_type"),
    )
    
    def __repr__(self):
        return f"<JiraSettings(id={self.id}, user_id={self.user_id}, type={self.jira_type})>"
