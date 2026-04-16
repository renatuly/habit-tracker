from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None
    is_private: bool = False

class GroupCreate(GroupBase):
    pass

class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_private: Optional[bool] = None

class GroupResponse(GroupBase):
    id: int
    created_by: int
    join_code: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    member_count: int = 0
    
    class Config:
        from_attributes = True

class GroupMemberBase(BaseModel):
    user_id: int
    is_admin: bool = False

class GroupMemberResponse(GroupMemberBase):
    id: int
    group_id: int
    joined_at: datetime
    username: str
    
    class Config:
        from_attributes = True