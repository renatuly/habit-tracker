import json

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db, SessionLocal
from app.auth.dependencies import get_current_user
from app.core.security import decode_token
from app.users import service as user_service
from app.chats import schemas, service
from app.chats.sockets import manager
from app.chats.models import Conversation

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/conversations/{target_user_id}", response_model=schemas.ConversationRead)
def start_chat_with_user(target_user_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Creates a new chat room with a user, or returns the existing one."""
    conv = service.get_or_create_conversation(db, current_user.id, target_user_id)
    
    # Send it back matching the ConversationRead schema structure
    return {
        "id": conv.id,
        "user1_id": conv.user1_id,
        "user2_id": conv.user2_id,
        "created_at": conv.created_at,
        "other_user_id": target_user_id,
        "other_username": "Will load on refresh" # Handled safely by schema
    }


@router.get("/conversations", response_model=List[schemas.ConversationRead])
def get_my_chat_rooms(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Gets all active chats for the left sidebar."""
    return service.get_user_conversations(db, current_user.id)


@router.get("/conversations/{conversation_id}/messages", response_model=List[schemas.MessageRead])
def get_messages(
    conversation_id: int,
    limit: int = Query(50, ge=1, le=100),
    before_id: int | None = Query(None),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Gets the history of text messages for the right chat window."""
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    if current_user.id not in [conversation.user1_id, conversation.user2_id]:
        raise HTTPException(status_code=403, detail="Not allowed to access this conversation")
    messages = service.get_chat_history(
        db, conversation_id=conversation_id, limit=limit, before_id=before_id
    )
    messages.reverse()

    # Mark incoming messages as read when user loads the conversation
    read_ids = service.mark_messages_as_read(db, conversation_id, current_user.id)
    if read_ids:
        read_payload = {
            "type": "read_receipt",
            "conversation_id": conversation_id,
            "message_ids": read_ids,
            "reader_id": current_user.id,
        }
        try:
            import asyncio
            loop = asyncio.get_running_loop()
            loop.create_task(manager.broadcast(read_payload, conversation_id))
        except RuntimeError:
            pass
    return messages


async def get_current_user_from_token(token: str):
    """
    Resolve current user from raw JWT token for websocket auth.
    """
    user_id = decode_token(token)
    if not user_id:
        return None
    with SessionLocal() as db:
        return user_service.get_user(db, int(user_id))

@router.websocket("/ws/{conversation_id}")
async def websocket_chat(
    websocket: WebSocket, 
    conversation_id: int, 
    token: str = Query(...) # Get token from query string: /ws/1?token=xyz
):
    """
    The Real-Time Chat Engine with Auth and Session Management.
    """
    await manager.connect(websocket, conversation_id)

    # 1. Validate the user via token
    user = await get_current_user_from_token(token)
    if not user:
        await websocket.send_json({"error": "Unauthorized"})
        manager.disconnect(websocket, conversation_id)
        await websocket.close(code=4008)
        return

    with SessionLocal() as db:
        conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
        if not conversation:
            await websocket.send_json({"error": "Conversation not found"})
            manager.disconnect(websocket, conversation_id)
            await websocket.close(code=4404)
            return
        if user.id not in [conversation.user1_id, conversation.user2_id]:
            await websocket.send_json({"error": "Not allowed in this conversation"})
            manager.disconnect(websocket, conversation_id)
            await websocket.close(code=4403)
            return

    await manager.broadcast(
        {"type": "presence", "user_id": user.id, "online": True, "conversation_id": conversation_id},
        conversation_id,
    )
    
    try:
        while True:
            raw = await websocket.receive_text()
            payload_type = "message"
            content = raw

            # Support both legacy plain text and structured JSON websocket payloads
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, dict):
                    payload_type = parsed.get("type", "message")
                    content = parsed.get("content", "")
            except json.JSONDecodeError:
                payload_type = "message"
                content = raw

            if payload_type == "typing":
                await manager.broadcast(
                    {
                        "type": "typing",
                        "conversation_id": conversation_id,
                        "user_id": user.id,
                    },
                    conversation_id,
                )
                continue

            if not str(content).strip():
                continue
            
            # Persist real chat message
            with SessionLocal() as db:
                new_message = service.create_message(
                    db=db, 
                    conversation_id=conversation_id, 
                    sender_id=user.id,
                    content=str(content)
                )
                
                message_payload = {
                    "id": new_message.id,
                    "conversation_id": conversation_id,
                    "sender_id": user.id,
                    "content": new_message.content,
                    "is_read": new_message.is_read,
                    "created_at": str(new_message.created_at)
                }
                
                await manager.broadcast(message_payload, conversation_id)
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, conversation_id)
        await manager.broadcast(
            {"type": "presence", "user_id": user.id, "online": False, "conversation_id": conversation_id},
            conversation_id,
        )