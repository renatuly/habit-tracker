from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.habits import schemas, service
from app.auth.dependencies import get_current_user
from app.users.models import User # Changed from app.users import models to be more direct

router = APIRouter(prefix="/habits", tags=["habits"])

# --- Basic Habit CRUD ---

@router.post("/", response_model=schemas.HabitResponse, status_code=status.HTTP_201_CREATED)
def create_habit(
    habit: schemas.HabitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.create_habit(db, habit, current_user.id)

@router.get("/", response_model=List[schemas.HabitResponse])
def read_habits(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.get_habits(db, current_user.id, skip, limit)

@router.get("/{habit_id}", response_model=schemas.HabitResponse)
def read_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    habit = service.get_habit(db, habit_id, current_user.id)
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    return habit

@router.put("/{habit_id}", response_model=schemas.HabitResponse)
def update_habit(
    habit_id: int,
    habit_update: schemas.HabitUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    habit = service.update_habit(db, habit_id, current_user.id, habit_update)
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    return habit

@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    deleted = service.delete_habit(db, habit_id, current_user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Habit not found")

# --- Habit Logs & History (The Calendar Logic) ---

@router.get("/{habit_id}/history", response_model=List[schemas.HabitLogResponse])
def get_habit_history(
    habit_id: int,
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Business logic is isolated in service
    return service.get_monthly_habit_history(db, habit_id, month, year)

@router.post("/{habit_id}/log", response_model=schemas.HabitLogResponse)
def log_habit_activity(
    habit_id: int,
    log_in: schemas.HabitLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # This handles the Green (done), Red (failed), and updates
    db_log = service.create_or_update_log(db, habit_id, log_in, current_user.id)
    if not db_log:
        raise HTTPException(status_code=404, detail="Habit not found or access denied")
    return db_log