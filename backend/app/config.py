from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    # LLM (Gemini via LangChain). Leave empty to run on the offline heuristic engine.
    google_api_key: str = ""
    llm_model: str = "gemini-2.5-flash"
    llm_concurrency: int = 4

    # RAG
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"

    # Storage: MongoDB if a URI is given, otherwise JSON files under data_dir
    mongo_uri: str = ""
    mongo_db: str = "naukri_lagwa_do"
    data_dir: Path = BASE_DIR / "data"

    # Auth
    jwt_secret: str = "dev-secret-change-me"
    jwt_expire_minutes: int = 60 * 24 * 7

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_upload_mb: int = 5
    max_batch_files: int = 25

    @property
    def llm_enabled(self) -> bool:
        return bool(self.google_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    return settings


settings = get_settings()
