from pydantic import BaseModel, Field
from typing import List, Optional
from app.models import OutputType

class PromptPack(BaseModel):
    enhanced_prompt: str
    negative_prompt: Optional[str] = None
    style_tags: List[str] = Field(default_factory=list)
    camera_settings: List[str] = Field(default_factory=list)
    lighting: Optional[str] = None
    quality_settings: Optional[str] = None

class StyleCard(BaseModel):
    option_id: str
    style_name: str
    preview_description: str
    estimated_time_seconds: int
    cost_credits: int
    recommended_output: OutputType
    recommended_model: str

class StrategyRequest(BaseModel):
    raw_input: str
    uploaded_asset_id: Optional[str] = None

class StrategyResponse(BaseModel):
    prompt_pack: PromptPack
    generation_options: List[StyleCard]

class GenerationParameters(BaseModel):
    steps: Optional[int] = 30
    cfg_scale: Optional[float] = 6.0
    sampler: Optional[str] = "Euler-a"

class DispatchRequest(BaseModel):
    prompt_pack: PromptPack
    selected_option_id: str
    source_asset_id: Optional[str] = None
    aspect_ratio: str = Field(pattern="^(1:1|16:9|9:16)$")
    output_type: OutputType
    generation_parameters: Optional[GenerationParameters] = None

class DispatchResponse(BaseModel):
    job_id: str
    status: str
    credits_remaining: int
    queue_position: int
    websocket_stream_url: str

class GalleryItem(BaseModel):
    id: str
    output_url: str
    prompt: str
    style_name: str
    created_at: str

class GalleryResponse(BaseModel):
    items: List[GalleryItem]

class Token(BaseModel):
    access_token: str
    token_type: str

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class LLMConfigBase(BaseModel):
    task_type: str
    provider_name: str
    model_name: str
    api_key: Optional[str] = None
    api_base: Optional[str] = None
    is_active: bool = False

class LLMConfigCreate(LLMConfigBase):
    pass

class LLMConfigResponse(LLMConfigBase):
    id: str
    
    class Config:
        from_attributes = True
