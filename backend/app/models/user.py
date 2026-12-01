from typing import Literal

from pydantic import BaseModel, Field, field_validator

Role = Literal["candidate", "recruiter", "admin"]
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class _EmailModel(BaseModel):
    email: str = Field(pattern=EMAIL_PATTERN, max_length=120)

    @field_validator("email")
    @classmethod
    def lower(cls, v: str) -> str:
        return v.strip().lower()


class RegisterRequest(_EmailModel):
    name: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=6, max_length=72)
    role: Role = "candidate"


class LoginRequest(_EmailModel):
    password: str
    role: Role | None = Field(None, description="The portal the user chose to sign in to; omitted means any")


class DemoRequest(BaseModel):
    role: Role


class AnswerRequest(BaseModel):
    answer: str = Field(min_length=1, max_length=4000)


class BulletRequest(BaseModel):
    bullet: str = Field(min_length=5, max_length=600)
    role: str = ""


def public_user(user: dict) -> dict:
    return {k: user[k] for k in ("id", "name", "email", "role", "created_at") if k in user}
