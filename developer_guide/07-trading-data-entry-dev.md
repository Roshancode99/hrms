# TradingDataEntryDev — Technical Reference

**Component:** `client/src/components/TradingDataEntryDev.tsx`  
**Role:** Data entry CRUD, calendar grid, hierarchy summary, and analytics for broker/dataentry microservice.

---

## 1. APIs

| Purpose | Base | Endpoint |
|--------|------|----------|
| Hierarchy (dropdowns) | `API_BASE_URL` | `https://microservice.bullscatch.com/api/data/broker_hierarchy` |
| Data entry CRUD | `DATA_ENTRY_API` | `https://microservice.bullscatch.com/api/data/broker/dataentry` |

**Hierarchy fetches (parallel):** `brokers`, `exchanges`, `servers`, `server-ips`, `users`, `entity-mappings`, `strategies`, `strategy-types`, `instruments`, `tags` (GET; tags support `?skip=0&limit=100`).

**Data entry:** GET list; POST (new); PUT `/{id}` (update); DELETE `/{id}`. Submit uses `FormData`; `tags` sent as `JSON.stringify(string[])`.

---

## 2. State (concise)

- **Dropdowns:** `brokers`, `exchanges`, `servers`, `serverIps`, `users`, `entityMappings`, `strategies`, `strategyTypes`, `instruments`, `tags` — all `any[]`.
- **Form:** Single `formData` object: `broker`, `serverNo`, `market`, `serverIp`, `userId`, `strategy`, `strategyType`, `marginAllocated`, `counter`, `instrument`, `tags` (string[]), `date`, `high`, `low`, `dte`, `turnover`, `grossPnl`, `cost`, `netPnl`, `backtestPnl`, `comments`, `screenshot`, `csvFile`, plus IDs: `brokerId`, `serverId`, `serverIpId`, `dealerId`, `entityMappingId`.
- **Calendar filters:** `calendarBrokerFilter`, `calendarStrategyTypeFilter`, `calendarStrategyFilter`, `calendarExchangeFilter` — each `string[]` (multi-select).
- **Cycle:** `cycleStart`, `cycleEnd` from memoized expiry-cycle logic; `responseSummary`, `dataEntries`.
- **UI:** `showModal`, `editingEntryId`, `viewingEntry`, `submitting`, sort/filter state for tables.

---

## 3. Key Types

```ts
type MultiSelectOption = { value: string; label: string };

type HierarchyUserNode = {
  entries: any[];
  entryCount: number;
  uniqueUsers: number;
  totalGrossPnl: number;
  totalNetPnl: number;
  totalCost: number;
  totalMargin: number;
};

type Hierarchy = Record<string, Record<string, Record<string, Record<string, HierarchyUserNode>>>>;
```

---

## 4. Data Flow

- **Load:** Single `useEffect` runs `Promise.all` for hierarchy endpoints + data-entry list; responses normalized to arrays (`data` or `data.data`).
- **Options:** `brokerOptions`, `strategyTypeOptions`, `strategyOptions`, `exchangeOptions`, `tagOptions` — `useMemo` from raw lists; `value`/`label` from entity name fields (e.g. `tag_name`/`name` for tags).
- **Cascading:** `filteredServers`, `filteredServerIps`, `filteredUsers` derived from `formData` broker/server/market (and mappings) to drive dependent dropdowns.
- **Submit:** `handleSubmit` builds `FormData` from `formData`; `tags` serialized as JSON; POST or PUT; on success reset form and refetch entries.

---

## 5. Features (technical)

- **MultiSelectDropdown:** Inline component; `options`, `selected`, `setSelected`; filter by query; toggle/clear/select-all; click-outside close.
- **Calendar:** Grid keyed by date; filters (broker, strategy type, strategy, exchange) applied to entries for calendar and for hierarchy/analytics.
- **Expiry cycle:** Memoized `cycleStart`/`cycleEnd` from current month + expiry logic; used for cycle summary and scoped aggregates.
- **Hierarchy summary:** Nested structure (broker → server → serverIp → user) with per-node aggregates; built from filtered `dataEntries`.
- **Sort:** Configurable column + direction; comparators handle primitives and special cases (e.g. `tag`: `tags` array or legacy `tag`/`tag2` joined).
- **Edit:** Entry loaded into `formData`; `tags` from `entry.tags` or `[entry.tag, entry.tag2].filter(Boolean)`.
- **View modal:** Read-only display; tags shown as `Array.isArray(tags) ? tags.join(', ') : fallback`.

---

## 6. Dependencies

- **React:** useState, useEffect, useMemo, useRef, useCallback.
- **Recharts:** LineChart, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, etc.
- **lucide-react:** Plus, CalendarDays, X, Edit2, Trash2, Eye, Chevron*, Camera.
- **html2canvas:** For screenshot/capture flows.
- **TradingAnalyticsModal:** Separate analytics UI.

---

## 7. File / Placement

- Single file: `TradingDataEntryDev.tsx` (~7k LOC).
- Used inside trading layout as the data-entry surface; works in conjunction with calendar and hierarchy views that consume the same `dataEntries` and filters.
