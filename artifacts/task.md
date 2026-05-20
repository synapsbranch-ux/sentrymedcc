# SentryMed.cc Implementation Tasks

- [ ] Project Initialization <!-- id: 0 -->
- [ ] Phase 1: Specifications & Architecture (Current) <!-- id: 0 -->
    - [x] Define Backend Architecture (FastAPI + Middleware) <!-- id: 1 -->
    - [x] Design Frontend Roadmap (React Vite + Shadcn/Magic UI) <!-- id: 2 -->
    - [x] Create Database Schema Reference (`database_schema_reference.md`) <!-- id: 100 -->
    - [x] Create Backend Development Guide (`backend_development_guide.md`) <!-- id: 101 -->
    - [x] Plan Backend Base (Env, Config, Models) (`backend_base_spec.md`) <!-- id: 102 -->
    - [x] Analyze Existing Database Schema (Deep Dive) <!-- id: 3 -->
    - [x] Define AI Agent Tool Interfaces ("Google ADK" style) <!-- id: 4 -->

- [ ] Phase 2: Core Implementation <!-- id: 41 -->
    - [ ] Frontend Setup: React Vite + Tailwind + Shadcn/UI <!-- id: 42 -->
    - [x] Provision Infrastructure (S3, Cognito, Secrets) <!-- id: 900 -->
    - [x] Backend Setup: FastAPI + SQLModel/SQLAlchemy <!-- id: 43 -->
    - [x] Auth Integration: AWS Cognito (Server & Client) <!-- id: 44 -->
    - [x] Roles & Permissions Implementation (SaaS Admin vs Tenant Admin) <!-- id: 45 -->

- [ ] Phase 3: Module Implementation (1-11) <!-- id: 46 -->
    - [x] Module 1: Auth (Login, Reset, Profile, Optimizations) <!-- id: 47 -->
        - [x] Challenge Handling (Force Change Password)
        - [x] Enhanced Security (Issuer Check)
        - [x] Robust Exception Handling & Logging (Fixed 500 Error catch)
    - [x] Module 2: User Management (Create Users, Assign Roles) <!-- id: 48 -->
    - [x] Module 3: Tenants (SaaS Admin Stats & Control) <!-- id: 49 -->
    - [x] Module 4: Patients (History, Allergies, Docs) <!-- id: 50 -->
    - [x] Module 5: Appointments (Scheduler, Check-in) <!-- id: 51 -->
    - [x] Module 6: Encounters (Vitals, Notes, Diagnoses) <!-- id: 52 -->
    - [x] Module 7: Prescriptions (PDF, Drug Ref) <!-- id: 53 -->
    - [x] Module 8 & 11: Inventory & Pharmacy (Stock, POS) <!-- id: 54 -->
    - [x] Module 9: Billing (Invoices, Payments, Claims) <!-- id: 55 -->
    - [x] Module 10: Lab (Orders, Results) <!-- id: 56 -->
    - [x] AI Agent: Tool-calling implementation (Gemini function calling) <!-- id: 57 -->


