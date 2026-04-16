from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Date, UniqueConstraint # Added UniqueConstraint here
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Habit(Base):
    __tablename__ = "habits"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String)
    frequency = Column(String)  # daily, weekly, monthly
    target_days = Column(Integer)  # e.g., 5 times per week
    color = Column(String)
    icon = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    group_id = Column(Integer, ForeignKey("groups.id"), nullable = True)
    group = relationship("Group",backref = "habits")
    
    # Relationships
    user = relationship("User", back_populates="habits")
    completions = relationship("HabitLog", back_populates="habit", cascade="all, delete-orphan")

class HabitLog(Base):
    __tablename__ = "habit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    habit_id = Column(Integer, ForeignKey("habits.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String, nullable=False) # 'done' or 'failed'
    notes = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    # Relationships
    habit = relationship("Habit", back_populates="completions")

    # This was causing the error because UniqueConstraint wasn't imported
    __table_args__ = (UniqueConstraint('habit_id', 'date', name='_habit_date_uc'),)