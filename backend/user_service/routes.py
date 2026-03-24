"""
User Service — FastAPI route handlers.
Replaces userController.js and userRoutes.js.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import sys, os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from shared.database import get_db
from shared.auth import hash_password, verify_password, create_access_token, get_current_user
from shared.email_service import send_welcome_email
from .models import User
from .schemas import UserRegister, UserLogin, UserUpdate, UserResponse, AuthResponse

router = APIRouter()


# ── POST /api/users/signup ──────────────────────────────────────────────────────
@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already exists with this email")

    user = User(
        name=payload.name,
        email=payload.email,
        password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Send welcome email asynchronously (fire & forget)
    try:
        await send_welcome_email(user.email, user.name)
    except Exception:
        pass  # Don't fail registration if email fails

    token = create_access_token(str(user.id), user.role)
    return {"success": True, "token": token, "data": UserResponse.model_validate(user)}


# ── POST /api/users/login ───────────────────────────────────────────────────────
@router.post("/login", response_model=AuthResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    token = create_access_token(str(user.id), user.role)
    return {"success": True, "token": token, "data": UserResponse.model_validate(user)}


# ── GET /api/users/profile ──────────────────────────────────────────────────────
@router.get("/profile", response_model=UserResponse)
def get_profile(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse.model_validate(user)


# ── PUT /api/users/profile ──────────────────────────────────────────────────────
@router.put("/profile", response_model=AuthResponse)
def update_profile(
    payload: UserUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.name is not None:
        user.name = payload.name
    if payload.bio is not None:
        user.bio = payload.bio
    if payload.profile_image is not None:
        user.profile_image = payload.profile_image
    if payload.password:
        user.password = hash_password(payload.password)

    db.commit()
    db.refresh(user)

    token = create_access_token(str(user.id), user.role)
    return {"success": True, "token": token, "data": UserResponse.model_validate(user)}


# ── GET /api/users/{user_id} ────────────────────────────────────────────────────
# Internal route used by other services
@router.get("/{user_id}", response_model=UserResponse)
def get_user_by_id(user_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse.model_validate(user)


# ── GET /api/users/health ───────────────────────────────────────────────────────
@router.get("/health")
def health():
    return {"status": "ok", "service": "user-service"}
