from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum
from app.users.schemas import UserResponse

class FriendshipStatus(str, Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    BLOCKED = "blocked"

class FriendshipBase(BaseModel):
    friend_id: int

class FriendshipCreate(FriendshipBase):
    pass

class FriendshipUpdate(BaseModel):
    status: FriendshipStatus

class FriendshipResponse(BaseModel):
    id: int
    user_id: int
    friend_id: int
    status: FriendshipStatus
    created_at: datetime
    updated_at: Optional[datetime] = None
    user: UserResponse
    friend: UserResponse
    class Config:
        from_attributes = True