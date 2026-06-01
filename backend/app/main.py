from dotenv import load_dotenv
load_dotenv()

from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.config import settings
from app.db import Base, engine, get_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Asynchronously create database tables in the configured PostgreSQL database
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    # Shutdown: Clean up connections
    await engine.dispose()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    lifespan=lifespan
)

# Import and include the API routers
from app.routes import router as api_router
from fastapi.staticfiles import StaticFiles

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.include_router(api_router, prefix=settings.API_V1_STR)

# Enable CORS for Next.js frontend calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "message": f"Welcome to the {settings.PROJECT_NAME} backend API",
        "docs_url": "/docs",
        "status": "ONLINE"
    }

@app.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    try:
        # Perform quick database check
        result = await db.execute(text("SELECT 1"))
        db_status = "HEALTHY" if result.scalar() == 1 else "UNHEALTHY"
    except Exception as e:
        db_status = f"UNHEALTHY: {str(e)}"
        
    return {
        "api_status": "HEALTHY",
        "database_status": db_status,
        "environment": "LOCAL"
    }
