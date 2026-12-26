import uuid
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.services.assistant import AssistantMode, generate_assistant_reply

assistant_router = APIRouter(prefix="/api/v1/assistant", tags=["assistant"])

# Ephemeral in-memory conversation store for anonymous/local assistant chats
_CONVERSATIONS: dict[str, list[dict]] = {}


class CreateConversationRequest(BaseModel):
    title: str = Field(default="Saathi AI Chat", max_length=120)


class AssistantMessageRequest(BaseModel):
    conversation_id: str | None = None
    message: str = Field(..., min_length=1, max_length=4000)
    mode: AssistantMode = "explain_simply"
    language: str = "en"
    region: str = "IN"


@assistant_router.post("/conversations", status_code=status.HTTP_201_CREATED)
def create_conversation(payload: CreateConversationRequest) -> dict:
    cid = str(uuid.uuid4())
    _CONVERSATIONS[cid] = []
    return {"id": cid, "title": payload.title}


@assistant_router.get("/conversations")
def list_conversations() -> dict:
    return {"conversations": [{"id": k, "message_count": len(v)} for k, v in _CONVERSATIONS.items()]}


@assistant_router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str) -> dict:
    if conversation_id not in _CONVERSATIONS:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    del _CONVERSATIONS[conversation_id]
    return {"deleted": True}


@assistant_router.post("/messages")
def send_assistant_message(payload: AssistantMessageRequest) -> dict:
    cid = payload.conversation_id or str(uuid.uuid4())
    if cid not in _CONVERSATIONS:
        _CONVERSATIONS[cid] = []

    result = generate_assistant_reply(
        user_message=payload.message,
        mode=payload.mode,
        language=payload.language,
        country=payload.region,
    )
    _CONVERSATIONS[cid].append({"role": "assistant", "content": result["reply"]})
    return {"conversation_id": cid, **result}
