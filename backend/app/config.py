import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from backend/.env and environment."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    ai_provider: str = "auto"  # auto | openai | gemini
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai/"

    database_url: str = (
        "sqlite:////tmp/briefready.db" if os.environ.get("VERCEL") else "sqlite:///./briefready.db"
    )
    frontend_origin: str = "http://localhost:5173"
    braintrust_api_key: str = ""
    upload_dir: str = "/tmp/uploads" if os.environ.get("VERCEL") else "uploads"
    max_upload_bytes: int = 10 * 1024 * 1024

    def resolve_ai_provider(self) -> tuple[str, str, str, str | None]:
        """Return (provider, api_key, model_name, base_url) safely without logging secrets."""
        explicit = (self.ai_provider or "auto").strip().lower()
        gem_key = self.gemini_api_key.strip()
        oai_key = self.openai_api_key.strip()

        def _looks_like_gemini(key: str) -> bool:
            return key.startswith("AIza") or key.startswith("AQ.")

        if explicit == "gemini" or (explicit == "auto" and (gem_key or _looks_like_gemini(oai_key))):
            key = gem_key or oai_key
            model = self.gemini_model.strip() or "gemini-3.5-flash-lite"
            if self.openai_model and not self.openai_model.startswith("gpt-") and not gem_key:
                model = self.openai_model.strip()
            return "gemini", key, model, self.gemini_base_url

        return "openai", oai_key, self.openai_model.strip() or "gpt-4o-mini", None


settings = Settings()
