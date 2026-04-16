from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.groups import schemas, service, models
from app.auth.dependencies import get_current_user
from app.users import models as user_models

router = APIRouter(prefix="/groups", tags=["groups"])


@router.post("/", response_model=schemas.GroupResponse, status_code=status.HTTP_201_CREATED)
def create_group(
    group: schemas.GroupCreate,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user)
):
    return service.create_group(db, group, current_user.id)

@router.get("/", response_model=List[schemas.GroupResponse])
def get_my_groups(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user)
):
    groups = service.get_groups(db, current_user.id, skip, limit)
    # Add member count
    for group in groups:
        group.member_count = len(group.members)
    return groups

@router.get("/{group_id}", response_model=schemas.GroupResponse)
def get_group(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user)
):
    group = service.get_group(db, group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    # Check if user is member
    if not any(member.user_id == current_user.id for member in group.members):
        raise HTTPException(status_code=403, detail="Not a member of this group")
    
    group.member_count = len(group.members)
    return group

@router.post("/{group_id}/join")
def join_group(
    group_id: int,
    join_code: str = Query(None),
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user)
):
    member = service.join_group(db, group_id, current_user.id, join_code)
    if not member:
        raise HTTPException(status_code=400, detail="Unable to join group")
    return {"message": "Successfully joined group"}

@router.post("/{group_id}/leave")
def leave_group(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user)
):
    left = service.leave_group(db, group_id, current_user.id)
    if not left:
        raise HTTPException(status_code=400, detail="Unable to leave group")
    return {"message": "Successfully left group"}

@router.get("/{group_id}/members", response_model=List[schemas.GroupMemberResponse])
def get_members(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user),
):
    is_member = db.query(models.GroupMember).filter_by(
        group_id=group_id, user_id=current_user.id
    ).first()
    if not is_member:
        raise HTTPException(status_code=403, detail="You must be a member to see members")

    members = service.get_group_members(db, group_id)
    return [
        {
            "id": m.id,
            "group_id": m.group_id,
            "user_id": m.user_id,
            "username": m.user.username,
            "is_admin": m.is_admin,
            "joined_at": m.joined_at,
        }
        for m in members
    ]


@router.get("/{group_id}/leaderboard")
def get_leaderboard(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user),
):
    is_member = db.query(models.GroupMember).filter_by(
        group_id=group_id, user_id=current_user.id
    ).first()
    if not is_member:
        raise HTTPException(status_code=403, detail="You must be a member to see the leaderboard")

    data = service.get_group_leaderboard(db, group_id)
    return [{"username": row[0], "score": row[1]} for row in data]


@router.get("/{group_id}/feed")
def get_activity_feed(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: user_models.User = Depends(get_current_user),
):
    is_member = db.query(models.GroupMember).filter_by(
        group_id=group_id, user_id=current_user.id
    ).first()
    if not is_member:
        raise HTTPException(status_code=403, detail="Join the squad to see the feed")

    feed_data = service.get_group_activity_feed(db, group_id)

    return [
        {
            "username": row[0],
            "habit_name": row[1],
            "date": row[2],
            "status": row[3],
            "created_at": row[4],
        }
        for row in feed_data
    ]

@router.post("/join/{join_code}")
def join_squad(join_code: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    group = service.join_group_by_code(db, join_code, current_user.id)
    if not group:
        raise HTTPException(status_code=404, detail="Invalid Join Code")
    return {"message": "Successfully joined", "group_name": group.name}