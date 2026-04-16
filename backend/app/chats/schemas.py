from pydantic import BaseModel
from datetime import datetime
from typing import Optional,List


class MessageRead(BaseModel):
    id: int
    conversation_id: int
    sender_id: int
    content: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class ConversationRead(BaseModel):
    id: int
    user1_id: int
    user2_id: int
    created_at: datetime

    other_user_id: Optional[int] = None
    other_username: Optional[str] = None
    unread_count: int = 0
    
    class Config:
        from_attributes = True