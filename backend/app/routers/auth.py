from fastapi import APIRouter, Depends, HTTPException

from app.database.mongodb import db
from app.models.user import DemoRequest, LoginRequest, RegisterRequest, public_user
from app.security import create_token, current_user, hash_password, verify_password
from app.services.demo_data import demo_user

router = APIRouter(prefix="/api/auth", tags=["auth"])
PORTAL_NAMES = {"candidate": "Candidate", "recruiter": "Recruiter", "admin": "Placement Cell"}


def _session(user: dict) -> dict:
    return {"token": create_token(user), "user": public_user(user)}


@router.post("/register")
async def register(body: RegisterRequest):
    if await db.users.find_one({"email": body.email}):
        raise HTTPException(409, "An account with this email already exists. Please log in.")
    if body.role == "admin":
        raise HTTPException(403, "Admin accounts can't self-register.")
    user = await db.users.insert({
        "name": body.name.strip(), "email": body.email, "role": body.role,
        "password_hash": hash_password(body.password),
    })
    return _session(user)


@router.post("/login")
async def login(body: LoginRequest):
    user = await db.users.find_one({"email": body.email})
    if not user or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(401, "Incorrect email or password.")
    # admins (placement cell) may open any portal; everyone else must pick the portal their account belongs to
    if body.role and body.role != user["role"] and user["role"] != "admin":
        raise HTTPException(403, f"This is a {PORTAL_NAMES[user['role']]} account. "
                                 f"Go back and choose {PORTAL_NAMES[user['role']]} to sign in.")
    return _session(user)


@router.post("/demo")
async def demo_login(body: DemoRequest):
    """One-click demo accounts so judges/visitors can explore each portal."""
    return _session(await demo_user(body.role))


@router.get("/me")
async def me(user: dict = Depends(current_user)):
    return public_user(user)
