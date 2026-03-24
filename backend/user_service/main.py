"""
User Service — FastAPI application entry point.
"""
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv

from shared.database import engine, Base
from .routes import router

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup (use Alembic in production)
    Base.metadata.create_all(bind=engine)
    print("✅ User Service: DB tables ready")
    yield
    print("🔴 User Service: shutting down")


app = FastAPI(
    title="User Service",
    description="Handles user registration, login, and profile management",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api/users", tags=["Users"])


@app.get("/")
def root():
    return {"service": "user-service", "status": "running"}
