from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from sqlalchemy.exc import IntegrityError
from app.chats import models
from app.users.models import User


def get_or_create_conversation(db: Session, user1_id: int, user2_id: int):
    # Sort IDs so smaller ID is always user1. This prevents duplicate rooms!
    u1, u2 = sorted([user1_id, user2_id])
    
    conv = db.query(models.Conversation).filter(
        models.Conversation.user1_id == u1,
        models.Conversation.user2_id == u2
    ).first()

    if not conv:
        conv = models.Conversation(user1_id=u1, user2_id=u2)
        db.add(conv)
        try:
            db.commit()
            db.refresh(conv)
        except IntegrityError:
            # Handle race condition when both users create chat simultaneously
            db.rollback()
            conv = db.query(models.Conversation).filter(
                models.Conversation.user1_id == u1,
                models.Conversation.user2_id == u2
            ).first()
    
    return conv


def get_user_conversations(db: Session, current_user_id: int):
    # Find all rooms where the user is either user1 OR user2
    conversations = db.query(models.Conversation).filter(
        or_(
            models.Conversation.user1_id == current_user_id,
            models.Conversation.user2_id == current_user_id
        )
    ).all()
    
    # Format the data so the frontend gets the "other" person's name
    result = []
    for conv in conversations:
        other_user_id = conv.user2_id if conv.user1_id == current_user_id else conv.user1_id
        other_user = db.query(User).filter(User.id == other_user_id).first()
        unread_count = db.query(func.count(models.Message.id)).filter(
            models.Message.conversation_id == conv.id,
            models.Message.sender_id != current_user_id,
            models.Message.is_read.is_(False),
        ).scalar() or 0
        
        result.append({
            "id": conv.id,
            "user1_id": conv.user1_id,
            "user2_id": conv.user2_id,
            "created_at": conv.created_at,
            "other_user_id": other_user_id,
            "other_username": other_user.username if other_user else "Unknown User",
            "unread_count": unread_count,
        })
    return result


def get_chat_history(
    db: Session, conversation_id: int, limit: int = 50, before_id: int | None = None
):
    query = db.query(models.Message).filter(
        models.Message.conversation_id == conversation_id
    )
    if before_id:
        query = query.filter(models.Message.id < before_id)

    # Fetch newest first for pagination then reverse on frontend
    return query.order_by(models.Message.created_at.desc()).limit(limit).all()


def create_message(db: Session, conversation_id: int, sender_id: int, content: str):
    new_message = models.Message(
        conversation_id=conversation_id,
        sender_id=sender_id,
        content=content
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message)
    return new_message


def mark_messages_as_read(db: Session, conversation_id: int, reader_id: int):
    unread = db.query(models.Message).filter(
        models.Message.conversation_id == conversation_id,
        models.Message.sender_id != reader_id,
        models.Message.is_read.is_(False),
    ).all()

    if not unread:
        return []

    updated_ids = []
    for msg in unread:
        msg.is_read = True
        updated_ids.append(msg.id)

    db.commit()
    return updated_ids