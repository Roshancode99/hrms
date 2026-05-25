# Leave Management Components

## ApplyLeave.tsx
**Location:** `client/src/components/ApplyLeave.tsx`  
**Route:** `/leaves/apply`  
**Access:** Employee, TeamLead  
**Purpose:** Submit leave requests  
**Key Features:**
- Leave application form
- Date range selection
- Reason input
- Leave balance display
- Submission with status tracking

**API Endpoint:** `POST /api/leaves`

---

## LeaveList.tsx
**Location:** `client/src/components/LeaveList.tsx`  
**Route:** `/leaves`  
**Access:** Employee, TeamLead  
**Purpose:** View own leave history  
**Key Features:**
- Personal leave list
- Status filtering (Pending, Approved, Rejected)
- Date range filtering
- Leave status badges

**API Endpoint:** `GET /api/leaves` (own leaves)

---

## AdminLeaveList.tsx
**Location:** `client/src/components/AdminLeaveList.tsx`  
**Route:** `/leaves/admin`  
**Access:** Admin  
**Purpose:** Admin view of all leave requests  
**Key Features:**
- All employees' leave requests
- Approve/Reject actions
- Employee filtering
- Status filtering
- Bulk actions

**API Endpoints:**
- `GET /api/leaves/admin` - Get all leaves
- `PUT /api/leaves/:id/approve` - Approve leave
- `PUT /api/leaves/:id/reject` - Reject leave
