from datetime import timedelta
from fastapi import APIRouter, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.schemas import (
    StrategyRequest, StrategyResponse, 
    DispatchRequest, DispatchResponse, 
    GalleryResponse, GalleryItem,
    UserCreate, Token
)
from app.models import Generation, Prompt, User
from app.services.prompt_agent import PromptAgent
from app.services.strategy_agent import StrategyAgent
from app.services.generation_pipeline import GenerationPipeline
from app.services.websocket_manager import manager
from app.db import get_db
from app.auth import (
    get_password_hash, verify_password, create_access_token, 
    get_current_user, ACCESS_TOKEN_EXPIRE_MINUTES
)

router = APIRouter()

# --- AUTH ROUTES ---

@router.post("/auth/register", response_model=Token)
async def register_user(user: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user.email))
    db_user = result.scalars().first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed_password = get_password_hash(user.password)
    new_user = User(email=user.email, hashed_password=hashed_password, full_name=user.full_name)
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    access_token = create_access_token(data={"sub": new_user.id})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/auth/login", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == form_data.username))
    user = result.scalars().first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
        
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

# --- GENERATION ROUTES ---

@router.post("/generation/strategy", response_model=StrategyResponse)
async def generate_strategy(request: StrategyRequest, current_user: User = Depends(get_current_user)):
    try:
        # Agent 1: Enhance prompt
        prompt_pack = await PromptAgent.enrich_prompt(
            raw_input=request.raw_input,
            uploaded_asset_id=request.uploaded_asset_id
        )
        
        # Agent 2: Create generation strategies
        style_cards = await StrategyAgent.generate_strategy(prompt_pack)
        
        return StrategyResponse(
            prompt_pack=prompt_pack,
            generation_options=style_cards
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generation/dispatch", response_model=DispatchResponse)
async def dispatch_generation(
    request: DispatchRequest, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        response = await GenerationPipeline.dispatch_job(request, current_user.id, db)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.websocket("/stream")
async def websocket_endpoint(websocket: WebSocket, job_id: str):
    await manager.connect(websocket, job_id)
    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, job_id)

@router.get("/gallery", response_model=GalleryResponse)
async def get_gallery(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        stmt = (
            select(Generation, Prompt)
            .join(Prompt, Generation.prompt_id == Prompt.id)
            .where(Generation.user_id == current_user.id)
            .order_by(Generation.created_at.desc())
        )
        
        result = await db.execute(stmt)
        rows = result.all()
        
        items = []
        for gen, prompt in rows:
            output_url = gen.output_s3_url or "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop"
            items.append(GalleryItem(
                id=str(gen.id),
                output_url=output_url,
                prompt=prompt.enhanced_prompt,
                style_name=gen.selected_style_name,
                created_at=gen.created_at.isoformat() if gen.created_at else ""
            ))
            
        return GalleryResponse(items=items)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- SETTINGS ROUTES ---

from typing import List
from app.schemas import LLMConfigCreate, LLMConfigResponse
from app.models import LLMConfig

@router.get("/settings/llm", response_model=List[LLMConfigResponse])
async def get_llm_configs(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only Admin should technically access this, but for now we allow authenticated users
    result = await db.execute(select(LLMConfig))
    return result.scalars().all()

@router.post("/settings/llm", response_model=LLMConfigResponse)
async def create_or_update_llm_config(
    config: LLMConfigCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check if a config for this task_type and provider already exists
    stmt = select(LLMConfig).where(
        LLMConfig.task_type == config.task_type,
        LLMConfig.provider_name == config.provider_name
    )
    result = await db.execute(stmt)
    existing_config = result.scalars().first()
    
    if existing_config:
        existing_config.model_name = config.model_name
        if config.api_key:
            existing_config.api_key = config.api_key
        existing_config.api_base = config.api_base
        
        # If this is set to active, deactivate all others for this task type
        if config.is_active:
            await db.execute(
                LLMConfig.__table__.update()
                .where(LLMConfig.task_type == config.task_type)
                .values(is_active=0)
            )
            existing_config.is_active = 1
        else:
            existing_config.is_active = 0
            
        await db.commit()
        await db.refresh(existing_config)
        return existing_config
    else:
        new_config = LLMConfig(
            task_type=config.task_type,
            provider_name=config.provider_name,
            model_name=config.model_name,
            api_key=config.api_key,
            api_base=config.api_base,
            is_active=1 if config.is_active else 0
        )
        if config.is_active:
            await db.execute(
                LLMConfig.__table__.update()
                .where(LLMConfig.task_type == config.task_type)
                .values(is_active=0)
            )
        db.add(new_config)
        await db.commit()
        await db.refresh(new_config)
        return new_config

# --- ASSETS ROUTES ---
import os
import shutil
from fastapi import UploadFile, File
from app.models import UploadedAsset
from pydantic import BaseModel

class UploadResponse(BaseModel):
    asset_id: str
    url: str

@router.post("/assets/upload", response_model=UploadResponse)
async def upload_asset(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Ensure uploads directory exists
    os.makedirs("uploads", exist_ok=True)
    
    # Save file to disk
    file_extension = os.path.splitext(file.filename)[1]
    safe_filename = f"{current_user.id}_{os.urandom(8).hex()}{file_extension}"
    file_location = f"uploads/{safe_filename}"
    
    with open(file_location, "wb+") as file_object:
        shutil.copyfileobj(file.file, file_object)
        
    # Get file size
    file_size = os.path.getsize(file_location)
    
    # Save to database
    new_asset = UploadedAsset(
        user_id=current_user.id,
        s3_key=safe_filename,
        s3_bucket="local",
        file_size_bytes=file_size,
        mime_type=file.content_type or "application/octet-stream"
    )
    db.add(new_asset)
    await db.commit()
    await db.refresh(new_asset)
    
    # Return local URL
    return UploadResponse(
        asset_id=new_asset.id,
        url=f"http://localhost:8000/uploads/{safe_filename}"
    )
