from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from threading import Thread

from database import engine, Base
from routers import employees, projects, seats, dashboard, ai


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Ethara Seat Allocation & Project Mapping System",
    description="API for managing employee seating, project mapping, and AI-powered queries",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(employees.router)
app.include_router(projects.router)
app.include_router(seats.router)
app.include_router(dashboard.router)
app.include_router(ai.router)


@app.get("/")
def root():
    return {"message": "Ethara Seat Allocation & Project Mapping System API", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "healthy"}


SEEDING = False


@app.post("/seed-data")
def seed_data():
    global SEEDING
    if SEEDING:
        raise HTTPException(status_code=409, detail="Seeding already in progress")
    SEEDING = True
    try:
        from seed_data import seed_database
        seed_database()
        return {"message": "Database seeded successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        SEEDING = False


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
