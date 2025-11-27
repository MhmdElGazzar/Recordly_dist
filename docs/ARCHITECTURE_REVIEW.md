# 🏗️ Architecture & Clean Code Review

**Date:** November 27, 2025  
**Focus:** Structure Analysis & Clean Code Principles

---

## 📂 **1. Current Structure Overview**

The project follows a modular, domain-driven structure typical for Chrome Extensions using React:

```
src/
├── background/       # Service Workers (Network capture)
├── content/          # Content Scripts (DOM recording, interaction)
├── sidepanel/        # UI (React App, State, Components)
├── shared/           # Cross-layer Utilities (Types, Services)
└── tests/            # Test Suite (Unit & Integration)
```

**✅ Strengths:**
- **Separation of Environments:** Clear distinction between `background`, `content`, and `sidepanel` contexts.
- **Shared Layer:** `shared/` directory effectively prevents code duplication for types and services.
- **Component-Based UI:** `sidepanel/components/` suggests a move towards atomic design.

---

## 🔍 **2. Code Quality Analysis (Clean Code Principles)**

### **A. `src/sidepanel/App.tsx` (The "God Component")**
**Status:** ⚠️ **Needs Refactoring**

*   **Observation:** This file is ~750 lines long. It manages:
    1.  Global State (`steps`, `recording`, `history`)
    2.  Chrome Communication (`sendMessage`, `tabs.query`)
    3.  Business Logic (Undo/Redo, Export/Import)
    4.  UI Rendering
*   **Violations:**
    *   **Single Responsibility Principle (SRP):** The component handles *how it looks* AND *how it works* AND *how data is stored*.
    *   **Separation of Concerns:** Business logic (like "Start Recording") is mixed with UI event handlers.

**🛠️ Recommendation:** Extract Logic into Custom Hooks
*   `useRecording()`: Manages recording state and Chrome messaging.
*   `useStepHistory()`: Manages Undo/Redo logic.
*   `useStepStorage()`: Manages persistence.

### **B. `src/content/content.ts` (The "Recorder")**
**Status:** ⚠️ **Mixed Responsibilities**

*   **Observation:** The `Recorder` class encapsulates recording state well. However:
    *   **Line 339-451 (`showAssertionDialog`):** Contains ~100 lines of raw HTML/CSS string generation for the assertion modal.
*   **Violations:**
    *   **Separation of Concerns:** "View" logic (HTML strings) is hardcoded inside the "Controller" (Recorder logic).
*   **Strengths:**
    *   **Event Handling:** `attachListeners` / `removeListeners` is clean and manages memory well (cleanup).

**🛠️ Recommendation:**
*   Move the assertion dialog generation to a dedicated `AssertionDialog.ts` class.
*   Use a separate stylesheet or injected CSS file instead of inline styles.

### **C. `src/shared/` (The "Clean Core")**
**Status:** ✅ **Excellent**

*   **Observation:**
    *   `StorageService`: Abstraction over IndexedDB.
    *   `OpenAIService`: Abstraction over API calls.
    *   `LocatorGenerator`: Pure function logic for selectors.
*   **Compliance:**
    *   **SRP:** Each service does exactly one thing.
    *   **DRY:** These are reused across tests and the app.
    *   **Testability:** These are the easiest parts to test because they are decoupled from the UI.

---

## 🚀 **3. Proposed Refactoring Plan (MVP 3)**

### **Phase 1: Decompose `App.tsx`**
Create a `hooks/` directory in `sidepanel`:
```typescript
// Example: src/sidepanel/hooks/useRecording.ts
export function useRecording() {
  const [isRecording, setIsRecording] = useState(false);
  // ... toggle logic ...
  return { isRecording, toggleRecording };
}
```

### **Phase 2: Extract Assertion UI**
Create `src/content/ui/AssertionDialog.ts`:
```typescript
export class AssertionDialog {
  show(element, onSave) {
    // ... HTML generation ...
  }
}
```

### **Phase 3: Centralize Constants**
*   Move SVG icons from `App.tsx` to `src/sidepanel/assets/Icons.tsx`.
*   Move inline styles in `content.ts` to `src/content/styles.css`.

---

## 🎯 **Summary**

The codebase is **functional and robust**, but as features grow (like the new Assertion Mode), the main files (`App.tsx`, `content.ts`) are becoming saturated.

**Immediate "Clean Code" Win:**
Extracting the `toggleRecording` and `toggleAssertionMode` logic from `App.tsx` into a custom hook would instantly reduce complexity and improve readability.

