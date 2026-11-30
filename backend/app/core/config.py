"""Application configuration — loaded from environment variables."""
from functools import lru_cache
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Ollama
    OLLAMA_MODE: str = "local"          # "local" | "cloud"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_API_KEY: Optional[str] = None
    OLLAMA_MODEL: str = "llama3"
    EMBEDDING_MODEL: str = "BAAI/bge-m3"

    # Database
    DATABASE_URL: str = "sqlite:///./nsu_ai.db"

    # Admin
    ADMIN_API_KEY: str = "change_this_secret_before_deploying"

    # CORS
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Rate limiting
    RATE_LIMIT_REQUESTS: int = 30
    RATE_LIMIT_WINDOW: int = 60

    # Upload
    MAX_UPLOAD_SIZE_MB: int = 20

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def ollama_chat_url(self) -> str:
        if self.OLLAMA_MODE == "cloud":
            return "https://ollama.com/api/chat"
        return f"{self.OLLAMA_BASE_URL}/api/chat"

    @property
    def ollama_tags_url(self) -> str:
        """URL to list available local models."""
        return f"{self.OLLAMA_BASE_URL}/api/tags"

    @property
    def ollama_headers(self) -> dict:
        headers: dict = {"Content-Type": "application/json"}
        if self.OLLAMA_MODE == "cloud" and self.OLLAMA_API_KEY:
            headers["Authorization"] = f"Bearer {self.OLLAMA_API_KEY}"
        return headers


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
