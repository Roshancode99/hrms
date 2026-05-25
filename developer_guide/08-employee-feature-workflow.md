# Employee Feature Workflow (CombinationsTreeView — Users Card)

**Location:** `CombinationsTreeView` → Users card (grid card with yellow banner: *⚠️ Employee feature is under development*).  
**DOM:** `div.bg-white.rounded.border` (Users card) → `div.p-2.bg-yellow-50.border-b.border-yellow-200`.

---

## Workflow Diagram

```mermaid
flowchart TB
    subgraph Entry["Entry"]
        A[CombinationsTreeView]
        B[Users card]
        C["⚠️ Employee feature under development"]
        A --> B
        B --> C
    end

    subgraph Prereq["Prerequisites"]
        D[Select Broker]
        E[Select Server]
        F[Select Client Code]
        D --> E --> F
        F --> G["Add User enabled"]
    end

    subgraph Modal["Add / Edit User Modal"]
        H[Open User Modal]
        I[Fetch HRMS employees: api.get('/employees')]
        J{Select Employee?}
        K[Employee dropdown: name, position/role, email]
        L[Auto-fill: name, code = employee.id]
        M[User Name * (read-only if employee selected)"]
        N[User Code *]
        O[Trading Journal Access note]
        P[Create Path / Update Path]
        H --> I
        I --> K
        K --> J
        J -->|Yes| L
        J -->|No| M
        L --> M
        M --> N
        N --> O
        O --> P
    end

    subgraph Save["Save Flow"]
        Q[handleSaveUser]
        R{employeeId set?}
        S[addAuthorizedTradingEmail(employee.email)"]
        T[current_state: username, user_id, employee]
        U[dealerData + mappingData]
        V[POST/PUT broker_hierarchy/users]
        W[POST/PUT entity-mappings]
        Q --> R
        R -->|Yes| S
        R -->|No| T
        S --> T
        T --> U
        U --> V
        V --> W
    end

    subgraph Display["Display"]
        X[usersList: dealers for selectedClientCodeId + entityMappings]
        Y[List: name, code, employee badge]
        Z[Edit → reopen modal with current_state.employee/employeeId]
        X --> Y
        Y --> Z
    end

    Entry --> Prereq
    Prereq --> Modal
    Modal --> Save
    Save --> Display
```

---

## Steps (short)

| Step | Action |
|------|--------|
| 1 | Open **CombinationsTreeView** → **Users** card (yellow banner visible). |
| 2 | Select **Broker** → **Server** → **Client Code**; **Add User** becomes enabled. |
| 3 | Click **Add User** → User modal opens; employees loaded via `api.get('/employees')`. |
| 4 | **Select Employee from HRMS** (optional): name/code auto-fill; name read-only; Trading Journal access note shown. |
| 5 | Enter/edit **User Name** and **User Code**; submit **Create Path** or **Update Path**. |
| 6 | On save: if `employeeId` set → `addAuthorizedTradingEmail(employee.email)` (localStorage); build `current_state` (username, user_id, employee); POST/PUT **users** + **entity-mappings**. |
| 7 | Users list shows dealers for selected client code; each row shows name, code, employee badge; **Edit** reopens modal with existing employee link. |

---

## Data

- **Employees:** HRMS `GET /employees` → `employees` state; dropdown options: `id`, `name`, `position`/`role`, `email`.
- **User form:** `userForm`: `name`, `code`, `employeeId`; on employee select `code` defaults to `employee.id`.
- **Persisted:** Broker hierarchy **users** (dealers) with `current_state.employee`; **entity-mappings** link broker/server/serverIp/dealer; authorized emails in **localStorage** (`authorizedTradingEmails`)
