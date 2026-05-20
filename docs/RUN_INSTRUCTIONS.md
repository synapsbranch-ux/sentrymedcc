# How to Run SentryMed Locally

This guide explains how to set up and run the SentryMed application on your local machine.

## Prerequisites

Ensure you have the following installed:
- **Python 3.10+**: [Download](https://www.python.org/downloads/)
- **Node.js 18+**: [Download](https://nodejs.org/)
- **PostgreSQL**: [Download](https://www.postgresql.org/download/) (or use a cloud provider like Railway/AWS RDS)

## 1. Backend Setup

The backend is a FastAPI application.

### Step 1.1: Create Virtual Environment

Open a terminal in the `backend` directory:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
```

### Step 1.2: Install Dependencies

```powershell
pip install -r requirements.txt
```

### Step 1.3: Configuration (.env)

Create a file named `.env` in the `backend` directory with the following variables (fill in your values):

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/sentrymed

# Cognito Auth
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-1

# Security
SECRET_KEY=your-super-secret-key-change-this
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# AWS & AI (Optional for basic run, needed for features)
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_S3_BUCKET=your-bucket-name
AWS_REGION=us-east-1
GOOGLE_API_KEY=your-gemini-api-key

# API Settings
PROJECT_NAME="SentryMed.cc API"
BACKEND_CORS_ORIGINS=["http://localhost:5173","http://localhost:5174","http://localhost:5175"]
```

### Step 1.4: Database Migrations

Apply the database schema:

```powershell
alembic upgrade head
```

### Step 1.5: Start the Backend Server

```powershell
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`.
Docs: `http://localhost:8000/docs`.

---

## 2. Frontend Setup

There are three frontend applications. You can run them simultaneously in separate terminals.

### Staff Portal (Doctors, Nurses)

1. Open a new terminal in `frontend/staff`:
   ```powershell
   cd frontend/staff
   npm install
   npm run dev
   ```
   Access: `http://localhost:5173` (typically)

### SaaS Admin (Super Admin)

1. Open a new terminal in `frontend/sassadmin`:
   ```powershell
   cd frontend/sassadmin
   npm install
   npm run dev
   ```
   Access: `http://localhost:5174`

### Tenant Admin (Hospital Admins)

1. Open a new terminal in `frontend/tenantadmin`:
   ```powershell
   cd frontend/tenantadmin
   npm install
   npm run dev
   ```
   Access: `http://localhost:5175`

## 3. Helper Scripts (Optional)

You can create batch scripts to automate startup.

**run_backend.bat**:
```batch
cd backend
call venv\Scripts\activate
uvicorn app.main:app --reload
```
