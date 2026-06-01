import uuid
from datetime import datetime
import enum
from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DateTime,
    Enum as SQLEnum,
    JSON,
    BigInteger,
    func
)
from sqlalchemy.orm import relationship
from app.db import Base

class SubscriptionTier(str, enum.Enum):
    FREE = "FREE"
    PRO = "PRO"
    STUDIO = "STUDIO"

class SubscriptionStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    PAST_DUE = "PAST_DUE"
    CANCELED = "CANCELED"

class OutputType(str, enum.Enum):
    IMAGE = "IMAGE"
    AVATAR = "AVATAR"
    VIDEO = "VIDEO"

class TaskType(str, enum.Enum):
    TEXT = "TEXT"
    IMAGE = "IMAGE"
    AVATAR = "AVATAR"
    VIDEO = "VIDEO"

class LLMConfig(Base):
    __tablename__ = "llm_configs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    task_type = Column(SQLEnum(TaskType), nullable=False)
    provider_name = Column(String(100), nullable=False)
    model_name = Column(String(100), nullable=False)
    api_key = Column(String, nullable=True)
    api_base = Column(String, nullable=True)
    is_active = Column(Integer, default=0) # SQLite/PG boolean equivalent using 0/1 for easier toggling
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class JobStatus(str, enum.Enum):
    QUEUED = "QUEUED"
    PROCESSING = "PROCESSING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    credits_balance = Column(Integer, nullable=False, default=50)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    subscriptions = relationship("Subscription", back_populates="user", cascade="all, delete-orphan")
    uploaded_assets = relationship("UploadedAsset", back_populates="user", cascade="all, delete-orphan")
    generations = relationship("Generation", back_populates="user", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="user", cascade="all, delete-orphan")
    history = relationship("GenerationHistory", back_populates="user", cascade="all, delete-orphan")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    tier = Column(SQLEnum(SubscriptionTier), nullable=False, default=SubscriptionTier.FREE)
    status = Column(SQLEnum(SubscriptionStatus), nullable=False, default=SubscriptionStatus.ACTIVE)
    stripe_subscription_id = Column(String, unique=True, nullable=True)
    current_period_start = Column(DateTime(timezone=True), nullable=False)
    current_period_end = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="subscriptions")


class UploadedAsset(Base):
    __tablename__ = "uploaded_assets"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    s3_key = Column(String(512), nullable=False)
    s3_bucket = Column(String(255), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    mime_type = Column(String(100), nullable=False)
    extracted_features = Column(JSON, nullable=True)  # Dynamic facial / style characteristics JSON payload
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="uploaded_assets")
    generations = relationship("Generation", back_populates="source_asset")


class Prompt(Base):
    __tablename__ = "prompts"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    raw_user_input = Column(String, nullable=False)
    enhanced_prompt = Column(String, nullable=False)
    negative_prompt = Column(String, nullable=True)
    style_tags = Column(JSON, nullable=False, default=list)  # Using JSON arrays for local database flexibility
    camera_settings = Column(JSON, nullable=True, default=list)
    lighting_style = Column(String(255), nullable=True)
    embedding = Column(JSON, nullable=True)  # List of floats representing vector embedding (dynamic compatibility)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    generations = relationship("Generation", back_populates="prompt")


class Generation(Base):
    __tablename__ = "generations"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    prompt_id = Column(String, ForeignKey("prompts.id"), nullable=False)
    source_asset_id = Column(String, ForeignKey("uploaded_assets.id", ondelete="SET NULL"), nullable=True)
    output_type = Column(SQLEnum(OutputType), nullable=False, default=OutputType.IMAGE)
    aspect_ratio = Column(String(20), nullable=False)
    selected_style_name = Column(String(100), nullable=False)
    cost_credits = Column(Integer, nullable=False)
    output_s3_url = Column(String(512), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="generations")
    prompt = relationship("Prompt", back_populates="generations")
    source_asset = relationship("UploadedAsset", back_populates="generations")
    jobs = relationship("GenerationJob", back_populates="generation", cascade="all, delete-orphan")
    model_usages = relationship("ModelUsage", back_populates="generation", cascade="all, delete-orphan")
    history_records = relationship("GenerationHistory", back_populates="generation", cascade="all, delete-orphan")


class GenerationJob(Base):
    __tablename__ = "generation_jobs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    generation_id = Column(String, ForeignKey("generations.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(SQLEnum(JobStatus), nullable=False, default=JobStatus.QUEUED)
    queue_priority = Column(Integer, nullable=False, default=1)
    retry_count = Column(Integer, nullable=False, default=0)
    worker_node_id = Column(String(100), nullable=True)
    error_log = Column(String, nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    generation = relationship("Generation", back_populates="jobs")


class ModelUsage(Base):
    __tablename__ = "model_usage"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    generation_id = Column(String, ForeignKey("generations.id", ondelete="CASCADE"), nullable=False)
    model_name = Column(String(100), nullable=False)
    gpu_execution_time_ms = Column(Integer, nullable=False)
    vram_peak_bytes = Column(BigInteger, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    generation = relationship("Generation", back_populates="model_usages")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    stripe_charge_id = Column(String(255), unique=True, nullable=False)
    amount_cents = Column(Integer, nullable=False)
    currency = Column(String(10), nullable=False, default="USD")
    credits_purchased = Column(Integer, nullable=False)
    status = Column(String(50), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="payments")


class GenerationHistory(Base):
    __tablename__ = "generation_history"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    generation_id = Column(String, ForeignKey("generations.id", ondelete="CASCADE"), nullable=False)
    action_type = Column(String(100), nullable=False)  # "INITIALIZED", "DOWNLOADED", "UPSCALED"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="history")
    generation = relationship("Generation", back_populates="history_records")
