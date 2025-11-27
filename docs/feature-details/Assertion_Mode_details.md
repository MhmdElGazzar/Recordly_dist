# Assertion Mode

**Consolidated documentation for assertion recording in Recordly.**

---

## 🎯 Overview

Assertion Mode allows you to add test assertions to your recordings. Instead of recording interactions, you can click elements to create assertions that verify their state, content, or attributes.

---

## ✅ Implementation Status

**Status:** FULLY IMPLEMENTED (100%)

### Core Features
- ✅ Assertion Mode toggle in Side Panel
- ✅ Track assertion mode state
- ✅ Send mode change to content script
- ✅ Cursor change to crosshair in content script
- ✅ Inject CSS for cursor style
- ✅ Remove style when mode disabled
- ✅ Modified event handling in assertion mode
- ✅ Prevent normal click recording
- ✅ Hover listener with blue highlight
- ✅ Assertion overlay/dialog injected in page DOM
- ✅ 5 assertion types available
- ✅ ASSERTION step type in TypeScript
- ✅ Side panel displays assertions with special styling
- ✅ Distinct assertion icon

---

## 🎯 Assertion Types

### 1. **Is Visible**
- Verifies element is visible on the page
- Checks display, visibility, and opacity
- **Use case:** Confirm modal/dialog appears

### 2. **Contains Text**
- Verifies element contains specific text
- Case-sensitive matching
- **Use case:** Verify success message displays

### 3. **Has Value**
- Verifies input/textarea has specific value
- For form fields only
- **Use case:** Confirm form pre-fills correctly

### 4. **Has Attribute**
- Verifies element has specific attribute value
- Can check any HTML attribute
- **Use case:** Verify button is disabled

### 5. **Is Enabled**
- Verifies element is enabled (not disabled)
- Opposite of disabled state
- **Use case:** Confirm submit button is clickable

---

## 🎨 Visual Feedback

### Toggle Button
- **Normal state:** Gray "Assert" button
- **Active state:** Green pulsing button with checkmark ✓
- **Loading state:** Spinner while toggling
- **Disabled:** When recording is not active

### Cursor Change
- **Crosshair cursor** appears when assertion mode is active
- Indicates precision clicking mode
- Removed when mode is disabled

