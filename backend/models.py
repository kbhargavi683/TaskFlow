from sqlalchemy import Column, Integer, String, Enum, ForeignKey, TIMESTAMP, Boolean, text
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    profile_image = Column(String(255), nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    username = Column(String(50), unique=True, nullable=True)
    bio = Column(String(255), nullable=True)
    timezone = Column(String(50), default="Asia/Kolkata")

    # --- General Settings ---
    language = Column(String(20), default="en-US")
    country = Column(String(50), default="India")
    date_format = Column(String(20), default="DD/MM/YYYY")
    week_start = Column(String(15), default="Monday")
    default_task_status = Column(String(20), default="todo")
    task_sorting = Column(String(20), default="due_date")
    sorting_order = Column(String(10), default="asc")
    default_task_priority = Column(String(10), default="medium")
    auto_save = Column(Boolean, default=True)
    confirm_delete = Column(Boolean, default=True)
    show_completed = Column(Boolean, default=True)

    # Relationships
    tasks = relationship("Task", foreign_keys="[Task.user_id]", back_populates="owner", cascade="all, delete")
    assigned_tasks = relationship("Task", foreign_keys="[Task.assigned_to]", back_populates="assignee")
    teams_led = relationship("Team", back_populates="leader")


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    status = Column(Enum("todo", "progress", "done", default="todo"))
    priority = Column(String(10), default="medium")       
    due_date = Column(String(30), nullable=True)        
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    completed_at = Column(TIMESTAMP, nullable=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="SET NULL"), nullable=True)
    assigned_to = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    owner = relationship("User", foreign_keys=[user_id], back_populates="tasks")
    assignee = relationship("User", foreign_keys=[assigned_to], back_populates="assigned_tasks")
    team = relationship("Team", back_populates="tasks")


class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    leader_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))

    # Relationships
    leader = relationship("User", back_populates="teams_led")
    tasks = relationship("Task", back_populates="team")
    members = relationship("TeamMember", back_populates="team", cascade="all, delete")


class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(Enum("leader", "member", default="member"))
    joined_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))

    # Relationships
    team = relationship("Team", back_populates="members")
    user = relationship("User")