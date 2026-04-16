from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.users.models import User
from app.users.schemas import UserResponse
from app.friendships import schemas, service
from app.auth.dependencies import get_current_user

router = APIRouter(prefix="/friendships", tags=["friendships"])


@router.post("/requests", response_model=schemas.FriendshipResponse)
def send_request(
    request: schemas.FriendshipCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.send_friend_request(db, current_user.id, request.friend_id)


@router.get("/requests", response_model=List[schemas.FriendshipResponse])
def get_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.get_friend_requests(db, current_user.id)

@router.get("/friends", response_model=List[UserResponse])
def get_friends(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.get_friends(db, current_user.id)


@router.put("/requests/{friendship_id}")
def update_request(
    friendship_id: int,
    update: schemas.FriendshipUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.update_friendship(db, friendship_id, current_user.id, update.status)


@router.get("/search", response_model=List[UserResponse])
def search_users(
    username: str, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    return service.search_users(db, current_user.id, username)


@router.delete("/{friendship_id}")
def unfriend(friendship_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return service.delete_friendship(db, friendship_id, current_user.id)