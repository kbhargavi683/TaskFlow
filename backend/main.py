from fastapi import FastAPI, Depends, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel, EmailStr
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from datetime import datetime
import shutil
import os
import mimetypes

from database import get_db, engine, Base
from models import User, Task, Team, TeamMember
from auth import hash_password, verify_password, create_access_token, get_current_user

# Fix MIME types for Windows CSS/JS serving
mimetypes.init()
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("image/svg+xml", ".svg")

app = FastAPI(title="TaskFlow API")
Base.metadata.create_all(bind=engine)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware to guarantee correct MIME types
@app.middleware("http")
async def fix_mime_types(request, call_next):
    response = await call_next(request)
    path = request.url.path.lower()
    if path.endswith(".css"):
        response.headers["Content-Type"] = "text/css; charset=utf-8"
    elif path.endswith(".js"):
        response.headers["Content-Type"] = "application/javascript; charset=utf-8"
    elif path.endswith(".svg"):
        response.headers["Content-Type"] = "image/svg+xml"
    return response

# Static files for uploads
if not os.path.exists("uploads"):
    os.makedirs("uploads")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Proper MIME static files for frontend
class ProperMimeStaticFiles(StaticFiles):
    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        if path.endswith(".css"):
            response.headers["Content-Type"] = "text/css; charset=utf-8"
        elif path.endswith(".js"):
            response.headers["Content-Type"] = "application/javascript; charset=utf-8"
        return response

app.mount("/app", ProperMimeStaticFiles(directory="../frontend", html=True), name="frontend")

@app.get("/")
def read_root():
    return FileResponse("../frontend/index.html")

# --- SCHEMAS ---
class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    username: Optional[str] = None
    bio: Optional[str] = None
    timezone: Optional[str] = None

class PasswordChange(BaseModel):
    current_password: str
    new_password: str

class UserSettingsUpdate(BaseModel):
    language: Optional[str] = None
    country: Optional[str] = None
    date_format: Optional[str] = None
    week_start: Optional[str] = None
    default_task_status: Optional[str] = None
    task_sorting: Optional[str] = None
    sorting_order: Optional[str] = None
    default_task_priority: Optional[str] = None
    auto_save: Optional[bool] = None
    confirm_delete: Optional[bool] = None
    show_completed: Optional[bool] = None

class TaskCreate(BaseModel):
    title: str
    team_id: Optional[int] = None
    assigned_to: Optional[int] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None

class TeamCreate(BaseModel):
    name: str

class MemberAdd(BaseModel):
    email: EmailStr

# --- AUTH & PROFILE ROUTES ---
@app.post("/api/signup")
def signup(payload: UserSignup, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "User created successfully"}

@app.post("/api/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": str(user.id)})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "name": user.name, "email": user.email}
    }

@app.get("/api/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "profile_image": current_user.profile_image,
        "username": current_user.username or "",
        "bio": current_user.bio or "",
        "timezone": current_user.timezone or "Asia/Kolkata",
        "language": current_user.language or "en-US",
        "country": current_user.country or "India",
        "date_format": current_user.date_format or "DD/MM/YYYY",
        "week_start": current_user.week_start or "Monday",
        "default_task_status": current_user.default_task_status or "todo",
        "task_sorting": current_user.task_sorting or "due_date",
        "sorting_order": current_user.sorting_order or "asc",
        "default_task_priority": current_user.default_task_priority or "medium",
        "auto_save": bool(current_user.auto_save),
        "confirm_delete": bool(current_user.confirm_delete),
        "show_completed": bool(current_user.show_completed)
    }

