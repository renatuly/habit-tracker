import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.database import Base, engine
from app.users.router import router as users_router
from app.habits.router import router as habits_router
from app.groups.router import router as groups_router
from app.friendships.router import router as friendships_router
from app.auth.router import router as auth_router
from app.chats.router import router as chat_router
from dotenv import load_dotenv
app = FastAPI()


if not os.path.exists("static/profile_pics"):
    os.makedirs("static/profile_pics")
app.mount("/static", StaticFiles(directory="static"), name="static")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup() -> None:
    # Ensure SQLAlchemy models are imported so Base.metadata is populated.
    # Then create tables if they don't exist yet (useful for local dev).
    from app.users import models as _users_models  # noqa: F401
    from app.habits import models as _habits_models  # noqa: F401
    from app.groups import models as _groups_models  # noqa: F401
    from app.friendships import models as _friendships_models  # noqa: F401
    from app.chats import models as _chat_models

    Base.metadata.create_all(bind=engine)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(habits_router)
app.include_router(groups_router)
app.include_router(friendships_router)
app.include_router(chat_router)