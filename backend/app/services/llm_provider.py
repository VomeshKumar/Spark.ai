import json
import logging
from litellm import acompletion
from app.config import settings

logger = logging.getLogger(__name__)

class LLMProvider:
    """
    A unified interface for LLM requests using litellm.
    Supports any model (e.g. gpt-4o, claude-3-opus, gemini-1.5-pro).
    """
    
    @staticmethod
    async def generate_chat_completion(
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.7,
        max_tokens: int = 1024,
        response_format: str = "json_object"
    ) -> dict:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]
        
        # Fetch dynamic config
        from app.db import AsyncSessionLocal
        from app.models import LLMConfig, TaskType
        from sqlalchemy.future import select
        
        async with AsyncSessionLocal() as db_session:
            result = await db_session.execute(select(LLMConfig).where(LLMConfig.task_type == TaskType.TEXT, LLMConfig.is_active == 1))
            active_config = result.scalars().first()
            
        if not active_config:
            raise ValueError("No active TEXT LLM configuration found in settings.")
            
        # Determine litellm specific kwargs
        kwargs = {
            "model": active_config.model_name,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }
        
        if active_config.api_key:
            kwargs["api_key"] = active_config.api_key
        if active_config.api_base:
            kwargs["api_base"] = active_config.api_base
        
        if response_format == "json_object":
            kwargs["response_format"] = {"type": "json_object"}
            
        try:
            response = await acompletion(**kwargs)
            content = response.choices[0].message.content
            
            if response_format == "json_object":
                try:
                    return json.loads(content)
                except json.JSONDecodeError:
                    logger.error(f"Failed to decode LLM response as JSON: {content}")
                    if "```json" in content:
                        clean_content = content.split("```json")[1].split("```")[0].strip()
                        return json.loads(clean_content)
                    return {"error": "Invalid JSON returned by model", "raw": content}
            
            return {"text": content}
            
        except Exception as e:
            logger.error(f"Exception during litellm call: {str(e)}")
            return {"error": str(e)}
