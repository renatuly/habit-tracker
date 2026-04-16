from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    bio = Column(String, nullable=True)
    profile_picture = Column(String, nullable=True)
    # Relationships
    habits = relationship("Habit", back_populates="user", cascade="all, delete-orphan")
    sent_friend_requests = relationship("Friendship", foreign_keys="Friendship.user_id", back_populates="user")
    received_friend_requests = relationship("Friendship", foreign_keys="Friendship.friend_id", back_populates="friend")
    group_members = relationship("GroupMember", back_populates="user")  
    sent_friend_requests = relationship("Friendship",foreign_keys="[Friendship.user_id]",back_populates="user")
    received_friend_requests = relationship("Friendship",foreign_keys="[Friendship.friend_id]",back_populates="friend")