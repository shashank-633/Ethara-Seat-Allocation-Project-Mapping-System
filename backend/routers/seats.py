from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import Optional
from datetime import date

from database import get_db
from models import Seat, SeatAllocation, Employee, Project, AllocationStatus, SeatStatus
from schemas import (
    SeatCreate, SeatUpdate, SeatResponse, SeatListResponse,
    SeatAllocateRequest, SeatAllocateResponse, SeatReleaseRequest,
)

router = APIRouter(prefix="/seats", tags=["Seats"])


@router.post("", response_model=SeatResponse, status_code=201)
def create_seat(seat: SeatCreate, db: Session = Depends(get_db)):
    existing = db.query(Seat).filter(
        and_(
            Seat.floor == seat.floor,
            Seat.zone == seat.zone,
            Seat.seat_number == seat.seat_number,
        )
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Seat already exists on this floor/zone")
    db_seat = Seat(**seat.model_dump())
    db.add(db_seat)
    db.commit()
    db.refresh(db_seat)
    return db_seat


@router.get("", response_model=SeatListResponse)
def list_seats(
    floor: Optional[int] = Query(None),
    zone: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Seat)
    if floor:
        query = query.filter(Seat.floor == floor)
    if zone:
        query = query.filter(Seat.zone.ilike(f"%{zone}%"))
    if status:
        query = query.filter(Seat.status == status)
    if search:
        query = query.filter(Seat.seat_number.ilike(f"%{search}%"))
    total = query.count()
    seats = query.offset(skip).limit(limit).all()
    return SeatListResponse(total=total, seats=seats)


@router.get("/available", response_model=SeatListResponse)
def list_available_seats(
    floor: Optional[int] = Query(None),
    zone: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Seat).filter(Seat.status == SeatStatus.AVAILABLE.value)
    if floor:
        query = query.filter(Seat.floor == floor)
    if zone:
        query = query.filter(Seat.zone.ilike(f"%{zone}%"))
    total = query.count()
    seats = query.offset(skip).limit(limit).all()
    return SeatListResponse(total=total, seats=seats)


@router.get("/{seat_id}", response_model=SeatResponse)
def get_seat(seat_id: int, db: Session = Depends(get_db)):
    seat = db.query(Seat).filter(Seat.id == seat_id).first()
    if not seat:
        raise HTTPException(status_code=404, detail="Seat not found")
    return seat


@router.put("/{seat_id}", response_model=SeatResponse)
def update_seat(seat_id: int, seat: SeatUpdate, db: Session = Depends(get_db)):
    db_seat = db.query(Seat).filter(Seat.id == seat_id).first()
    if not db_seat:
        raise HTTPException(status_code=404, detail="Seat not found")
    update_data = seat.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_seat, key, value)
    db.commit()
    db.refresh(db_seat)
    return db_seat


@router.post("/allocate", response_model=SeatAllocateResponse, status_code=201)
def allocate_seat(request: SeatAllocateRequest, db: Session = Depends(get_db)):
    employee = db.query(Employee).filter(
        Employee.id == request.employee_id,
        Employee.status != "Inactive"
    ).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found or inactive")

    seat = db.query(Seat).filter(Seat.id == request.seat_id).first()
    if not seat:
        raise HTTPException(status_code=404, detail="Seat not found")

    if seat.status != SeatStatus.AVAILABLE.value:
        raise HTTPException(status_code=400, detail=f"Seat is not available (status: {seat.status})")

    existing_active = db.query(SeatAllocation).filter(
        SeatAllocation.employee_id == request.employee_id,
        SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
    ).first()
    if existing_active:
        raise HTTPException(status_code=400, detail="Employee already has an active seat allocation")

    existing_seat_alloc = db.query(SeatAllocation).filter(
        SeatAllocation.seat_id == request.seat_id,
        SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
    ).first()
    if existing_seat_alloc:
        raise HTTPException(status_code=400, detail="Seat is already allocated to another employee")

    allocation = SeatAllocation(
        employee_id=request.employee_id,
        seat_id=request.seat_id,
        project_id=employee.project_id,
        allocation_status=AllocationStatus.ACTIVE.value,
        allocation_date=date.today(),
    )
    seat.status = SeatStatus.OCCUPIED.value
    db.add(allocation)
    db.commit()
    db.refresh(allocation)
    return allocation


@router.post("/release")
def release_seat(request: SeatReleaseRequest, db: Session = Depends(get_db)):
    active_allocation = db.query(SeatAllocation).filter(
        SeatAllocation.employee_id == request.employee_id,
        SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
    ).first()
    if not active_allocation:
        raise HTTPException(status_code=404, detail="No active allocation found for this employee")

    seat = db.query(Seat).filter(Seat.id == active_allocation.seat_id).first()
    active_allocation.allocation_status = AllocationStatus.RELEASED.value
    active_allocation.released_date = date.today()
    if seat:
        seat.status = SeatStatus.AVAILABLE.value
    db.commit()
    return {"message": "Seat released successfully"}
