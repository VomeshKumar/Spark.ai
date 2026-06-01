import uuid
import logging
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models import User, Prompt, Generation, GenerationJob, JobStatus, OutputType
from app.schemas import DispatchRequest, DispatchResponse
from app.services.websocket_manager import manager

logger = logging.getLogger(__name__)

import litellm
from app.db import AsyncSessionLocal

async def run_gpu_worker(job_id: str, generation_id: str, enhanced_prompt: str):
    """Background task to generate a real image using DALL-E 3."""
    logger.info(f"Worker started for job {job_id}")
    
    # Broadcast 'Generating...' state
    await manager.broadcast_to_job(job_id, {
        "event": "job_progress",
        "job_id": job_id,
        "data": {
            "progress_percent": 50,
            "active_step": 1,
            "total_steps": 2,
            "phase": "DALL-E 3 INFERENCE"
        }
    })
    
    try:
        # Fetch dynamic config for Image Generation
        from app.models import LLMConfig, TaskType
        async with AsyncSessionLocal() as db_session:
            result = await db_session.execute(select(LLMConfig).where(LLMConfig.task_type == TaskType.IMAGE, LLMConfig.is_active == 1))
            active_config = result.scalars().first()
            
        if not active_config:
            raise ValueError("No active IMAGE LLM configuration found in settings.")
            
        kwargs = {
            "prompt": enhanced_prompt,
            "model": active_config.model_name
        }
        if active_config.api_key:
            kwargs["api_key"] = active_config.api_key
        if active_config.api_base:
            kwargs["api_base"] = active_config.api_base

        # Call litellm wrapper using dynamically resolved keys
        response = await litellm.aimage_generation(**kwargs)
        output_url = response.data[0].url
        
        # Save output URL to DB
        async with AsyncSessionLocal() as db_session:
            result = await db_session.execute(select(Generation).where(Generation.id == generation_id))
            gen_record = result.scalars().first()
            if gen_record:
                gen_record.output_url = output_url
            
            job_result = await db_session.execute(select(GenerationJob).where(GenerationJob.id == job_id))
            job_record = job_result.scalars().first()
            if job_record:
                job_record.status = JobStatus.COMPLETED
                
            await db_session.commit()

        # Broadcast completion
        await manager.broadcast_to_job(job_id, {
            "event": "job_completed",
            "job_id": job_id,
            "data": {
                "output_url": output_url,
                "metadata": {
                    "dimensions": "1024x1024",
                    "format": "png",
                    "model": "dall-e-3"
                }
            }
        })
        logger.info(f"Worker completed job {job_id} successfully.")
        
    except Exception as e:
        logger.error(f"Job {job_id} failed: {e}")
        async with AsyncSessionLocal() as db_session:
            job_result = await db_session.execute(select(GenerationJob).where(GenerationJob.id == job_id))
            job_record = job_result.scalars().first()
            if job_record:
                job_record.status = JobStatus.FAILED
            await db_session.commit()
            
        await manager.broadcast_to_job(job_id, {
            "event": "job_failed",
            "job_id": job_id,
            "data": {"error": str(e)}
        })

class GenerationPipeline:
    @classmethod
    async def dispatch_job(cls, request: DispatchRequest, user_id: str, db: AsyncSession) -> DispatchResponse:
        logger.info(f"Dispatching job for user {user_id}. Style option: {request.selected_option_id}")
        
        # 1. User is authenticated via JWT, fetch their balance
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalars().first()
        if not user:
            raise ValueError("Authenticated user not found in database")
            
        # 2. Persist Prompt
        prompt = Prompt(
            raw_user_input=request.prompt_pack.enhanced_prompt, # Using enhanced as raw for simplicity
            enhanced_prompt=request.prompt_pack.enhanced_prompt,
            style_tags=request.prompt_pack.style_tags or [],
            camera_settings=request.prompt_pack.camera_settings or [],
        )
        db.add(prompt)
        await db.flush() # get prompt.id
        
        # 3. Create Generation tracking record
        generation = Generation(
            user_id=user.id,
            prompt_id=prompt.id,
            output_type=OutputType(request.output_type),
            aspect_ratio=request.aspect_ratio,
            selected_style_name=request.selected_option_id,
            cost_credits=2 # mock cost
        )
        db.add(generation)
        await db.flush()
        
        # 4. Create Job Record
        job_id = str(uuid.uuid4())
        job = GenerationJob(
            id=job_id,
            generation_id=generation.id,
            status=JobStatus.QUEUED,
            queue_priority=1
        )
        db.add(job)
        
        # Deduct credits
        user.credits_balance -= 2
        
        await db.commit()
        
        # 5. Spawn background worker for real DALL-E 3 inference
        asyncio.create_task(run_gpu_worker(job_id, generation.id, request.prompt_pack.enhanced_prompt))
        
        ws_url = f"ws://localhost:8000/api/v1/stream?job_id={job_id}"
        
        return DispatchResponse(
            job_id=job_id,
            status=JobStatus.QUEUED.value,
            credits_remaining=user.credits_balance,
            queue_position=1,
            websocket_stream_url=ws_url
        )
