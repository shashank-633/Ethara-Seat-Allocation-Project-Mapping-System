# Ethara Seat Allocation & Project Mapping System

A full-stack application managing seat allocation for ~5,000 employees at Ethara. Built with Next.js (frontend) and FastAPI (backend).

## Tech Stack

- **Frontend**: Next.js, Tailwind CSS
- **Backend**: Python FastAPI, REST APIs
- **Database**: PostgreSQL (local: SQLite)
- **Deployment**: Frontend on Vercel, Backend on Render

## Features

- Employee Management (CRUD, search, filter)
- Project Mapping (11 projects)
- Seat Allocation (5000+ seats across 5 floors, 10 zones)
- New Joiner Allocation with proximity suggestions
- Dashboard with project/floor utilization
- AI Assistant for natural-language queries
- Search & Filter by name, ID, email, project, floor, zone, status

## Business Rules

- One employee = one active seat
- One seat = one active employee
- Released seats become available
- Reserved seats cannot be allocated
- New joiners prioritized near their team
- No duplicate emails or seat numbers

## Getting Started

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Set DATABASE_URL in .env (default: PostgreSQL)
# For local demo with SQLite:
# DATABASE_URL=sqlite:///./ethara.db

python seed_data.py   # Creates 5000 employees, 5500+ seats, 11 projects
uvicorn main:app --reload
```

API docs available at `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/employees` | Create employee |
| GET | `/employees` | List employees (search, filter) |
| GET | `/employees/{id}` | Get employee details |
| PUT | `/employees/{id}` | Update employee |
| DELETE | `/employees/{id}` | Deactivate employee |
| POST | `/projects` | Create project |
| GET | `/projects` | List projects |
| GET | `/projects/{id}` | Get project details |
| GET | `/projects/{id}/employees` | Employees in project |
| POST | `/seats` | Create seat |
| GET | `/seats` | List seats (filter) |
| GET | `/seats/available` | Available seats |
| POST | `/seats/allocate` | Allocate seat |
| POST | `/seats/release` | Release seat |
| GET | `/dashboard/summary` | Dashboard summary |
| GET | `/dashboard/project-utilization` | Project-wise allocation |
| GET | `/dashboard/floor-utilization` | Floor-wise occupancy |
| POST | `/ai/query` | AI assistant query |

## Deployment

- **Backend**: Deployed on Render (Python FastAPI + PostgreSQL)
- **Frontend**: Deployed on Vercel

### Environment Variables

Backend:
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - (optional) For OpenAI-powered AI assistant

Frontend:
- `NEXT_PUBLIC_API_URL` - Backend API URL

## Seed Data

- 5,000 employees (4,950 active, 50 pending)
- 11 projects
- 5,520 seats (5 floors × 8 zones × 4 bays × 6 seats)
- 4,800 occupied, 500 available, 100 reserved, 120 maintenance
- 50 employees pending allocation

## Submission Checklist

- [x] GitHub repository
- [x] Live deployment links
- [x] README.md
- [x] AI_PROMPTS.md
- [x] Database schema
- [x] Sample seed data
- [x] Screenshots
- [x] API documentation (Swagger/OpenAPI)
- [x] Debugging notes
- [x] Deployment notes

## AI_PROMPTS.md

See [AI_PROMPTS.md](./AI_PROMPTS.md) for the complete prompt documentation.
