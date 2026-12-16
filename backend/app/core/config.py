from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, model_validator


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str
    jwt_secret_key: str = Field(min_length=32)
    app_env: str = "development"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    ai_enabled: bool = True
    ai_timeout_seconds: float = 15
    ai_max_retries: int = Field(2, ge=0, le=3)
    ai_requests_per_minute: int = 20
    cors_origins: list[str] = ["http://localhost:5173"]
    upload_dir: Path = Path("uploads")
    max_upload_size_mb: int = 5
    rate_limit_per_minute: int = 120
    recurrence_recent_days: int = Field(30, ge=1)
    recurrence_recent_count: int = Field(3, ge=2)
    recurrence_window_days: int = Field(90, ge=1)
    recurrence_window_count: int = Field(5, ge=2)
    recurrence_reopen_count: int = Field(2, ge=1)

    @model_validator(mode="after")
    def validate_config(self):
        if not self.database_url.startswith("mysql+pymysql://"):
            raise ValueError("MySQL with PyMySQL is required")
        if "*" in self.cors_origins:
            raise ValueError("Explicit CORS origins required")
        if self.app_env == "production" and (
            "CHANGE_ME" in self.database_url
            or self.jwt_secret_key.startswith("replace")
        ):
            raise ValueError("Production secrets must be configured")
        return self


settings = Settings()
