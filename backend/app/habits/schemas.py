from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import date, datetime

# --- Habit Schemas ---

class HabitBase(BaseModel):
    name: str
    description: Optional[str] = None
    frequency: str
    target_days: Optional[int] = None
    color: Optional[str] = "#4CAF50"
    icon: Optional[str] = "check"

class HabitCreate(HabitBase):
    pass

class HabitUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    frequency: Optional[str] = None
    target_days: Optional[int] = None
    color: Optional[str] = None
    icon: Optional[str] = None
    is_active: Optional[bool] = None

class HabitInDB(HabitBase):
    id: int
    user_id: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    
    # Pydantic V2 uses model_config instead of class Config
    model_config = ConfigDict(from_attributes=True)

class HabitResponse(HabitInDB):
    pass

# --- Habit Log Schemas (Replaces HabitCompletion) ---

class HabitLogBase(BaseModel):
    date: date
    # status is required to distinguish between Green ('done') and Red ('failed')
    status: str  # 'done' or 'failed'
    notes: Optional[str] = None

class HabitLogCreate(HabitLogBase):
    # This is exactly what service.create_or_update_log is looking for
    pass

class HabitLogResponse(HabitLogBase):
    id: int
    habit_id: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

# --- Statistics Schema ---

class UserStatistics(BaseModel):
    total_habits: int
    average_progress: float