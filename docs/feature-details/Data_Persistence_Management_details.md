# Data Persistence & Management

**Consolidated documentation for storage, export, import, and step management in Recordly.**

---

## 🎯 Overview

Data Persistence & Management handles all storage operations for recorded steps. It uses IndexedDB for local storage, provides export/import functionality, and manages step lifecycle (create, read, update, delete).

---

## ✅ Implementation Status

**Status:** FULLY IMPLEMENTED (100%)

### Core Features
- ✅ IndexedDB setup with `idb` library
- ✅ `StorageService` class with all methods
- ✅ Object store schema with indexes
- ✅ Side panel integration with auto-save
- ✅ Session restoration on mount
- ✅ Loading states with skeleton loader
- ✅ Clear/Delete functionality with confirmation
- ✅ Undo/Redo with history tracking (EXTRA)
- ✅ Error handling throughout
- ✅ Export to JSON (EXTRA)
- ✅ Import from JSON (EXTRA)

---

## 📦 Storage Service Methods

### Core Methods

#### `initDB()`
- Initializes IndexedDB database
- Creates object store: "steps"
- Sets up indexes: "timestamp", "type"
- Returns database instance

#### `saveStep(step)`
- Saves a single step to IndexedDB
- Auto-generates ID if not present
- Returns saved step

#### `getAllSteps()`
- Retrieves all steps from database
- Sorted by index (sequential order)
- Returns array of steps

#### `clearSteps()`
- Deletes all steps from database
- Used for "Clear All" functionality
- Returns void

#### `deleteStep(id)`
- Deletes a single step by ID
- Used for individual step deletion
- Returns void

### Extra Methods

#### `exportRecording()`
- Exports all steps as JSON
- Includes metadata (timestamp, version)
- Returns JSON string

#### `importRecording(json, merge)`
- Imports steps from JSON string
- `merge=true`: Adds to existing steps
- `merge=false`: Replaces all steps
- Returns count of imported steps

#### `getStepCount()`
- Returns total number of steps
- Useful for UI display

#### `getStepsByType(type)`
- Filters steps by type (click, input, assertion, etc.)
- Returns filtered array

---

## 🗄️ Database Schema

### Object Store: "steps"
```typescript
{
  keyPath: 'id',
  autoIncrement: false
}
```

### Indexes
- **timestamp** - For chronological sorting
- **type** - For filtering by step type

### Step Structure
```typescript
interface Step {
  id: string;
  type: string;
  target: string;
  selector: string;
  value?: string;
  timestamp: number;
  index: number;
  innerHTML: string;
  attributes: Record<string, string>;
  confidence: number;
  relatedNetworkRequests?: NetworkRequest[];
}
```

---

## 💾 Auto-Save Functionality

### When Steps Are Saved
1. **New step recorded** - Immediately saved
2. **Step edited** - Saved on "Save" button click
3. **Step deleted** - Removed from database
4. **Import** - All imported steps saved

### Save Flow
```
User action (click, input, etc.)
  ↓
Step object created
  ↓
Sent to side panel via message
  ↓
Side panel receives step
  ↓
StorageService.saveStep() called
  ↓
Saved to IndexedDB
  ↓
UI updated
```

---

## 🔄 Session Restoration

### On Extension Open
```
Side panel mounts
  ↓
useEffect runs
  ↓
StorageService.getAllSteps() called
  ↓
Steps loaded from IndexedDB
  ↓
State updated with steps
  ↓
UI renders steps
```

### Loading States
- **Skeleton loader** shown while loading
- **Empty state** if no steps found
- **Error message** if load fails

---

## 📤 Export Functionality

### Export Format
```json
{
  "version": "1.0",
  "timestamp": 1700000000000,
  "steps": [
    {
      "id": "step-1234-5678",
      "type": "click",
      "target": "button",
      "selector": "#submit",
      "timestamp": 1700000000000,
      "index": 0,
      "confidence": 100
    }
  ]
}
```

