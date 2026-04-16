from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List
from app.friendships import models, schemas
from app.users import models as user_models

def send_friend_request(db: Session, user_id: int, friend_id: int):
    # Business Logic: Don't friend yourself
    if user_id == friend_id:
        raise HTTPException(status_code=400, detail="Cannot send friend request to yourself")

    # Business Logic: Check if friendship or request already exists
    existing = db.query(models.Friendship).filter(
        or_(
            (models.Friendship.user_id == user_id) & (models.Friendship.friend_id == friend_id),
            (models.Friendship.user_id == friend_id) & (models.Friendship.friend_id == user_id)
        )
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Friendship or request already exists")
    
    friendship = models.Friendship(user_id=user_id, friend_id=friend_id)
    db.add(friendship)
    db.commit()
    db.refresh(friendship)
    return friendship

def get_friend_requests(db: Session, user_id: int):
    return db.query(models.Friendship).filter(
        models.Friendship.friend_id == user_id,
        models.Friendship.status == models.FriendshipStatus.PENDING
    ).all()

def get_friends(db: Session, user_id: int):
    friendships = db.query(models.Friendship).filter(
        or_(models.Friendship.user_id == user_id, models.Friendship.friend_id == user_id),
        models.Friendship.status == models.FriendshipStatus.ACCEPTED
    ).all()
    
    friend_ids = [f.friend_id if f.user_id == user_id else f.user_id for f in friendships]
    return db.query(user_models.User).filter(user_models.User.id.in_(friend_ids)).all()

def update_friendship(db: Session, friendship_id: int, user_id: int, status: str):
    friendship = db.query(models.Friendship).filter(
        models.Friendship.id == friendship_id,
        models.Friendship.friend_id == user_id  # Only recipient can accept/reject
    ).first()
    
    if not friendship:
        raise HTTPException(status_code=404, detail="Friend request not found or unauthorized")
    
    if status == models.FriendshipStatus.REJECTED:
        db.delete(friendship)
        db.commit()
        return {"message": "Friend request rejected and removed"}
    
    friendship.status = status
    db.commit()
    db.refresh(friendship)
    return friendship

def search_users(db: Session, current_user_id: int, username: str):
    return db.query(user_models.User).filter(
        user_models.User.username.ilike(f"%{username}%"),
        user_models.User.id != current_user_id
    ).limit(10).all()

def delete_friendship(db: Session, friendship_id: int, user_id: int):
    friendship = db.query(models.Friendship).filter(
        models.Friendship.id == friendship_id,
        or_(models.Friendship.user_id == user_id, models.Friendship.friend_id == user_id)
    ).first()

    if not friendship:
        raise HTTPException(status_code=404, detail="Friendship not found")

    db.delete(friendship)
    db.commit()
    return {"message": "Friendship removed"}