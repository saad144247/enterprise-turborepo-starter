import json
from functools import lru_cache
from typing import Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Enterprise Turborepo API"
    api_v1_prefix: str = "/api/v1"
    database_url: str = "sqlite:///./dev.db"
    cors_origins: Union[list[str], str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        default_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]

        if value is None:
            return default_origins

        if isinstance(value, list):
            cleaned = [str(origin).strip() for origin in value if str(origin).strip()]
            return cleaned or default_origins

        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return default_origins

            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        cleaned = [
                            str(origin).strip()
                            for origin in parsed
                            if str(origin).strip()
                        ]
                        return cleaned or default_origins
                except json.JSONDecodeError:
                    pass

            cleaned = [origin.strip() for origin in raw.split(",") if origin.strip()]
            return cleaned or default_origins

        return default_origins


@lru_cache
def get_settings() -> Settings:
    return Settings()