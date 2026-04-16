from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.auth import service as auth_service, schemas
from app.core.security import create_access_token
from app.users import service as user_service
# FIX 1: Import the user schemas to create the object the service expects
from app.users import schemas as user_schemas 

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=schemas.LoginResponse)
def register(request: schemas.RegisterRequest, db: Session = Depends(get_db)):
    # Check if username exists
    if user_service.get_user_by_username(db, request.username):
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # FIX 2: Create the UserCreate object that the service expects
    new_user_data = user_schemas.UserCreate(
        username=request.username,
        email=request.email,
        password=request.password
    )
    
    # FIX 3: Pass the object to the service (this fixes the TypeError)
    user = user_service.create_user(db=db, user=new_user_data)
    
    # FIX 4: Change "user_id" to "sub" so decode_token can find it
    token = create_access_token({"sub": str(user.id)})
    return schemas.LoginResponse(access_token=token)


@router.post("/login", response_model=schemas.LoginResponse)
def login(request: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = auth_service.authenticate_user(db, request.username, request.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    
    token = create_access_token({"sub": str(user.id)})
    return schemas.LoginResponse(access_token=token)