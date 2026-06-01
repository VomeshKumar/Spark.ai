import asyncio
from app.db import engine, Base
from app.models import LLMConfig

async def main():
    async with engine.begin() as conn:
        # Create all tables that don't exist yet
        await conn.run_sync(Base.metadata.create_all)
        print("Successfully created missing tables.")

if __name__ == "__main__":
    asyncio.run(main())
