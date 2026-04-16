# init_db.py
from app.core.database import Base, engine
from app.users import models
from app.habits import models as habits_models  # if you have other models
from app.friendships import models as friendships_models  # etc.

# This will create all tables defined in SQLAlchemy models
Base.metadata.create_all(bind=engine)

print("✅ Database tables created/updated successfully!")