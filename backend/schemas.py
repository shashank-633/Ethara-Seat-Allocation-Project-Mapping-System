from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import date, datetime


# ---- Employee Schemas ----
class EmployeeCreate(BaseModel):
    employee_code: str
    name: str
    email: str
    department: str
    role: str
    joining_date: date
    status: Optional[str] = "Active"
    project_id: Optional[int] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        if "@" not in v:
            raise ValueError("Invalid email")
        return v


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    department: Optional[str] = None
    role: Optional[str] = None
    joining_date: Optional[date] = None
    status: Optional[str] = None
    project_id: Optional[int] = None


class EmployeeResponse(BaseModel):
    id: int
    employee_code: str
    name: str
    email: str
    department: str
    role: str
    joining_date: date
    status: str
    project_id: Optional[int] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class EmployeeListResponse(BaseModel):
    total: int
    employees: List[EmployeeResponse]


# ---- Project Schemas ----
class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    manager_name: Optional[str] = None
    status: Optional[str] = "Active"


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    manager_name: Optional[str] = None
    status: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    manager_name: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class ProjectListResponse(BaseModel):
    total: int
    projects: List[ProjectResponse]


# ---- Seat Schemas ----
class SeatCreate(BaseModel):
    floor: int
    zone: str
    bay: str
    seat_number: str
    status: Optional[str] = "Available"


class SeatUpdate(BaseModel):
    status: Optional[str] = None


class SeatResponse(BaseModel):
    id: int
    floor: int
    zone: str
    bay: str
    seat_number: str
    status: str
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class SeatListResponse(BaseModel):
    total: int
    seats: List[SeatResponse]


class SeatAllocateRequest(BaseModel):
    employee_id: int
    seat_id: int


class SeatAllocateResponse(BaseModel):
    id: int
    employee_id: int
    seat_id: int
    project_id: Optional[int] = None
    allocation_status: str
    allocation_date: date
    released_date: Optional[date] = None

    model_config = {"from_attributes": True}


class SeatReleaseRequest(BaseModel):
    employee_id: int


# ---- Dashboard Schemas ----
class DashboardSummary(BaseModel):
    total_employees: int
    total_seats: int
    occupied_seats: int
    available_seats: int
    reserved_seats: int
    pending_allocation: int


class ProjectUtilization(BaseModel):
    project_id: int
    project_name: str
    total_allocated: int


class FloorUtilization(BaseModel):
    floor: int
    total_seats: int
    occupied: int
    available: int
    occupancy_percentage: float


class DashboardResponse(BaseModel):
    summary: DashboardSummary
    project_utilization: List[ProjectUtilization]
    floor_utilization: List[FloorUtilization]


# ---- AI Schemas ----
class AIQueryRequest(BaseModel):
    query: str


class AIQueryResponse(BaseModel):
    answer: str
