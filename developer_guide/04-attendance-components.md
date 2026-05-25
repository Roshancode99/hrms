# Attendance Components

## PunchInOut.tsx
**Location:** `client/src/components/PunchInOut.tsx`  
**Route:** `/attendance`  
**Access:** Employee, TeamLead, Admin  
**Purpose:** Daily attendance punch in/out  
**Key Features:**
- Punch in button
- Punch out button (requires daily report)
- Today's attendance status
- Attendance history with pagination
- Report history display
- Date range filtering
- Daily report submission modal

**API Endpoints:**
- `POST /api/attendance/punch-in` - Punch in
- `POST /api/attendance/punch-out` - Punch out
- `GET /api/attendance` - Get attendance history
- `GET /api/reports` - Get daily reports

**Special Logic:**
- Punch out requires daily report submission
- Shows today's attendance status
- Displays hours worked calculation

---

## AttendanceReport.tsx
**Location:** `client/src/components/AttendanceReport.tsx`  
**Route:** `/attendance/report`  
**Access:** Admin, TeamLead  
**Purpose:** View and manage team attendance  
**Key Features:**
- Calendar view of attendance
- Employee filtering
- Date range selection
- Mark attendance manually (Present, Absent, Half Day, Overtime)
- Export attendance to CSV
- Status indicators (Present, Absent, Incomplete, Late)

**API Endpoints:**
- `GET /api/attendance/report` - Get attendance report
- `POST /api/attendance/admin/mark` - Mark attendance manually
