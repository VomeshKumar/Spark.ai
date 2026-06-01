from typing import List
from app.services.llm_provider import LLMProvider
from app.schemas import PromptPack, StyleCard
from app.models import OutputType
import uuid

class StrategyAgent:
    """
    Agent #2: Generation Strategy.
    Takes the structured output from Agent #1 and synthesizes multiple unique stylistic pathways,
    complete with execution cost, runtime estimates, and model routing parameters.
    """
    
    SYSTEM_PROMPT = """
You are the Generation Strategy AI for a creative studio application.
The user has provided an enhanced image prompt. Your goal is to synthesize EXACTLY 5 distinct stylistic options (Style Cards) that the user can choose from.

Output MUST be a JSON object with a single key "options" containing an array of 5 objects matching this structure:
{
  "options": [
    {
      "style_name": "Name of the style (e.g. Cinematic Realism, Anime, 3D Render)",
      "preview_description": "A 1-sentence vivid description of how this style will look.",
      "estimated_time_seconds": 8,
      "cost_credits": 2,
      "recommended_output": "IMAGE",  // can be IMAGE, AVATAR, or VIDEO
      "recommended_model": "Flux.1 Dev"
    }
  ]
}

Ensure the 5 styles are highly diverse (e.g., realistic, animated, sci-fi, stylized, cinematic).
Credit costs should be 1-3 for images, 5-10 for videos.
    """

    @classmethod
    async def generate_strategy(cls, prompt_pack: PromptPack) -> List[StyleCard]:
        user_prompt = f"Enhanced Prompt Payload:\n{prompt_pack.model_dump_json()}"

        result = await LLMProvider.generate_chat_completion(
            system_prompt=cls.SYSTEM_PROMPT,
            user_prompt=user_prompt,
            temperature=0.8
        )
        
        style_cards = []
        options = result.get("options", [])
        
        # Fallback if LLM fails to structure correctly
        if not options or not isinstance(options, list):
            options = [
                {
                    "style_name": "Standard Realism",
                    "preview_description": "A standard, highly realistic rendering.",
                    "estimated_time_seconds": 5,
                    "cost_credits": 1,
                    "recommended_output": "IMAGE",
                    "recommended_model": "SDXL"
                }
            ]

        # Map to Pydantic objects, injecting unique option IDs
        for idx, opt in enumerate(options):
            try:
                # Safely map string output types to ENUM
                out_type_str = str(opt.get("recommended_output", "IMAGE")).upper()
                if out_type_str not in ["IMAGE", "AVATAR", "VIDEO"]:
                    out_type_str = "IMAGE"
                    
                card = StyleCard(
                    option_id=f"opt_{uuid.uuid4().hex[:8]}",
                    style_name=opt.get("style_name", f"Style Option {idx+1}"),
                    preview_description=opt.get("preview_description", "A beautiful generated output."),
                    estimated_time_seconds=int(opt.get("estimated_time_seconds", 5)),
                    cost_credits=int(opt.get("cost_credits", 1)),
                    recommended_output=OutputType(out_type_str),
                    recommended_model=opt.get("recommended_model", "Standard Model")
                )
                style_cards.append(card)
            except Exception:
                continue
                
        # Ensure at least one option is returned
        if not style_cards:
            style_cards.append(StyleCard(
                option_id=f"opt_fallback",
                style_name="Fallback Realistic",
                preview_description="Fallback rendering option.",
                estimated_time_seconds=5,
                cost_credits=1,
                recommended_output=OutputType.IMAGE,
                recommended_model="SDXL"
            ))

        return style_cards
