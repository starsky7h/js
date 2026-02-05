"""
Pydantic schemas for Jira project and board selection endpoints.
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Any, Dict


class ProjectBoardRequest(BaseModel):
    """Request schema for saving selected project and board."""
    selected_project: Dict[str, Any] = Field(..., description="Full project object from JIRA API")
    selected_board: Dict[str, Any] = Field(..., description="Full board object from JIRA API")


class ProjectBoardResponse(BaseModel):
    """Response schema for project and board selection."""
    id: str
    project_id: str
    project_key: str
    project_name: str
    project_data: Dict[str, Any]
    
    board_id: int
    board_name: str
    board_type: str
    board_data: Dict[str, Any]
    
    created_at: datetime
    updated_at: datetime
    
    model_config = {"from_attributes": True}
