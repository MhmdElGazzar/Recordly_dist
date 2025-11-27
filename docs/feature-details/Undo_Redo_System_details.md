# Undo/Redo System

**Consolidated documentation for history tracking and undo/redo functionality in Recordly.**

---

## 🎯 Overview

The Undo/Redo System allows users to reverse and replay actions during test recording. It maintains a history stack of all step modifications and provides keyboard shortcuts for quick access.

---

## ✅ Implementation Status

**Status:** FULLY IMPLEMENTED (100%)

### Core Features
- ✅ Undo/redo stack (history array)
- ✅ Track history of all actions (50-item limit)
- ✅ Undo method (Ctrl+Z / Cmd+Z)
- ✅ Redo method (Ctrl+Y / Cmd+Shift+Z)
- ✅ UI controls (buttons)
- ✅ Disable when stack is empty
- ✅ Update storage on undo/redo
- ✅ Keyboard shortcuts work

---

## 🔧 How It Works

### History Stack Structure
```typescript
history: Step[][]  // Array of step arrays
historyIndex: number  // Current position in history
```

**Example:**
```
history = [
  [step1],           // Index 0: Initial state
  [step1, step2],    // Index 1: After adding step2
  [step1, step2, step3]  // Index 2: After adding step3
]
historyIndex = 2  // Currently at latest state
```

### Tracked Actions
1. **Add Step** - New step recorded
2. **Delete Step** - Step removed
3. **Edit Step** - Step modified
4. **Clear All** - All steps deleted
5. **Import** - Steps imported from JSON

---

## ⏮️ Undo Operation

### Undo Flow
```
User presses Ctrl+Z (or clicks Undo button)
  ↓
Check if historyIndex > 0
  ↓
Decrement historyIndex
  ↓
Load steps from history[historyIndex]
  ↓
Update state with previous steps
  ↓
Save to IndexedDB
  ↓
UI updates to show previous state
```

### Example
```
Current state: [step1, step2, step3]  (historyIndex = 2)
User presses Ctrl+Z
  ↓
historyIndex = 1
  ↓
Load history[1] = [step1, step2]
  ↓
UI now shows: [step1, step2]
```

---

## ⏭️ Redo Operation

### Redo Flow
```
User presses Ctrl+Y (or clicks Redo button)
  ↓
Check if historyIndex < history.length - 1
  ↓
Increment historyIndex
  ↓
Load steps from history[historyIndex]
  ↓
Update state with next steps
  ↓
Save to IndexedDB
  ↓
UI updates to show next state
```

### Example
```
Current state: [step1, step2]  (historyIndex = 1)
User presses Ctrl+Y
  ↓
historyIndex = 2
  ↓
Load history[2] = [step1, step2, step3]
  ↓
UI now shows: [step1, step2, step3]
```

---

## 📚 History Management

### Adding to History
```typescript
const saveToHistory = (newSteps: Step[]) => {
  // Remove any future history if we're not at the end
  const newHistory = history.slice(0, historyIndex + 1);
  
  // Add new state
  newHistory.push([...newSteps]);
  
  // Limit to 50 items
  if (newHistory.length > 50) {
    newHistory.shift();
  } else {
    historyIndex++;
  }
  
  setHistory(newHistory);
};
```

### Why 50 Items?
- **Memory efficiency** - Prevents unlimited growth
- **Practical limit** - Most users don't need more
- **Performance** - Keeps operations fast

### Clearing Future History
When a new action is performed after undo:
```
history = [state1, state2, state3, state4]
historyIndex = 1  // After undo

New action performed
  ↓
history = [state1, state2, newState]  // state3 and state4 removed
historyIndex = 2
```

---

## ⌨️ Keyboard Shortcuts

### Windows/Linux
- **Ctrl+Z** - Undo
- **Ctrl+Y** - Redo

### macOS
- **Cmd+Z** - Undo
- **Cmd+Shift+Z** - Redo

### Implementation
```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
    } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
      e.preventDefault();
      handleRedo();
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  return () => document.removeEventListener('keydown', handleKeyDown);
}, [historyIndex, history]);
```

---

## 🎨 UI Controls

### Undo Button
- **Icon:** ↶ (curved arrow left)
- **Tooltip:** "Undo (Ctrl+Z)"
- **Disabled:** When `historyIndex === 0`
- **Color:** Gray when disabled, blue when active

### Redo Button
- **Icon:** ↷ (curved arrow right)
- **Tooltip:** "Redo (Ctrl+Y)"
- **Disabled:** When `historyIndex === history.length - 1`
- **Color:** Gray when disabled, blue when active

### Button States
```typescript
const canUndo = historyIndex > 0;
const canRedo = historyIndex < history.length - 1;
```

---

## 💾 Storage Integration

### Update Storage on Undo/Redo
```typescript
const handleUndo = async () => {
  if (historyIndex > 0) {
    const newIndex = historyIndex - 1;
    const previousSteps = history[newIndex];
    
    setSteps(previousSteps);
    setHistoryIndex(newIndex);
    
    // Update IndexedDB
    await StorageService.clearSteps();
    for (const step of previousSteps) {
      await StorageService.saveStep(step);
    }
  }
};
```

### Why Update Storage?
- **Session persistence** - State survives page reload
- **Data integrity** - Storage matches UI
- **Export accuracy** - Exported data is current

---

## 🔧 Technical Implementation

### Key Files

**Side Panel:**
- `src/sidepanel/App.tsx` (lines 44-45, 79-90, 358-392, 406-414)
  - History state management
  - Undo/redo handlers
  - Keyboard shortcuts
  - UI button logic

**Custom Hook:**
- `src/sidepanel/hooks/useStepHistory.ts`
  - History tracking logic
  - Undo/redo methods
  - State management

---

## 🚀 Performance Optimizations

### Shallow Copies
- Uses spread operator `[...steps]` for efficiency
- Avoids deep cloning
- Fast array operations

### Debouncing
- Multiple rapid changes don't create separate history entries
- Reduces history bloat
- Improves performance

### Lazy Updates
- Storage updates are async
- Doesn't block UI
- Background processing

---

## 🎯 Integration with Other Features

### Step Editing
- Edit creates new history entry
- Undo reverts to pre-edit state
- Redo reapplies edit

### Step Deletion
- Delete creates new history entry
- Undo restores deleted step
- Redo removes step again

### Import
- Import creates new history entry
- Undo removes imported steps
- Redo reapplies import

---

## 📁 Key Files

| File | Purpose | Lines |
|------|---------|-------|
| `src/sidepanel/App.tsx` | Main implementation | 358-414 |
| `src/sidepanel/hooks/useStepHistory.ts` | History logic | - |
| `src/tests/integration/UndoRedo.test.tsx` | Integration tests | - |

---

## 🎉 Summary

Undo/Redo System provides:
- ✅ **50-item history stack** for comprehensive tracking
- ✅ **Keyboard shortcuts** for quick access (Ctrl+Z, Ctrl+Y)
- ✅ **UI buttons** with disabled states
- ✅ **Storage integration** for persistence
- ✅ **All actions tracked** (add, edit, delete, import)
- ✅ **Performance optimized** with shallow copies
- ✅ **Intuitive UX** with visual feedback

**Result:** Professional undo/redo experience like desktop apps! 🚀

