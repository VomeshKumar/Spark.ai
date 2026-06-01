import asyncio
from app.db import engine
from sqlalchemy import text

async def alter():
    async with engine.begin() as conn:
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS hashed_password VARCHAR;"))
        # We also need to set a default for existing users to prevent null constraint issues later
        await conn.execute(text("UPDATE users SET hashed_password = 'temp' WHERE hashed_password IS NULL;"))
        await conn.execute(text("ALTER TABLE users ALTER COLUMN hashed_password SET NOT NULL;"))

if __name__ == "__main__":
    asyncio.run(alter())
