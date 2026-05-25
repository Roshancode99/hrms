# Refactoring Large Components into Smaller Components

## Executive Summary

This guide documents the pattern used to refactor large, monolithic React components into smaller, reusable components. It applies when a single file grows beyond ~800–1000 lines and becomes difficult to maintain, test, or navigate. The **TradingNewSettings** refactor serves as the primary reference implementation.

---

## 1. When to Refactor

### 1.1 Triggers

| Signal | Action |
|--------|--------|
| File exceeds 800–1000 lines | Consider splitting |
| Multiple modals in one file | Extract each modal to its own component |
| Repeated UI patterns (e.g. section cards) | Extract shared component |
| Complex state logic mixed with UI | Extract custom hooks or stateful subcomponents |
| Hard to locate specific logic | Split by feature or responsibility |

### 1.2 Benefits

- **Maintainability**: Easier to find and fix bugs
- **Testability**: Smaller components are easier to unit test
- **Reusability**: Shared components can be used elsewhere
- **Collaboration**: Multiple developers can work on different files
- **Readability**: Smaller files are easier to understand

---

## 2. Refactoring Strategy

### 2.1 Identify Extraction Candidates

1. **Modals** – Each modal (dialog) is a good candidate for extraction
2. **Repeated UI blocks** – Cards, tables, lists with similar structure
3. **Form sections** – Logical groups of form fields
4. **Shared types** – Move to a dedicated types file

### 2.2 Extraction Pattern

```
Before:
├── BigComponent.tsx (1500+ lines)
│   ├── State for all modals
│   ├── All modal JSX inline
│   └── All section logic inline

After:
├── BigComponent.tsx (300–500 lines)
│   ├── State orchestration
│   └── Imports and composes
├── feature/
│   ├── index.ts          (barrel exports)
│   ├── ModalA.tsx
│   ├── ModalB.tsx
│   └── ...
├── SharedComponent.tsx
└── types/feature-types.ts
```

---

## 3. Reference: TradingNewSettings Refactor

### 3.1 Structure

```
client/src/components/
├── TradingNewSettings.tsx      # Main orchestrator (modified)
├── SettingsSectionCard.tsx     # Reusable section card
├── BrokerPreviewModal.tsx      # Reusable preview modal
├── trading-settings/           # Feature-specific modals
│   ├── index.ts                # Barrel exports
│   ├── BrokerModal.tsx
│   ├── ServerModal.tsx
│   ├── CodeModal.tsx
│   ├── ExchangeModal.tsx
│   ├── UserModal.tsx
│   ├── StrategyModal.tsx
│   ├── StrategyTypeModal.tsx
│   └── TagModal.tsx
└── types/
    └── trading-settings.ts     # Shared types
```

### 3.2 Modal Extraction Pattern

**Before (inline in parent):**

```tsx
// In TradingNewSettings.tsx - 100+ lines of modal JSX
{showBrokerModal && (
  <div className="fixed inset-0 ...">
    <div className="bg-white ...">
      <h2>Add/Edit Broker</h2>
      <input value={brokerForm.name} onChange={...} />
      {/* ... many more fields ... */}
    </div>
  </div>
)}
```

**After (extracted component):**

```tsx
// BrokerModal.tsx - receives props, no internal state for form
interface BrokerModalProps {
  form: BrokerForm;
  editingId: number | null;
  onFormChange: (field: keyof BrokerForm, value: string) => void;
  onSave: () => void;
  onClose: () => void;
}

const BrokerModal = ({ form, editingId, onFormChange, onSave, onClose }: BrokerModalProps) => {
  return (
    <div className="fixed inset-0 ...">
      {/* ... */}
    </div>
  );
};
```

**Parent usage:**

```tsx
// TradingNewSettings.tsx
<BrokerModal
  form={brokerForm}
  editingId={editingBrokerId}
  onFormChange={(field, value) => setBrokerForm(prev => ({ ...prev, [field]: value }))}
  onSave={handleSaveBroker}
  onClose={() => setShowBrokerModal(false)}
/>
```

### 3.3 Shared Layout Component

**SettingsSectionCard** – reusable section wrapper:

```tsx
// SettingsSectionCard.tsx
interface SettingsSectionCardProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  count: number;
  addButtonLabel: string;
  onAdd: () => void;
  isLoading?: boolean;
  error?: string | null;
  children: React.ReactNode;
}

// Used for all sections: Brokers, Servers, Codes, Exchanges, etc.
<SettingsSectionCard
  title="Brokers"
  icon={Building2}
  count={brokers.length}
  addButtonLabel="Add Broker"
  onAdd={() => setShowBrokerModal(true)}
  isLoading={loadingBrokers}
  error={brokerError}
>
  {/* list items */}
</SettingsSectionCard>
```

### 3.4 Shared Types

**Types extracted to a shared file:**

```ts
// client/src/types/trading-settings.ts
export interface Broker { ... }
export interface ServerEntry { ... }
export interface Code { ... }
export interface Exchange { ... }
export interface UserEntry { ... }
export interface Strategy { ... }
export interface StrategyType { ... }
export interface TagEntry { ... }
```

### 3.5 Barrel Exports

**`trading-settings/index.ts`** – single import point:

```ts
export { default as BrokerModal } from './BrokerModal';
export { default as ServerModal } from './ServerModal';
export { default as CodeModal } from './CodeModal';
// ... etc
```

**Main component import:**

```tsx
import {
  BrokerModal,
  ServerModal,
  CodeModal,
  ExchangeModal,
  UserModal,
  StrategyModal,
  StrategyTypeModal,
  TagModal,
} from './trading-settings';
```

---

## 4. Step-by-Step Refactoring Checklist

1. **Create shared types** – Move interfaces to `types/` folder
2. **Extract modals** – One modal per file, props for form state and handlers
3. **Create folder** – Group related modals (e.g. `trading-settings/`)
4. **Add barrel export** – `index.ts` for clean imports
5. **Extract repeated UI** – Shared components (cards, layouts)
6. **Update parent** – Replace inline JSX with component usage
7. **Pass props** – Keep state in parent; pass down as props
8. **Test** – Verify behavior unchanged after refactor

---

## 5. State Management Guidelines

- **Lift state up** – Keep state in the parent when multiple children need it
- **Props down** – Pass data and handlers as props to extracted components
- **Avoid prop drilling** – If many levels deep, consider context or a small state library
- **Controlled components** – Modals receive `form` and `onFormChange`; parent owns state

---

## 6. Naming Conventions

| Item | Convention | Example |
|------|------------|---------|
| Modal components | `[Entity]Modal` | `BrokerModal`, `UserModal` |
| Shared components | Descriptive | `SettingsSectionCard`, `BrokerPreviewModal` |
| Feature folder | kebab-case | `trading-settings/` |
| Types file | `[feature]-types.ts` or `[feature].ts` | `trading-settings.ts` |
| Barrel file | `index.ts` | `trading-settings/index.ts` |

---

## 7. Related Files

- `client/src/components/TradingNewSettings.tsx` – Refactored parent
- `client/src/components/trading-settings/` – Extracted modals
- `client/src/components/SettingsSectionCard.tsx` – Shared layout
- `client/src/components/BrokerPreviewModal.tsx` – Shared preview
- `client/src/types/trading-settings.ts` – Shared types

---

## 8. Other Candidates for Refactoring

- **EmployeeDataEntry.tsx** (~1400 lines) – Consider extracting form modal, table, summary cards
- **TradingDataEntryDev.tsx** – Large file; could extract modal, chart, tree views
