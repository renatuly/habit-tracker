from sqlalchemy import Column, Integer, String, Boolean,DateTime, ForeignKey,UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(Integer, primary_key = True, index = True)
    user1_id = Column(Integer, ForeignKey("users.id"), nullable=False,index = True)
    user2_id = Column(Integer,ForeignKey("users.id"), nullable=False, index = True)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint('user1_id', 'user2_id', name='_user1_user2_uc'),
    )

    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")
    user1 = relationship("User", foreign_keys = [user1_id])
    user2 = relationship("User", foreign_keys = [user2_id])

class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer,primary_key = True, index = True)
    conversation_id = Column(Integer,ForeignKey("conversations.id"), nullable = False, index = True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable = False)

    content = Column(String, nullable=False)
    is_read = Column(Boolean,default=False)
    created_at = Column(DateTime, default= datetime.utcnow)

    conversation = relationship("Conversation", back_populates = "messages")
    sender = relationship("User", foreign_keys = [sender_id])