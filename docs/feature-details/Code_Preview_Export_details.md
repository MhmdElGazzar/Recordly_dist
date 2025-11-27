# Code Preview & Export

**Consolidated documentation for code preview, syntax highlighting, and export functionality in Recordly.**

---

## 🎯 Overview

Code Preview & Export provides a beautiful interface for viewing, copying, and downloading generated test code. It includes syntax highlighting, proper formatting, and export options for both Playwright and Robot Framework.

---

## ✅ Implementation Status

**Status:** FULLY IMPLEMENTED (100%)

### Core Features
- ✅ Code Preview UI component
- ✅ Syntax highlighting (custom styling)
- ✅ Copy to Clipboard functionality
- ✅ Download functionality (.ts or .robot files)
- ✅ Proper filenames based on test name
- ✅ Error handling with user-friendly messages
- ✅ Modal overlay with dark theme
- ✅ Split file display (POM + Test)

---

## 🎨 Code Preview UI

### Modal Design
- **Full-screen overlay** with semi-transparent background
- **Centered modal** with max-width for readability
- **Dark theme** for code display
- **Rounded corners** and shadows
- **Responsive** layout

### Code Display
- **Syntax highlighting** with color-coded elements
- **Line numbers** (optional)
- **Monospace font** (Fira Code, Consolas, Monaco)
- **Scrollable** for long code
- **Copy button** with success feedback

### Split View (POM + Test)
- **Two code blocks** side by side (or stacked on mobile)
- **Separate copy buttons** for each file
- **Clear labels** (Page Object, Test File)
- **Download both** or individual files

---

## 📋 Copy to Clipboard

### How It Works
```
User clicks "Copy" button
  ↓
navigator.clipboard.writeText() called
  ↓
Code copied to clipboard
  ↓
Button text changes to "Copied!" ✓
  ↓
Green checkmark shown
  ↓
After 2 seconds, resets to "Copy"
```

### Fallback for Older Browsers
```typescript
if (navigator.clipboard) {
  await navigator.clipboard.writeText(code);
} else {
  // Fallback: Create textarea, select, copy
  const textarea = document.createElement('textarea');
  textarea.value = code;
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}
```

### Success Feedback
- **Button text:** "Copy" → "Copied!" ✓
- **Button color:** Blue → Green
- **Icon change:** 📋 → ✓
- **Auto-reset:** After 2 seconds

---

## 💾 Download Functionality

### File Creation
```
User clicks "Download" button
  ↓
Blob created from code string
  ↓
Object URL generated
  ↓
Anchor element created
  ↓
Download attribute set with filename
  ↓
Programmatic click triggered
  ↓
File downloaded
  ↓
Object URL revoked (cleanup)
```

### Filename Generation
**Playwright:**
- Page Object: `{testName}.page.ts`
- Test File: `{testName}.spec.ts`

**Robot Framework:**
- Keywords: `{testName}_keywords.robot`
- Test Cases: `{testName}_tests.robot`

**Example:**
```
Test Name: "Login Flow"
  ↓
Playwright POM: login-flow.page.ts
Playwright Test: login-flow.spec.ts
Robot Keywords: login-flow_keywords.robot
Robot Tests: login-flow_tests.robot
```

### Download Implementation
```typescript
const downloadFile = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
```

---

## 🎨 Syntax Highlighting

### Custom Styling
- **Keywords:** Purple (`#C678DD`)
- **Strings:** Green (`#98C379`)
- **Comments:** Gray (`#5C6370`)
- **Functions:** Blue (`#61AFEF`)
- **Numbers:** Orange (`#D19A66`)

### Implementation
```css
.code-preview {
  background: #282C34;
  color: #ABB2BF;
  font-family: 'Fira Code', 'Consolas', 'Monaco', monospace;
  padding: 20px;
  border-radius: 8px;
  overflow-x: auto;
}

.keyword { color: #C678DD; }
.string { color: #98C379; }
.comment { color: #5C6370; }
.function { color: #61AFEF; }
```

---

## 🔧 Technical Implementation

### Key Files

**Code Preview Component:**
- `src/sidepanel/CodePreview.tsx` (236 lines)
  - Modal UI
  - Copy functionality
  - Download functionality
  - Syntax highlighting
  - Split view logic

**Integration:**
- `src/sidepanel/App.tsx`
  - "Generate Code" button
  - Framework selection
  - Loading states
  - Error handling

**OpenAI Service:**
- `src/shared/services/OpenAIService.ts`
  - Code generation
  - Split file creation
  - Prompt templates

---

## 🚀 Performance Optimizations

### Lazy Rendering
- Code preview only rendered when modal is open
- Reduces initial load time
- On-demand syntax highlighting

### Efficient Copy
- Uses native Clipboard API when available
- Fallback for older browsers
- No external libraries needed

### Memory Management
- Object URLs revoked after download
- Modal unmounts when closed
- No memory leaks

---

## 🎯 Integration with Other Features

### AI Code Generation
- Displays generated code
- Shows both POM and Test files
- Handles generation errors

### Step Storage
- Loads all steps for generation
- Includes network requests
- Complete test context

### Settings
- Uses configured API key
- Respects model selection
- Framework preference

---

## 📁 Key Files

| File | Purpose | Lines |
|------|---------|-------|
| `src/sidepanel/CodePreview.tsx` | Preview UI & export | 236 |
| `src/sidepanel/App.tsx` | Integration | 696 |
| `src/shared/services/OpenAIService.ts` | Code generation | 444 |

---

## 🎉 Summary

Code Preview & Export provides:
- ✅ **Beautiful modal UI** with dark theme
- ✅ **Syntax highlighting** for readability
- ✅ **Copy to clipboard** with success feedback
- ✅ **Download functionality** with proper filenames
- ✅ **Split view** for POM + Test files
- ✅ **Error handling** for failed generations
- ✅ **Performance optimized** lazy rendering

**Result:** Professional code preview experience! 🚀

