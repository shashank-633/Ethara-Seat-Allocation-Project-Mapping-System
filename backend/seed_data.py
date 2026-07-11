from faker import Faker
from sqlalchemy.orm import Session
from datetime import date, timedelta
import random
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal, engine, Base
from models import Employee, Project, Seat, SeatAllocation, AllocationStatus, SeatStatus

fake = Faker()

PROJECT_NAMES = [
    "Indigo", "Indreed", "Mydreed", "Preed", "Serfy",
    "Oreed", "bedegreed", "Opreed", "Serry", "Kaary", "Mered",
]

FLOORS = [1, 2, 3, 4, 5]
ZONES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]
BAYS_PER_ZONE = 12
SEATS_PER_BAY = 10

DEPARTMENTS = [
    "Engineering", "Product", "Design", "Marketing", "Sales",
    "HR", "Finance", "Operations", "Legal", "Support",
]

ROLES = [
    "Software Engineer", "Senior Engineer", "Staff Engineer", "Engineering Manager",
    "Product Manager", "Product Designer", "UX Designer", "Data Scientist",
    "Marketing Lead", "Sales Representative", "HR Manager", "Accountant",
    "Operations Lead", "Legal Counsel", "Support Engineer", "QA Engineer",
    "DevOps Engineer", "Security Analyst", "Technical Writer", "Intern",
]


def seed_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    projects = []
    for i, name in enumerate(PROJECT_NAMES):
        proj = Project(
            name=name,
            description=f"{name} project team",
            manager_name=fake.name(),
            status="Active",
        )
        db.add(proj)
        projects.append(proj)
    db.commit()
    for p in projects:
        db.refresh(p)
    print(f"Created {len(projects)} projects")

    employees = []
    for i in range(5000):
        emp = Employee(
            employee_code=f"EMP{10001 + i:05d}",
            name=fake.name(),
            email=f"employee{i+1:04d}@ethara.ai",
            department=random.choice(DEPARTMENTS),
            role=random.choice(ROLES),
            joining_date=fake.date_between(start_date="-3y", end_date="today"),
            status="Active" if i < 4950 else "Pending",
            project_id=random.choice(projects).id if i < 4950 else None,
        )
        db.add(emp)
        employees.append(emp)
    db.commit()
    print(f"Created {len(employees)} employees")

    seats = []
    seat_id = 0
    for floor in FLOORS:
        for zone in ZONES[:8]:
            for bay in range(1, BAYS_PER_ZONE + 1):
                for seat_num in range(1, SEATS_PER_BAY + 1):
                    seat_id += 1
                    seat = Seat(
                        floor=floor,
                        zone=zone,
                        bay=f"Bay{bay}",
                        seat_number=f"{zone}{bay}-{seat_num}",
                        status=SeatStatus.AVAILABLE.value,
                    )
                    db.add(seat)
                    seats.append(seat)
    db.commit()
    print(f"Created {len(seats)} seats")

    random.shuffle(employees)
    active_employees = [e for e in employees if e.status == "Active"]
    random.shuffle(seats)

    seat_count = len(seats)
    allocated_employees = active_employees[:4800]
    reserved_seats = seats[4800:4900]
    available_seats = seats[4900:]
    pending_employees = [e for e in employees if e.status == "Pending"]

    for seat in reserved_seats:
        seat.status = SeatStatus.RESERVED.value
    db.commit()

    for seat in available_seats:
        seat.status = SeatStatus.AVAILABLE.value
    db.commit()

    allocations = []
    for i, emp in enumerate(allocated_employees):
        seat = seats[i]
        allocation = SeatAllocation(
            employee_id=emp.id,
            seat_id=seat.id,
            project_id=emp.project_id,
            allocation_status=AllocationStatus.ACTIVE.value,
            allocation_date=emp.joining_date,
        )
        seat.status = SeatStatus.OCCUPIED.value
        db.add(allocation)
        allocations.append(allocation)
    db.commit()
    print(f"Created {len(allocations)} seat allocations")

    total_employees = db.query(Employee).count()
    total_seats = db.query(Seat).count()
    occupied = db.query(Seat).filter(Seat.status == SeatStatus.OCCUPIED.value).count()
    available = db.query(Seat).filter(Seat.status == SeatStatus.AVAILABLE.value).count()
    reserved = db.query(Seat).filter(Seat.status == SeatStatus.RESERVED.value).count()
    pending_count = db.query(Employee).filter(Employee.status == "Pending").count()

    print(f"\nSeed data summary:")
    print(f"  Total employees: {total_employees}")
    print(f"  Total seats: {total_seats}")
    print(f"  Occupied seats: {occupied}")
    print(f"  Available seats: {available}")
    print(f"  Reserved seats: {reserved}")
    print(f"  Pending employees: {pending_count}")

    db.close()


if __name__ == "__main__":
    print("Seeding database...")
    seed_database()
    print("Done!")
