from sqlalchemy.orm import Session
from sqlalchemy import or_
from fastapi import HTTPException
from app.core.security import get_password_hash
from app.users import models, schemas
from typing import Optional, List
from app.friendships import models as friendship_models # Corrected alias

def get_user(db: Session, user_id: int) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.id == user_id).first()

def get_user_by_email(db: Session, email: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.email == email).first()

def get_user_by_username(db: Session, username: str) -> Optional[models.User]:
    return db.query(models.User).filter(models.User.username == username).first()

def get_users(db: Session, skip: int = 0, limit: int = 100) -> List[models.User]:
    return db.query(models.User).offset(skip).limit(limit).all()

def get_user_profile(db: Session, current_user_id: int, target_user_id: int):
    user = db.query(models.User).filter(models.User.id == target_user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    is_own_profile = current_user_id == target_user_id
    friendship = None

    # Only query friendship if looking at someone else
    if not is_own_profile:
        friendship = db.query(friendship_models.Friendship).filter(
            or_(
                (friendship_models.Friendship.user_id == current_user_id) & (friendship_models.Friendship.friend_id == target_user_id),
                (friendship_models.Friendship.user_id == target_user_id) & (friendship_models.Friendship.friend_id == current_user_id)
            )
        ).first()

    return {
        "user": user,
        "friendship_status": friendship.status if friendship else None,
        "friendship_id": friendship.id if friendship else None,
        "is_own_profile": is_own_profile
    }

def create_user(db: Session, user: schemas.UserCreate) -> models.User:
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        hashed_password=hashed_password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def update_user(db: Session, user_id: int, user_update: schemas.UserUpdate) -> models.User:
    db_user = get_user(db, user_id)
    if not db_user:
        return None
    
    update_data = user_update.model_dump(exclude_unset=True)
    if "password" in update_data:
        update_data["hashed_password"] = get_password_hash(update_data.pop("password"))
    
    for field, value in update_data.items():
        setattr(db_user, field, value)
    
    db.commit()
    db.refresh(db_user)
    return db_user