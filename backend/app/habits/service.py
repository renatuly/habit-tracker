from sqlalchemy.orm import Session
from sqlalchemy import extract, or_
from app.habits import models, schemas
from typing import List, Optional
from datetime import date
from app.groups.models import GroupMember
# --- Habit CRUD Operations ---

def get_habit(db: Session, habit_id: int, user_id: int) -> Optional[models.Habit]:
    return db.query(models.Habit).filter(
        models.Habit.id == habit_id,
        models.Habit.user_id == user_id
    ).first()


def get_habits(db: Session, user_id: int, skip: int = 0, limit: int = 100):
    # 1. Get IDs of all groups the user belongs to
    user_group_ids = db.query(GroupMember.group_id).filter(GroupMember.user_id == user_id).all()
    group_ids = [g[0] for g in user_group_ids]

    # 2. Return habits owned by user OR linked to one of their groups
    return db.query(models.Habit).filter(
        or_(
            models.Habit.user_id == user_id,
            models.Habit.group_id.in_(group_ids)
        )
    ).offset(skip).limit(limit).all()


def create_habit(db: Session, habit: schemas.HabitCreate, user_id: int) -> models.Habit:
    db_habit = models.Habit(**habit.model_dump(), user_id=user_id)
    db.add(db_habit)
    db.commit()
    db.refresh(db_habit)
    return db_habit


def update_habit(db: Session, habit_id: int, user_id: int, habit_update: schemas.HabitUpdate) -> Optional[models.Habit]:
    db_habit = get_habit(db, habit_id, user_id)
    if not db_habit:
        return None
    
    update_data = habit_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_habit, field, value)
    
    db.commit()
    db.refresh(db_habit)
    return db_habit


def delete_habit(db: Session, habit_id: int, user_id: int) -> bool:
    db_habit = get_habit(db, habit_id, user_id)
    if not db_habit:
        return False
    
    db.delete(db_habit)
    db.commit()
    return True


def get_monthly_habit_history(db: Session, habit_id: int, month: int, year: int) -> List[models.HabitLog]:
    """
    Fetches all logs for a specific habit within a given month and year.
    Used for the Calendar view.
    """
    return db.query(models.HabitLog).filter(
        models.HabitLog.habit_id == habit_id,
        extract('month', models.HabitLog.date) == month,
        extract('year', models.HabitLog.date) == year
    ).all()


def create_or_update_log(db: Session, habit_id: int, log_data: schemas.HabitLogCreate, user_id: int) -> Optional[models.HabitLog]:
    """
    Creates a new log or updates an existing one for a specific date.
    Supports 'done' (green), 'failed' (red), or updates to notes.
    """
    # 1. Security Check: Verify habit belongs to user
    habit = get_habit(db, habit_id, user_id)
    if not habit:
        return None
    
    # 2. Check if a log already exists for this date
    db_log = db.query(models.HabitLog).filter(
        models.HabitLog.habit_id == habit_id,
        models.HabitLog.date == log_data.date
    ).first()

    if db_log:
        # Update existing record
        db_log.status = log_data.status
        db_log.notes = log_data.notes
    else:
        # Create brand new record
        db_log = models.HabitLog(
            habit_id=habit_id,
            date=log_data.date,
            status=log_data.status,
            notes=log_data.notes
        )
        db.add(db_log)
    
    db.commit()
    db.refresh(db_log)
    return db_log


def get_user_statistics(db: Session, user_id: int):
    habits = db.query(models.Habit).filter(models.Habit.user_id == user_id).all()
    total_habits = len(habits)
    
    if total_habits == 0:
        return {"average_progress": 0, "total_habits": 0}

    # Placeholder for logic: % of days completed in the last 30 days
    return {
        "total_habits": total_habits,
        "average_progress": 85 
    }