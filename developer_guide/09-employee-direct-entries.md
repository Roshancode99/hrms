# Employee Direct Entries — Technical Reference

**Component:** `client/src/components/EmployeeDataEntry.tsx`  
**Route:** `/trading/employee-direct-entries` (Trading sidebar) and `/my-data-entry` (dashboard).  
**Role:** Employee-facing trading data entry; lists and accumulates entries for the logged-in employee.  
**Status:** API implementation in progress. UI uses mock data and local state.

---

## 1. Flow: Employee → Direct Entries Accumulated

```
Employee (HRMS)
    │
    ├── Linked to Dealer (broker_hierarchy/users)
    │   └── current_state.employee = employee.id
    │
    └── Logs in → EmployeeDataEntry
            │
            ├── Resolve myDealerId (match employeeId in users)
            ├── Fetch dropdowns (brokers, strategies, instruments, tags, etc.)
            ├── [API] Fetch entries for myDealerId (in progress)
            │   └── Currently: mock entries in local state
            │
            └── Display: Summary cards + Entries table
                    • Net PNL, Gross PNL, Cost, Entry count
                    • Add (New Entry), Edit, list
```

---

## 2. Data Flow (Current)

| Step | Source | Target |
|------|--------|--------|
| 1 | `loggedInEmployee` (Redux auth) | Resolve `myDealerId` from `broker_hierarchy/users` where `employeeId` matches |
| 2 | `broker_hierarchy/*` (brokers, servers, strategies, instruments, tags, etc.) | Dropdown options for New Entry form |
| 3 | **Mock** `createMockEntries(dealerId)` | Seed 10 demo entries when list empty |
| 4 | Form submit (New/Edit) | **Mock** append/update in `dataEntries` state (no API yet) |
| 5 | `dataEntries` | Summary (Net PNL, Gross PNL, Cost, count) + table |

---

## 3. API (Planned)

| Operation | Endpoint | Status |
|-----------|----------|--------|
| GET entries | `broker/dataentry?startDate=&endDate=` (filter by dealer) | In progress |
| POST entry | `broker/dataentry` | In progress |
| PUT entry | `broker/dataentry/{id}` | In progress |

**Current:** All entry CRUD is mock (local state). `fetchDataEntries` simulates async; `handleSubmit` updates `dataEntries` directly.

---

## 4. State (Concise)

- **Identity:** `loggedInEmployee`, `myDealerId`, `loadingDealer`
- **Entries:** `dataEntries`, `loadingEntries`, `editingEntryId`
- **Form:** `formData` (broker, serverNo, market, serverIp, userId, strategy, strategyType, marginAllocated, instrument, tag, date, high, low, dte, turnover, grossPnl, cost, netPnl, backtestPnl, comments, IDs)
- **Dropdowns:** brokers, exchanges, servers, serverIps, users, strategies, strategyTypes, instruments, tags, entityMappings
- **Filtered:** filteredServers, filteredServerIps, filteredUsers (cascading)

---

## 5. UI (TradingLedger Style)

- **Layout:** `bg-white rounded border border-gray-200 p-3`; grid `grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3`
- **Cards:** `border border-gray-200 rounded-lg p-3 hover:border-gray-400 hover:shadow-md`
- **Typography:** `text-sm`, `text-[11px]`, `text-[10px]`; PNL: `text-green-700` / `text-red-700`
- **Formatting:** `formatPNL` (₹ with 2 decimals), `getPNLClass`

---

## 6. Related Docs

- **08-employee-feature-workflow.md** — Employee linking in CombinationsTreeView (Users card)
- **07-trading-data-entry-dev.md** — Admin trading data entry (full CRUD, real API)
