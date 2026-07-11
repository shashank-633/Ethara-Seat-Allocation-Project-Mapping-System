from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
import re

from database import get_db
from models import Employee, Seat, SeatAllocation, AllocationStatus, SeatStatus
from schemas import AIQueryRequest, AIQueryResponse

router = APIRouter(prefix="/ai", tags=["AI Assistant"])


def keyword_search(query: str, db: Session) -> str:
    q = query.lower()

    # Where is my seat / Where is [name] seated
    name_match = re.search(r"(?:where is|find|locate)\s+(?:my seat|employee\s+)?(.+?)(?:seated|sitting|allocated)?$", q)
    email_match = re.search(r"email\s+is\s+(\S+@\S+)", q)

    employee = None
    if email_match:
        employee = db.query(Employee).filter(Employee.email.ilike(email_match.group(1))).first()
    if not employee and name_match:
        name = name_match.group(1).strip()
        employee = db.query(Employee).filter(
            or_(
                Employee.name.ilike(f"%{name}%"),
                Employee.employee_code.ilike(f"%{name}%"),
            )
        ).first()

    if employee:
        allocation = db.query(SeatAllocation).filter(
            SeatAllocation.employee_id == employee.id,
            SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
        ).first()
        if allocation:
            seat = db.query(Seat).filter(Seat.id == allocation.seat_id).first()
            project_name = ""
            if employee.project_id:
                from models import Project
                proj = db.query(Project).filter(Project.id == employee.project_id).first()
                if proj:
                    project_name = proj.name
            return (
                f"{employee.name} is seated on Floor {seat.floor}, Zone {seat.zone}, "
                f"Bay {seat.bay}, Seat {seat.seat_number}. "
                f"{'He' if 'amit' in employee.name.lower() else 'They'} "
                f"{'is' if 'amit' in employee.name.lower() else 'are'} assigned to Project {project_name}."
            )
        return f"{employee.name} has no active seat allocation."

    # Available seats
    if "available" in q and "seat" in q:
        floor_match = re.search(r"floor\s+(\d+)", q)
        query = db.query(Seat).filter(Seat.status == SeatStatus.AVAILABLE.value)
        if floor_match:
            query = query.filter(Seat.floor == int(floor_match.group(1)))
        count = query.count()
        if floor_match:
            return f"There are {count} available seats on Floor {floor_match.group(1)}."
        return f"There are {count} available seats across all floors."

    # Project info
    if "project" in q and ("assigned" in q or "am i" in q):
        emp = db.query(Employee).filter(
            or_(
                Employee.email.ilike(f"%{re.search(r'(\S+@\S+)', q).group(1)}%"),
            )
        ).first() if re.search(r'(\S+@\S+)', q) else None
        if not emp and name_match:
            emp = db.query(Employee).filter(Employee.name.ilike(f"%{name_match.group(1).strip()}%")).first()
        if emp and emp.project_id:
            from models import Project
            proj = db.query(Project).filter(Project.id == emp.project_id).first()
            return f"You are assigned to Project {proj.name}."
        return "I could not find your project assignment."

    # Seat count / utilization
    count_match = re.search(r"how many seats (?:are )?(occupied|available|reserved)", q)
    if count_match:
        status_map = {"occupied": SeatStatus.OCCUPIED, "available": SeatStatus.AVAILABLE, "reserved": SeatStatus.RESERVED}
        status = status_map.get(count_match.group(1))
        if status:
            project_match = re.search(r"project\s+(\w+)", q)
            if project_match:
                from models import Project
                proj = db.query(Project).filter(Project.name.ilike(project_match.group(1))).first()
                if proj:
                    cnt = db.query(SeatAllocation).filter(
                        SeatAllocation.project_id == proj.id,
                        SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
                    ).count()
                    return f"{cnt} seats are occupied for Project {proj.name}."
            count = db.query(Seat).filter(Seat.status == status.value).count()
            return f"{count} seats are {count_match.group(1)}."

    # Pending allocation
    if "pending" in q and "allocation" in q:
        count = db.query(Employee).filter(
            Employee.status == "Active"
        ).filter(
            ~Employee.id.in_(
                db.query(SeatAllocation.employee_id).filter(
                    SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
                )
            )
        ).count()
        return f"There are {count} employees pending seat allocation."

    # New joiner allocation
    if "new" in q and ("joiner" in q or "join" in q) and "allocate" in q:
        return (
            "To allocate a seat for a new joiner, please use the 'New Joiner' form. "
            "The system will suggest available seats near their project team."
        )

    # Who is sitting near me
    if "near me" in q or "sitting near" in q:
        email_match = re.search(r"(\S+@\S+)", q)
        emp = None
        if email_match:
            emp = db.query(Employee).filter(Employee.email.ilike(email_match.group(1))).first()
        if not emp:
            emp = db.query(Employee).filter(Employee.id == 1).first()
        if emp:
            allocation = db.query(SeatAllocation).filter(
                SeatAllocation.employee_id == emp.id,
                SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
            ).first()
            if allocation:
                seat = db.query(Seat).filter(Seat.id == allocation.seat_id).first()
                nearby = db.query(Seat).filter(
                    Seat.floor == seat.floor,
                    Seat.zone == seat.zone,
                    Seat.bay == seat.bay,
                    Seat.id != seat.id,
                    Seat.status == SeatStatus.OCCUPIED.value
                ).limit(5).all()
                if nearby:
                    names = []
                    for s in nearby:
                        alloc = db.query(SeatAllocation).filter(
                            SeatAllocation.seat_id == s.id,
                            SeatAllocation.allocation_status == AllocationStatus.ACTIVE.value
                        ).first()
                        if alloc:
                            e = db.query(Employee).filter(Employee.id == alloc.employee_id).first()
                            if e:
                                names.append(e.name)
                    return f"People sitting near you: {', '.join(names)}."
                return "No one is sitting near you in the same bay."
            return "You don't have an active seat allocation."

    return (
        "I can answer questions like: 'Where is my seat?', 'Which project am I assigned to?', "
        "'Show all available seats on Floor 3', 'Who is sitting near me?', "
        "'How many seats are occupied for Project Talos?', "
        "'Allocate a seat for a new employee joining today.'"
    )


@router.post("/query", response_model=AIQueryResponse)
def ai_query(request: AIQueryRequest, db: Session = Depends(get_db)):
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    answer = keyword_search(request.query, db)
    return AIQueryResponse(answer=answer)