### Hover Highlighting
- **Blue outline** (3px solid #4A90E2) on hover
- **2px offset** for better visibility
- Previous highlight removed when moving to new element
- Skips Recordly's own UI elements

### Assertion Dialog
- **Modal overlay** with semi-transparent background
- **Centered dialog** with white background
- **Rounded corners** (12px border-radius)
- **Shadow** for depth (0 20px 40px)
- **Gradient button** for primary action

---

## 🔧 How It Works

### Step 1: Enable Assertion Mode
```
User clicks "Assert" button in side panel
  ↓
Side panel sends ASSERTION_MODE_UPDATE message
  ↓
Content script receives message
  ↓
Crosshair cursor applied
  ↓
Hover listener activated
  ↓
Click behavior modified
```

### Step 2: Hover Over Element
```
Mouse moves over element
  ↓
Hover listener detects element
  ↓
Blue outline applied
  ↓
Previous highlight removed
  ↓
Ready for click
```

### Step 3: Click Element
```
User clicks element
  ↓
Click event intercepted
  ↓
Normal recording prevented
  ↓
Selector generated
  ↓
Assertion dialog opens
```

### Step 4: Create Assertion
```
User selects assertion type
  ↓
User enters expected value (if needed)
  ↓
User clicks "Add Assertion"
  ↓
Assertion step created
  ↓
Sent to side panel
  ↓
Displayed with special icon
  ↓
Saved to IndexedDB
```

---

## 📊 Assertion Step Structure

```typescript
interface AssertionStep extends Step {
  type: 'ASSERTION';
  assertionType: 'visible' | 'text' | 'attribute' | 'value' | 'enabled';
  expectedValue?: string;
}
```

**Fields:**
- `id` - Unique identifier
- `type` - Always "ASSERTION"
- `target` - Element tag name
- `selector` - Generated locator
- `assertionType` - One of 5 types
- `expectedValue` - Expected value (optional for "visible" and "enabled")
- `timestamp` - When assertion was created
- `index` - Sequential number
- `confidence` - Selector confidence score

---

## 🎨 UI Display

### Assertion Icon
- **Checkmark icon** (✓) instead of regular action icons
- **Green color** to distinguish from interactions
- **Special badge** showing assertion type

### Assertion Card
- **Different background** color (light green tint)
- **Assertion type** displayed prominently
- **Expected value** shown (if applicable)
- **Edit button** opens assertion-specific form
- **Delete button** removes assertion

### Edit Modal for Assertions
- **Title:** "🎯 Edit Assertion #X"
- **Assertion Type dropdown** with 5 options
- **Expected Value field** (conditional visibility)
- **Real-time preview** of assertion
- **Save** updates assertion in storage

---

## 🔧 Technical Implementation

### Key Files

**Content Script:**
- `src/content/content.ts` (595 lines)
  - Assertion mode toggle: lines 154-169, 171-190
  - Assertion dialog: lines 309-421
  - Hover highlighting
  - Click interception

**Assertion Dialog UI:**
- `src/content/ui/AssertionDialog.ts` (133 lines)
  - Dialog creation and styling
  - Event handlers
  - Form submission
  - Cleanup

**Side Panel:**
- `src/sidepanel/App.tsx`
  - Assertion mode toggle: lines 252-272
  - State management
  - Message sending

**Styles:**
- `src/sidepanel/styles-assertion.css` (19 lines)
  - Green pulsing button
  - Animation keyframes

**Types:**
- `src/shared/types.ts`
  - AssertionStep interface: lines 28-32

---

## 🚀 Performance Optimizations

### Event Handling
- Click events use capture phase
- `preventDefault()` and `stopPropagation()` prevent normal behavior
- Early exit if context is invalid

### Hover Optimization
- Only one element highlighted at a time
- Previous highlight removed before applying new one
- Skips Recordly UI elements (ID starts with `recordly-`)

### Dialog Management
- Only one dialog exists at a time
- Previous dialog cleaned up before creating new one
- Event listeners properly removed on close

---

## 🎯 Integration with Other Features

### Browser Interaction Recording
- Assertion mode disables normal recording
- Click events intercepted before recording
- Can switch between modes seamlessly

### Smart Locator Generation
- Same selector generation used for assertions
- Confidence scores apply to assertions
- AI locators work in assertion mode

### Code Generation
- Assertions included in generated test code
- Playwright: `await expect(locator).toBeVisible()`
- Robot Framework: `Element Should Be Visible ${locator}`

### Step Editing
- Assertions can be edited after creation
- Special form for assertion-specific fields
- Type can be changed post-creation

---

## 📁 Key Files

| File | Purpose | Lines |
|------|---------|-------|
| `src/content/content.ts` | Assertion mode logic | 595 |
| `src/content/ui/AssertionDialog.ts` | Dialog UI component | 133 |
| `src/sidepanel/App.tsx` | Mode toggle & state | 696 |
| `src/sidepanel/styles-assertion.css` | Button styling | 19 |
| `src/shared/types.ts` | TypeScript interfaces | 79 |

---

## 🎉 Summary

Assertion Mode provides:
- ✅ **5 assertion types** for comprehensive testing
- ✅ **Visual feedback** with crosshair and blue highlighting
- ✅ **Modal dialog** for easy assertion creation
- ✅ **Special UI treatment** for assertions in step list
- ✅ **Seamless integration** with recording workflow
- ✅ **Edit capability** for post-creation modifications
- ✅ **Code generation support** for both frameworks

**Result:** Professional test assertions with minimal effort! 🚀

