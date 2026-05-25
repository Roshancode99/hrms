# HRMS — Feature Documentation

A feature overview of what this Human Resource Management System offers. This document helps you understand the capabilities of the system from a user’s perspective.

---

## Overview

The HRMS is a full-featured Human Resource Management System that covers:

- **Employee lifecycle** — onboarding, profiles, and management  
- **Attendance & time tracking** — punch in/out, reports, and daily work logs  
- **Leave management** — apply, approve, and track leave  
- **Task management** — assign, track, and complete tasks  
- **Finance & payroll** — salary structures, payroll, reimbursements, and expenses  
- **Trading journal** — trade data entry and analytics (for authorized users)

---

## 1. Authentication & Profile

| Feature | What it does |
|--------|---------------|
| **Login** | Sign in with email and password |
| **Register** | Create a new account |
| **Profile** | Update profile, change password, and upload documents (profile photo, marksheets, Aadhaar, PAN) |

**Roles:** Admin, Employee, Team Lead — each role sees different menus and actions.

---

## 2. Dashboards

### Admin Dashboard
- Total employee count
- Quick links: Manage Employees, Leave Requests, Add Employee, Employee Reports, Attendance Report
- Access to Trading Journal (for authorized admins)

### Employee / Team Lead Dashboard
- Task summary (Pending, In Progress, Completed)
- My Tasks
- Quick links: Apply Leave, Punch In/Out, Submit Report

---

## 3. Employee Management

*Available to: Admin*

| Feature | What it does |
|--------|---------------|
| **Employee List** | View all employees |
| **Add Employee** | Create a new employee record |
| **Edit Employee** | Update employee details |
| **Employee Details** | View full profile and information for a single employee |

---

## 4. Leave Management

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **Apply Leave** | Submit leave with start/end dates and reason | Employee, Team Lead |
| **My Leaves** | View your leave history and status | Employee, Team Lead |
| **Admin Leave List** | View, approve, or reject leave requests | Admin |

---

## 5. Attendance

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **Punch In/Out** | Record check-in and check-out times, view history, submit daily reports with screenshots | All roles |
| **Attendance Report** | View attendance by employee and month, filter, export, and mark attendance (present, absent, half-day, overtime) | Admin, Team Lead |

---

## 6. Daily Reports

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **Submit Daily Report** | Submit daily work reports with optional screenshots | Employee, Team Lead |
| **Admin Report List** | View and manage employee reports | Admin |

---

## 7. Task Management

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **Assign Task** | Assign tasks to employees (subject, description, priority, due date) | Admin, Team Lead |
| **Task Assigned** | View and manage assigned tasks, update status | Admin, Team Lead |
| **My Tasks** | View your tasks, update status (Pending / In Progress / Completed), add notes | Employee, Team Lead |

---

## 8. Reimbursements

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **Employee Reimbursement** | Submit reimbursement claims and view history | Employee, Admin, Team Lead |
| **Accounts Reimbursement** | Review, approve, or reject reimbursement claims | Admin, Team Lead |

---

## 9. Expenses

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **My Expenses** | Track personal expenses, quick-add, dashboard, and submit for reimbursement | All roles |
| **Expense Tracker (Accounts)** | Company-wide expense tracking, dashboard, add/list expenses, reports, category breakdown | Admin, Team Lead |

---

## 10. Accounts & Payroll

*Available to: Admin, Team Lead*

| Feature | What it does |
|--------|---------------|
| **Salary Management** | Define and edit salary structures (basic pay, HRA, allowances, deductions), create new structures |
| **Salary Calculation** | Calculate salaries from attendance (present/absent days, overtime, deductions), run calculations |
| **Payroll** | Create payroll sheets by month/year, view, regenerate, export to Excel, delete |
| **Payroll Details** | View payroll entries, export to Excel, finalize payroll, generate salary slips (PDF) |
| **Financial Ledger** | Overview, charts, transaction history, filter by year/month/employee, export |

---

## 11. Trading Journal

*Available to: Admin and users with specific trading access*

| Feature | What it does |
|--------|---------------|
| **Data Entry** | Enter trades (server, user, strategy, instrument, P&L, etc.) |
| **View Entries** | List and manage trading entries |
| **Analytics** | Equity curves, filters (broker, user, strategy, instrument), broker history |
| **Settings** | Manage brokers, exchanges, servers, dealers, entity hierarchy |
| **Ledger** | Trading ledger view |
| **Employee Direct Entries** | Admin view of employee-submitted trading entries |

---

## 12. Employee Data Entry (Trading)

| Feature | What it does | Who can use |
|--------|---------------|-------------|
| **My Data Entry** | Submit trading data for employees with dealer mapping in the Trading Journal | Employee, Team Lead, Admin (with dealer mapping) |

---

## 13. External Links

| Link | Purpose |
|------|---------|
| **Builder** | Trade builder tool |
| **Backtesting** | Backtesting tool (for authorized users) |

---

## Feature Summary by Role

| Feature Area | Admin | Team Lead | Employee |
|-------------|-------|-----------|----------|
| Profile & Auth | ✓ | ✓ | ✓ |
| Dashboards | ✓ | ✓ | ✓ |
| Employee Management | ✓ | — | — |
| Leave (Apply / My Leaves) | — | ✓ | ✓ |
| Leave (Approve) | ✓ | — | — |
| Attendance (Punch) | ✓ | ✓ | ✓ |
| Attendance (Report) | ✓ | ✓ | — |
| Daily Reports (Submit) | — | ✓ | ✓ |
| Daily Reports (Admin) | ✓ | — | — |
| Tasks (My Tasks) | — | ✓ | ✓ |
| Tasks (Assign / Admin) | ✓ | ✓ | — |
| Reimbursements (Submit) | ✓ | ✓ | ✓ |
| Reimbursements (Approve) | ✓ | ✓ | — |
| My Expenses | ✓ | ✓ | ✓ |
| Expense Tracker (Company) | ✓ | ✓ | — |
| Salary & Payroll | ✓ | ✓ | — |
| Financial Ledger | ✓ | ✓ | — |
| Trading Journal | ✓* | — | — |
| My Data Entry (Trading) | ✓* | ✓* | ✓* |

*Trading features are available only to users with specific access (e.g., authorized emails or dealer mapping).

---

## Quick Reference — Main Screens

| Screen | Path | Purpose |
|--------|------|---------|
| Dashboard | `/` | Home with quick actions |
| Profile | `/profile` | Update profile and documents |
| Apply Leave | `/leaves/apply` | Submit leave request |
| My Leaves | `/leaves` | View leave history |
| Admin Leaves | `/leaves/admin` | Approve/reject leaves |
| Employees | `/employees` | Employee list |
| Add Employee | `/employees/new` | Create employee |
| Punch In/Out | `/attendance` | Record attendance |
| Attendance Report | `/attendance/report` | View/export attendance |
| Submit Report | `/reports/submit` | Daily work report |
| My Tasks | `/tasks` | View and update tasks |
| Assign Task | `/tasks/assign` | Assign tasks |
| Reimbursements | `/reimbursements` | Submit claims |
| My Expenses | `/my-expenses` | Personal expense tracker |
| Accounts | `/accounts` | Salary management |
| Payroll | `/accounts/payroll` | Payroll management |
| Ledger | `/accounts/ledger` | Financial ledger |
| My Data Entry | `/my-data-entry` | Trading data (if enabled) |

---

*This document describes the features available in the HRMS client application. For technical setup and development, see the main README and developer guides.*
