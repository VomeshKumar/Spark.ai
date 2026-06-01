import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Spark AI Platform"
    API_V1_STR: str = "/api/v1"
    
    # Database Settings
    # Supports native postgresql+asyncpg for async SQLAlchemy operations
    DATABASE_URL: str = "postgresql+asyncpg://postgres:admin123@localhost:5432/spark"
    
    # Cache / Redis Settings
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Security Settings
    JWT_SECRET_KEY: str = "SUPER_SECRET_KEY_FOR_LOCAL_DEVELOPMENT_CHANGE_IN_PRODUCTION_123456"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    
    # S3 Storage (Placeholder defaults for local run without cloud)
    AWS_ACCESS_KEY_ID: str = "dummy_aws_key"
    AWS_SECRET_ACCESS_KEY: str = "dummy_aws_secret"
    AWS_REGION: str = "us-east-1"
    S3_BUCKET_NAME: str = "spark-generation-outputs"
    
    # LLM Provider Configuration (Dynamic API Routing)
    # Defaults to Ollama for local execution, but can be overridden with Groq/OpenAI endpoints
    LLM_API_BASE: str = "http://localhost:11434/v1"
    LLM_API_KEY: str = "dummy_key"
    DEFAULT_LLM_MODEL: str = "llama3"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )

settings = Settings()
