"""Application configuration — loaded from environment variables."""
import os
from functools import lru_cache
from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

OPENAI_COMPATIBLE_MODES = {"groq", "openrouter", "cerebras", "openai", "openai_compatible"}

PROVIDER_BASE_URLS = {
    "groq": "https://api.groq.com/openai/v1",
    "openrouter": "https://openrouter.ai/api/v1",
    "cerebras": "https://api.cerebras.ai/v1",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # AI Provider ("local" | "cloud" | "groq" | "openrouter" | "cerebras" | "openai_compatible")
    OLLAMA_MODE: str = "groq"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_API_KEY: Optional[str] = None
    OLLAMA_MODEL: str = "openai/gpt-oss-120b"
    LLM_BASE_URL: Optional[str] = None
    LLM_API_KEY: Optional[str] = None
    EMBEDDING_MODE: str = "auto"        # "auto" | "local" (sentence-transformers) | "lightweight"
    EMBEDDING_MODEL: str = "BAAI/bge-m3"

    # Database
    DATABASE_URL: str = "sqlite:///./nsu_ai.db"

    # Admin
    ADMIN_API_KEY: str = "change_this_secret"

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000,https://nsu-chatbot.vercel.app"

    # Rate limiting
    RATE_LIMIT_REQUESTS: int = 30
    RATE_LIMIT_WINDOW: int = 60

    # Upload
    MAX_UPLOAD_SIZE_MB: int = 20

    @property
    def is_vercel(self) -> bool:
        return bool(os.environ.get("VERCEL"))

    @property
    def data_dir(self) -> Path:
        if self.is_vercel:
            return Path("/tmp/nsu_ai_data")
        return Path("./data")

    @property
    def effective_database_url(self) -> str:
        if self.is_vercel and self.DATABASE_URL == "sqlite:///./nsu_ai.db":
            return "sqlite:////tmp/nsu_ai.db"
        return self.DATABASE_URL

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def provider_mode(self) -> str:
        return (self.OLLAMA_MODE or "local").strip().lower()

    @property
    def is_openai_compatible(self) -> bool:
        return self.provider_mode in OPENAI_COMPATIBLE_MODES

    @property
    def effective_api_key(self) -> str:
        return (self.LLM_API_KEY or self.OLLAMA_API_KEY or "").strip()

    @property
    def effective_base_url(self) -> str:
        mode = self.provider_mode
        if mode in PROVIDER_BASE_URLS and not self.LLM_BASE_URL:
            return PROVIDER_BASE_URLS[mode]
        if self.LLM_BASE_URL:
            return self.LLM_BASE_URL.rstrip("/")
        if mode == "cloud":
            return "https://ollama.com"
        return self.OLLAMA_BASE_URL.rstrip("/")

    @property
    def ollama_chat_url(self) -> str:
        if self.is_openai_compatible:
            return f"{self.effective_base_url}/chat/completions"
        if self.provider_mode == "cloud":
            return "https://ollama.com/api/chat"
        return f"{self.effective_base_url}/api/chat"

    @property
    def ollama_tags_url(self) -> str:
        """URL to list available models for the configured provider."""
        if self.is_openai_compatible:
            return f"{self.effective_base_url}/models"
        if self.provider_mode == "cloud":
            return "https://ollama.com/api/tags"
        return f"{self.effective_base_url}/api/tags"

    @property
    def ollama_headers(self) -> dict[str, str]:
        headers: dict[str, str] = {"Content-Type": "application/json"}
        if (self.provider_mode == "cloud" or self.is_openai_compatible) and self.effective_api_key:
            headers["Authorization"] = f"Bearer {self.effective_api_key}"
        if self.provider_mode == "openrouter":
            headers["HTTP-Referer"] = "http://localhost:3000"
            headers["X-Title"] = "NSU AI Wingman"
        return headers


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
