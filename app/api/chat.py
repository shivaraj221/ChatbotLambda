from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field, StringConstraints
from typing import List, Annotated

from app.core.chat_usecase import ChatUseCase
from app.infrastructure.llm.groq_client import GroqClient
from app.infrastructure.db.sqlite_repo import sqlite_repo

router = APIRouter()

# -------------------------
# MODELS
# -------------------------

RoleType = Annotated[
    str,
    StringConstraints(pattern="^(user|assistant|system)$")
]

class ChatMessage(BaseModel):
    role: RoleType
    content: str

class ChatRequest(BaseModel):
    message: str
    conversation_id: str = "default"
    history: List[ChatMessage] = Field(default_factory=list) # Kept for backwards compatibility but unused

class ChatResponse(BaseModel):
    conversation_id: str
    reply: str

class SessionResponse(BaseModel):
    id: str
    title: str
    created_at: str

# -------------------------
# LLM SINGLETON (IMPORTANT)
# -------------------------

_llm_client = GroqClient()
_usecase = ChatUseCase(_llm_client)

# -------------------------
# CORS PREFLIGHT
# -------------------------

@router.options("/chat")
def options_chat():
    return Response(status_code=204)

# -------------------------
# SESSION ENDPOINTS
# -------------------------

@router.get("/sessions")
def get_sessions():
    return {"sessions": sqlite_repo.get_sessions()}

@router.post("/sessions")
def create_session():
    session_id = sqlite_repo.create_session("New Chat")
    return {"session_id": session_id}

@router.get("/sessions/{session_id}/messages")
def get_session_messages(session_id: str):
    messages = sqlite_repo.get_messages(session_id)
    return {"messages": messages}

# -------------------------
# CHAT ENDPOINT
# -------------------------

@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest):
    try:
        session_id = payload.conversation_id
        
        # Ensure session exists (if default, just try to create or it might fail foreign key, 
        # so let's allow "default" by catching or just create if missing implicitly. 
        # Actually it's better to require frontend to pass valid session_id. For backwards compat:)
        if session_id == "default":
            session_id = sqlite_repo.create_session("Default Session")
            
        # 1. Save User Message
        sqlite_repo.add_message(session_id, "user", payload.message)
        
        # 2. Get history from DB
        db_history = sqlite_repo.get_messages(session_id)
        
        # If this is the first real message, set the title
        if len(db_history) == 1:
            # db_history has the user message just added
            new_title = payload.message[:30] + ("..." if len(payload.message) > 30 else "")
            sqlite_repo.update_session_title(session_id, new_title)
            
        # 3. Generate Reply
        reply = _usecase.execute(
            message=payload.message,
            history=db_history[:-1], # pass history without the current message if needed, but wait: _usecase uses raw history and appends message, let's just use what they had
            conversation_id=session_id
        )

        # 4. Save Assistant Reply
        sqlite_repo.add_message(session_id, "assistant", reply)

        return ChatResponse(
            conversation_id=session_id,
            reply=reply
        )

    except Exception as e:
        print("CHAT ERROR:", e)
        raise HTTPException(
            status_code=500,
            detail="Failed to generate response"
        )