@app.put("/api/users/settings")
def update_settings(payload: UserSettingsUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    data = payload.dict(exclude_unset=True)
    for key, value in data.items():
        setattr(current_user, key, value)
    db.commit()
    db.refresh(current_user)
    return {"message": "Settings saved successfully"}

@app.post("/api/users/reset-settings")
def reset_settings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    current_user.language = "en-US"
    current_user.country = "India"
    current_user.date_format = "DD/MM/YYYY"
    current_user.week_start = "Monday"
    current_user.default_task_status = "todo"
    current_user.task_sorting = "due_date"
    current_user.sorting_order = "asc"
    current_user.default_task_priority = "medium"
    current_user.auto_save = True
    current_user.confirm_delete = True
    current_user.show_completed = True
    db.commit()
    return {"message": "Settings reset to defaults"}

@app.put("/api/users/profile")
def update_profile(payload: ProfileUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if payload.name: current_user.name = payload.name
    if payload.username is not None: current_user.username = payload.username
    if payload.bio is not None: current_user.bio = payload.bio
    if payload.timezone: current_user.timezone = payload.timezone
    db.commit()
    db.refresh(current_user)
    return {"message": "Profile updated successfully"}

@app.put("/api/users/change-password")
def change_password(payload: PasswordChange, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password changed successfully"}

@app.delete("/api/users/delete-account")
def delete_account(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db.delete(current_user)
    db.commit()
    return {"message": "Account deleted successfully"}

@app.post("/api/users/upload-image")
def upload_profile_image(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    upload_dir = "uploads"
    if not os.path.exists(upload_dir):
        os.makedirs(upload_dir)
    file_extension = os.path.splitext(file.filename)[1]
    unique_filename = f"user_{current_user.id}_{int(datetime.now().timestamp())}{file_extension}"
    file_location = os.path.join(upload_dir, unique_filename)
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    current_user.profile_image = f"/uploads/{unique_filename}"
    db.commit()
    db.refresh(current_user)
    return {"message": "Image uploaded successfully", "image_url": current_user.profile_image}

@app.delete("/api/users/delete-image")
def delete_profile_image(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.profile_image:
        file_path = current_user.profile_image.lstrip('/')
        if os.path.exists(file_path):
            os.remove(file_path)
    current_user.profile_image = None
    db.commit()
    return {"message": "Profile image deleted successfully"}

# --- TEAMS ROUTES ---
@app.post("/api/teams")
def create_team(payload: TeamCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    team = Team(name=payload.name, leader_id=current_user.id)
    db.add(team)
    db.commit()
    db.refresh(team)

    member = TeamMember(team_id=team.id, user_id=current_user.id, role="leader")
    db.add(member)
    db.commit()
    return {"message": "Team created", "team_id": team.id}

@app.get("/api/teams")
def list_teams(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    member_rows = db.query(TeamMember).filter(TeamMember.user_id == current_user.id).all()
    team_ids = [m.team_id for m in member_rows]
    teams = db.query(Team).filter(Team.id.in_(team_ids)).all() if team_ids else []

    result = []
    for team in teams:
        memberships = db.query(TeamMember).filter(TeamMember.team_id == team.id).all()
        members = []
        for m in memberships:
            u = db.query(User).filter(User.id == m.user_id).first()
            if u:
                members.append({
                    "user_id": u.id,
                    "name": u.name,
                    "email": u.email,
                    "role": m.role,
                })

        team_tasks = db.query(Task).filter(Task.team_id == team.id).all()
        total_tasks = len(team_tasks)
        done_tasks = len([t for t in team_tasks if t.status == "done"])

        progress = []
        for mem in members:
            mtasks = [t for t in team_tasks if t.assigned_to == mem["user_id"]]
            mdone = len([t for t in mtasks if t.status == "done"])
            progress.append({
                "user_id": mem["user_id"],
                "name": mem["name"],
                "done": mdone,
                "total": len(mtasks)
            })

        result.append({
            "id": team.id,
            "name": team.name,
            "leader_id": team.leader_id,
            "is_leader": team.leader_id == current_user.id,
            "created_at": team.created_at,
            "members": members,
            "stats": {
                "total_members": len(members),
                "total_tasks": total_tasks,
                "done_tasks": done_tasks,
            },
            "progress": progress,
        })
    return result

@app.post("/api/teams/{team_id}/members")
def add_member(team_id: int, payload: MemberAdd, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    leader_check = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == current_user.id,
        TeamMember.role == "leader"
    ).first()
    if not leader_check:
        raise HTTPException(status_code=403, detail="Only team leader can add members")

    user_to_add = db.query(User).filter(User.email == payload.email).first()
    if not user_to_add:
        raise HTTPException(status_code=404, detail="User not found with this email")

    existing = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == user_to_add.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already in team")

    new_member = TeamMember(team_id=team_id, user_id=user_to_add.id, role="member")
    db.add(new_member)
    db.commit()
    return {"message": f"{user_to_add.name} added to team"}

@app.delete("/api/teams/{team_id}")
def delete_team(team_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    if team.leader_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only team leader can delete team")

    # Delete ALL tasks belonging to this team
    db.query(Task).filter(Task.team_id == team_id).delete(synchronize_session=False)
    db.query(TeamMember).filter(TeamMember.team_id == team_id).delete(synchronize_session=False)
    db.delete(team)
    db.commit()
    return {"message": "Team and its tasks deleted successfully"}

@app.delete("/api/teams/{team_id}/members/{member_user_id}")
def remove_member(team_id: int, member_user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    if team.leader_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only team leader can remove members")
    if member_user_id == team.leader_id:
        raise HTTPException(status_code=400, detail="Leader cannot be removed")

    membership = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == member_user_id
    ).first()
    if not membership:
        raise HTTPException(status_code=404, detail="Member not found")

    # Delete tasks assigned to this member in this team
    db.query(Task).filter(
        Task.team_id == team_id,
        Task.assigned_to == member_user_id
    ).delete(synchronize_session=False)

    db.delete(membership)
    db.commit()
    return {"message": "Member removed and their team tasks deleted"}

# --- TASKS ROUTES ---
@app.get("/api/tasks")
def list_tasks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    tasks = db.query(Task).filter(
        (Task.user_id == current_user.id) | (Task.assigned_to == current_user.id)
    ).all()

    result = []
    for t in tasks:
        item = {
            "id": t.id,
            "user_id": t.user_id,
            "title": t.title,
            "status": t.status,
            "priority": t.priority,
            "due_date": t.due_date,
            "completed_at": t.completed_at,
            "created_at": t.created_at,
            "team_id": t.team_id,
            "assigned_to": t.assigned_to,
        }
        if t.team_id:
            team = db.query(Team).filter(Team.id == t.team_id).first()
            item["team_name"] = team.name if team else None

        if t.assigned_to and t.assigned_to != t.user_id:
            assignee = db.query(User).filter(User.id == t.assigned_to).first()
            creator = db.query(User).filter(User.id == t.user_id).first()
            item["assigned_to_name"] = assignee.name if assignee else None
            item["assigned_by_name"] = creator.name if creator else None

        result.append(item)
    return result

@app.post("/api/tasks")
def create_task(payload: TaskCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Validate team assignment if team_id provided
    if payload.team_id:
        membership = db.query(TeamMember).filter(
            TeamMember.team_id == payload.team_id,
            TeamMember.user_id == current_user.id
        ).first()
        if not membership:
            raise HTTPException(status_code=403, detail="You are not a member of this team")

        if payload.assigned_to:
            assignee = db.query(TeamMember).filter(
                TeamMember.team_id == payload.team_id,
                TeamMember.user_id == payload.assigned_to
            ).first()
            if not assignee:
                raise HTTPException(status_code=400, detail="Assigned user is not a member of this team")

    final_status = payload.status or current_user.default_task_status or "todo"
    final_priority = (payload.priority or current_user.default_task_priority or "medium").lower()

    task = Task(
        user_id=current_user.id,
        title=payload.title,
        status=final_status,
        priority=final_priority,
        due_date=payload.due_date,
        team_id=payload.team_id,
        assigned_to=payload.assigned_to,
        completed_at=datetime.utcnow() if final_status == "done" else None
    )

    db.add(task)
    db.commit()
    db.refresh(task)
    return task

@app.put("/api/tasks/{task_id}")
def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.user_id != current_user.id and task.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this task")

    if payload.title:
        task.title = payload.title
    if payload.status:
        if payload.status == "done" and task.status != "done":
            task.completed_at = datetime.utcnow()
        elif payload.status != "done":
            task.completed_at = None
        task.status = payload.status
    if payload.priority:
        task.priority = payload.priority.lower()
    if payload.due_date is not None:
        task.due_date = payload.due_date

    db.commit()
    db.refresh(task)
    return task

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found or not authorized")
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}
