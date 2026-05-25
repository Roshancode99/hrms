# Employee Management Components

## EmployeeList.tsx
**Location:** `client/src/components/EmployeeList.tsx`  
**Route:** `/employees`  
**Access:** Admin  
**Purpose:** List all employees with search and filter  
**Key Features:**
- Employee listing with pagination
- Search functionality
- Role filtering
- View/Edit/Delete actions
- Employee creation button

**API Endpoints:**
- `GET /api/employees` - Fetch employees
- `DELETE /api/employees/:id` - Delete employee

---

## EmployeeForm.tsx
**Location:** `client/src/components/EmployeeForm.tsx`  
**Routes:** `/employees/new`, `/employees/edit/:id`  
**Access:** Admin  
**Purpose:** Create or edit employee details  
**Key Features:**
- Employee information form
- Role selection
- Profile image upload
- Document uploads (Marksheets, Aadhar, PAN)
- Password setting (for new employees)

**API Endpoints:**
- `POST /api/employees` - Create employee
- `PUT /api/employees/:id` - Update employee
- `GET /api/employees/:id` - Get employee details

---

## EmployeeDetails.tsx
**Location:** `client/src/components/EmployeeDetails.tsx`  
**Route:** `/employees/:id`  
**Access:** Admin  
**Purpose:** View detailed employee information  
**Key Features:**
- Complete employee profile
- Leave history
- Attendance records
- Task assignments
- Document downloads

**API Endpoint:** `GET /api/employees/:id`

---

## Profile.tsx
**Location:** `client/src/components/Profile.tsx`  
**Route:** `/profile`  
**Access:** All authenticated users  
**Purpose:** User's own profile management  
**Key Features:**
- View own profile
- Update personal information
- Change password
- View own documents

**API Endpoints:**
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
