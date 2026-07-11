from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models import Employee, Seat, SeatAllocation, Project, AllocationStatus, SeatStatus
from schemas import (
    DashboardSummary, ProjectUtilization, FloorUtilization, DashboardResponse
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_employees = db.query(Employee).filter(Employee.status != "Inactive").count()
    total_seats = db.query(Seat).count()
    occupied_seats = db.query(Seat).filter(Seat.status == SeatStatus.OCCUPIED.value).count()
    available_seats = db.query(Seat).filter(Seat.status == SeatStatus.AVAILABLE.value).count()
    reserved_seats = db.query(Seat).filter(Seat.status == SeatStatus.RESERVED.value).count()
    pending_allocation = db.query(Employee).filter(
        Employee.status == "Active"
    ).filter(
        ~Employee.id.in_(
            db.query(SeatAllocation.employee_id).filter(
                SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
            )
        )
    ).count()

    return DashboardSummary(
        total_employees=total_employees,
        total_seats=total_seats,
        occupied_seats=occupied_seats,
        available_seats=available_seats,
        reserved_seats=reserved_seats,
        pending_allocation=pending_allocation,
    )


@router.get("/project-utilization")
def get_project_utilization(db: Session = Depends(get_db)):
    results = db.query(
        Project.id,
        Project.name,
        func.count(SeatAllocation.id).label("total_allocated")
    ).join(
        SeatAllocation, SeatAllocation.project_id == Project.id, isouter=True
    ).filter(
        SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
    ).group_by(Project.id, Project.name).all()

    return [
        ProjectUtilization(project_id=r.id, project_name=r.name, total_allocated=r.total_allocated)
        for r in results
    ]


@router.get("/floor-utilization")
def get_floor_utilization(db: Session = Depends(get_db)):
    floors = db.query(Seat.floor).distinct().all()
    result = []
    for (floor,) in floors:
        total = db.query(Seat).filter(Seat.floor == floor).count()
        occupied = db.query(Seat).filter(
            Seat.floor == floor, Seat.status == SeatStatus.OCCUPIED.value
        ).count()
        available = db.query(Seat).filter(
            Seat.floor == floor, Seat.status == SeatStatus.AVAILABLE.value
        ).count()
        occupancy_pct = round((occupied / total * 100), 2) if total > 0 else 0.0
        result.append(FloorUtilization(
            floor=floor,
            total_seats=total,
            occupied=occupied,
            available=available,
            occupancy_percentage=occupancy_pct,
        ))
    return result
