"""Pydantic schemas for Chat endpoints."""
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field


class Message(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str = Field(..., min_length=1, max_length=32000)


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    messages: List[Message] = Field(..., min_length=1)
    language: Optional[str] = "auto"   # "auto" | "en" | "bn" | "banglish"
    study_mode: bool = False
    stream: bool = True


class CitationSource(BaseModel):
    title: str
    url: Optional[str] = None
    category: Optional[str] = None
    section: Optional[str] = None


class ChatResponse(BaseModel):
    conversation_id: str
    message_id: str
    content: str
    language_detected: Optional[str] = None
    sources: List[CitationSource] = []
    model: str


class FeedbackRequest(BaseModel):
    conversation_id: str
    message_id: str
    rating: str = Field(..., pattern="^(up|down)$")
    comment: Optional[str] = Field(None, max_length=2000)


class DocumentSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    source_url: Optional[str] = None
    category: str
    chunk_count: int
    status: str
    created_at: str
    last_verified_at: Optional[str] = None
    version: int


class IngestURLRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)
    category: str = "general"
    title: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    ollama_connected: bool
    ollama_mode: str
    model: str
    available_models: List[str] = []
    message: Optional[str] = None