### Export Flow
```
User clicks "Export" button
  ↓
StorageService.exportRecording() called
  ↓
All steps retrieved from IndexedDB
  ↓
JSON object created with metadata
  ↓
JSON.stringify() called
  ↓
Blob created
  ↓
Download triggered
  ↓
File saved: recording-{timestamp}.json
```

---

## 📥 Import Functionality

### Import Flow
```
User selects JSON file
  ↓
File read with FileReader
  ↓
JSON.parse() called
  ↓
Validation performed
  ↓
StorageService.importRecording() called
  ↓
Steps saved to IndexedDB
  ↓
UI refreshed with new steps
```

### Validation
- ✅ Valid JSON format
- ✅ Required fields present (id, type, selector)
- ✅ Correct data types
- ❌ Rejects invalid/corrupted files

### Merge Options
- **Replace (merge=false):** Clears existing steps first
- **Merge (merge=true):** Adds to existing steps

---

## 🗑️ Delete Functionality

### Delete Single Step
```
User clicks delete button
  ↓
Confirmation (optional)
  ↓
StorageService.deleteStep(id) called
  ↓
Step removed from IndexedDB
  ↓
State updated (step filtered out)
  ↓
UI re-renders
```

### Clear All Steps
```
User clicks "Clear All" button
  ↓
Confirmation dialog shown
  ↓
User confirms
  ↓
StorageService.clearSteps() called
  ↓
All steps deleted from IndexedDB
  ↓
State reset to empty array
  ↓
Empty state displayed
```

---

## ✏️ Edit Functionality

### Edit Flow
```
User clicks edit button
  ↓
Edit modal opens
  ↓
Form pre-filled with step data
  ↓
User modifies fields
  ↓
User clicks "Save"
  ↓
Validation performed
  ↓
Step updated in state
  ↓
StorageService.saveStep() called
  ↓
IndexedDB updated
  ↓
Modal closes
  ↓
UI reflects changes
```

### Editable Fields
- Selector
- Value (for input/change steps)
- Assertion type (for assertions)
- Expected value (for assertions)

---

## 🔧 Technical Implementation

### Key Files

**Storage Service:**
- `src/shared/services/StorageService.ts` (191 lines)
  - All CRUD operations
  - Export/import logic
  - Error handling

**Side Panel Integration:**
- `src/sidepanel/App.tsx` (lines 60-77, 274-308)
  - Auto-save on new steps
  - Session restoration
  - Delete/clear handlers

**Tests:**
- `src/tests/shared/services/StorageService.test.ts`
  - Unit tests for all methods
  - Mock IndexedDB
  - Edge case coverage

---

## 🚀 Performance Optimizations

### Efficient Queries
- Uses IndexedDB indexes for fast lookups
- Sorted retrieval by index field
- Minimal data transfer

### Batch Operations
- Import processes multiple steps efficiently
- Transaction-based writes
- Atomic operations

### Error Recovery
- Try-catch blocks throughout
- Graceful degradation
- User-friendly error messages

### Memory Management
- Steps loaded on demand
- No unnecessary data retention
- Proper cleanup on unmount

---

## 🎯 Integration with Other Features

### Browser Interaction Recording
- New steps auto-saved immediately
- No manual save required
- Seamless integration

### Undo/Redo
- History tracked separately
- Storage updated on undo/redo
- Consistent state maintained

### Code Generation
- All steps loaded for generation
- Network requests included
- Complete test context available

---

## 📁 Key Files

| File | Purpose | Lines |
|------|---------|-------|
| `src/shared/services/StorageService.ts` | Storage operations | 191 |
| `src/sidepanel/App.tsx` | Integration & UI | 696 |
| `src/tests/shared/services/StorageService.test.ts` | Unit tests | - |

---

## 🎉 Summary

Data Persistence & Management provides:
- ✅ **IndexedDB storage** for reliability
- ✅ **Auto-save** for convenience
- ✅ **Session restoration** for continuity
- ✅ **Export/Import** for portability
- ✅ **CRUD operations** for flexibility
- ✅ **Error handling** for robustness
- ✅ **Performance optimized** for speed

**Result:** Reliable, persistent storage with zero data loss! 🚀

