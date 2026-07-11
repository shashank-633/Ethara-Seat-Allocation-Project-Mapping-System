from sqlalchemy import Column, Integer, String, Date, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from database import Base


class EmploymentStatus(str, enum.Enum):
    ACTIVE = "Active"
    INACTIVE = "Inactive"
    PENDING = "Pending"


class SeatStatus(str, enum.Enum):
    AVAILABLE = "Available"
    OCCUPIED = "Occupied"
    RESERVED = "Reserved"
    MAINTENANCE = "Maintenance"


class AllocationStatus(str, enum.Enum):
    ACTIVE = "Active"
    RELEASED = "Released"


class ProjectStatus(str, enum.Enum):
    ACTIVE = "Active"
    COMPLETED = "Completed"
    ON_HOLD = "On Hold"


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    employee_code = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, nullable=False, index=True)
    department = Column(String(100), nullable=False)
    role = Column(String(100), nullable=False)
    joining_date = Column(Date, nullable=False)
    status = Column(String(20), default=EmploymentStatus.ACTIVE.value)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    project = relationship("Project", back_populates="employees")
    seat_allocations = relationship("SeatAllocation", back_populates="employee")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    manager_name = Column(String(100), nullable=True)
    status = Column(String(20), default=ProjectStatus.ACTIVE.value)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    employees = relationship("Employee", back_populates="project")
    seat_allocations = relationship("SeatAllocation", back_populates="project")


class Seat(Base):
    __tablename__ = "seats"

    id = Column(Integer, primary_key=True, index=True)
    floor = Column(Integer, nullable=False)
    zone = Column(String(10), nullable=False)
    bay = Column(String(10), nullable=False)
    seat_number = Column(String(20), nullable=False)
    status = Column(String(20), default=SeatStatus.AVAILABLE.value)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    seat_allocations = relationship("SeatAllocation", back_populates="seat")


class SeatAllocation(Base):
    __tablename__ = "seat_allocations"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    seat_id = Column(Integer, ForeignKey("seats.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    allocation_status = Column(String(20), default=AllocationStatus.ACTIVE.value)
    allocation_date = Column(Date, nullable=False)
    released_date = Column(Date, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    employee = relationship("Employee", back_populates="seat_allocations")
    seat = relationship("Seat", back_populates="seat_allocations")
    project = relationship("Project", back_populates="seat_allocations")
