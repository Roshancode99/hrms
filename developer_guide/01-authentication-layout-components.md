# Authentication & Layout Components

## Login.tsx
**Location:** `client/src/components/Login.tsx`  
**Route:** `/login`  
**Access:** Public (unauthenticated users)  
**Purpose:** User authentication with email/password  
**Key Features:**
- Email auto-completion with `@bullscatchsecurities.com` domain
- Password visibility toggle
- JWT token storage
- Redux auth state management
- Redirects to dashboard on success

**API Endpoint:** `POST /api/auth/login`

---

## Register.tsx
**Location:** `client/src/components/Register.tsx`  
**Route:** `/register`  
**Access:** Public  
**Purpose:** New user registration  
**Key Features:**
- Employee registration form
- Password validation
- Role assignment

**API Endpoint:** `POST /api/auth/register`

---

## Layout.tsx
**Location:** `client/src/components/Layout.tsx`  
**Route:** Wrapper for all authenticated routes  
**Purpose:** Main application layout with sidebar navigation  
**Key Features:**
- Role-based navigation menu (Admin, Employee, TeamLead)
- User profile display
- Logout functionality
- Responsive sidebar (mobile/desktop)
- Trading access check for employees
- Pending tasks badge for employees

**Navigation Items:**
- **Admin:** Dashboard, All Leaves, Employees, Attendance, My Expenses, Employee Reports, Assign Task, Task Assigned, Attendance Report, Accounts, Trading Journal (conditional), Profile, Builder
- **Employee:** Dashboard, My Leaves, Apply Leave, Attendance, Reimbursements, My Expenses, My Tasks, Profile, Builder, Data Entry (if authorized)
- **TeamLead:** All Employee items + Attendance Report, Assign Task, Task Assigned, Accounts

---

## AccountsLayout.tsx
**Location:** `client/src/components/AccountsLayout.tsx`  
**Route:** `/accounts/*`  
**Access:** Admin, TeamLead  
**Purpose:** Accounts module layout with dedicated sidebar  
**Key Features:**
- Accounts-specific navigation
- Back to HRMS link
- User info display

**Navigation Items:**
- Salary Management
- Salary Calculation
- Payroll
- Reimbursements
- Expense Tracker
- Financial Ledger

---

## TradingLayout.tsx
**Location:** `client/src/components/TradingLayout.tsx`  
**Route:** `/trading/*`  
**Access:** Admin (or specific authorized emails)  
**Purpose:** Trading Journal module layout  
**Key Features:**
- Collapsible sidebar
- Trading-specific navigation
- Back to HRMS link

**Navigation Items:**
- Data Entry (dev)
- Analytics
- new Settings
- Ledger

---

## ProtectedRoute.tsx
**Location:** `client/src/components/ProtectedRoute.tsx`  
**Purpose:** Route protection wrapper component  
**Key Features:**
- Authentication check
- Role-based access control
- Email-based access (for special features)
- Dynamic authorization from localStorage
- Redirects to login if unauthorized

**Props:**
- `requireAuth: boolean` - Requires authentication
- `allowedRole?: ('Admin' | 'Employee' | 'teamLead')[]` - Allowed roles
- `allowedEmails?: string[]` - Specific email access
- `children?: React.ReactNode` - Child components
