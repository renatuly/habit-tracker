from sqlalchemy import func, case
from sqlalchemy.orm import Session, joinedload
from datetime import datetime, timedelta
from app.groups import models, schemas
from app.users import models as user_models
from app.habits.models import Habit, HabitLog
from typing import List, Optional
import secrets
import string


def generate_join_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))


def create_group(db: Session, group: schemas.GroupCreate, user_id: int) -> models.Group:
    # Always generate a code so people can invite others even if it's currently public
    join_code = generate_join_code() 
    
    db_group = models.Group(
        **group.model_dump(),
        created_by=user_id,
        join_code=join_code
    )
    db.add(db_group)
    db.flush() 
    
    # Add creator as admin member
    member = models.GroupMember(group_id=db_group.id, user_id=user_id, is_admin=True)
    db.add(member)
    
    db.commit()
    db.refresh(db_group)
    return db_group


def get_group(db: Session, group_id: int) -> Optional[models.Group]:
    return db.query(models.Group).filter(models.Group.id == group_id).first()


def get_groups(db: Session, user_id: int, skip: int = 0, limit: int = 100) -> List[models.Group]:
    # Get groups where user is a member
    return db.query(models.Group).join(models.GroupMember).filter(
        models.GroupMember.user_id == user_id
    ).offset(skip).limit(limit).all()


def join_group(db: Session, group_id: int, user_id: int, join_code: Optional[str] = None) -> Optional[models.GroupMember]:
    group = get_group(db, group_id)
    if not group:
        return None
    
    if group.is_private:
        if not join_code or join_code != group.join_code:
            return None
    
    # Check if already a member
    existing = db.query(models.GroupMember).filter(
        models.GroupMember.group_id == group_id,
        models.GroupMember.user_id == user_id
    ).first()
    
    if existing:
        return None
    
    member = models.GroupMember(group_id=group_id, user_id=user_id)
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


def leave_group(db: Session, group_id: int, user_id: int) -> bool:
    member = db.query(models.GroupMember).filter(
        models.GroupMember.group_id == group_id,
        models.GroupMember.user_id == user_id
    ).first()
    
    if not member:
        return False
    
    db.delete(member)
    db.commit()
    return True


def get_group_members(db: Session, group_id: int) -> List[models.GroupMember]:
    members = db.query(models.GroupMember)\
        .options(joinedload(models.GroupMember.user))\
        .filter(models.GroupMember.group_id == group_id)\
        .all()
    
    # We transform them into a format that includes the username for the frontend
    for m in members:
        # This ensures m.username exists even if m is a GroupMember object
        m.username = m.user.username 
        
    return members


def get_group_leaderboard(db: Session, group_id: int):
    """
    Rank group members by the number of 'done' logs in the last 7 days.
    Includes members with zero score.
    """
    week_ago = datetime.now() - timedelta(days=7)

    return db.query(
        user_models.User.username,
        func.coalesce(
            func.sum(
                case(
                    (
                        (HabitLog.status == "done") &
                        (HabitLog.date >= week_ago.date()),
                        1,
                    ),
                    else_=0,
                )
            ),
            0,
        ).label("score"),
    ).join(models.GroupMember, user_models.User.id == models.GroupMember.user_id)\
     .outerjoin(Habit, Habit.user_id == user_models.User.id)\
     .outerjoin(HabitLog, HabitLog.habit_id == Habit.id)\
     .filter(models.GroupMember.group_id == group_id)\
     .group_by(user_models.User.username)\
     .order_by(func.coalesce(
         func.sum(
             case(
                 (
                     (HabitLog.status == "done") &
                     (HabitLog.date >= week_ago.date()),
                     1,
                 ),
                 else_=0,
             )
         ),
         0,
     ).desc())\
      .all()


def get_group_activity_feed(db: Session, group_id: int):
    """
    Get the 15 most recent completions from anyone in the group.
    """
    return db.query(
        user_models.User.username,
        Habit.name.label("habit_name"),
        HabitLog.date,
        HabitLog.status,
        HabitLog.created_at,
    ).join(models.GroupMember, user_models.User.id == models.GroupMember.user_id)\
     .join(Habit, Habit.user_id == user_models.User.id)\
     .join(HabitLog, HabitLog.habit_id == Habit.id)\
     .filter(models.GroupMember.group_id == group_id)\
     .order_by(HabitLog.created_at.desc())\
     .limit(15)\
     .all()


def join_group_by_code(db: Session, join_code: str, user_id: int):
    group = db.query(models.Group).filter(models.Group.join_code == join_code).first()

    if not group:
        return None

    existing_member = db.query(models.GroupMember).filter_by(
        group_id = group.id,
        user_id = user_id
    ).first()


    if existing_member: 
        return group

    new_member = models.GroupMember(
        group_id = group.id,
        user_id = user_id,
        is_admin = False
    )
    db.add(new_member)
    db.commit()

    return group
    