# Bug Fixes TODO - Critical Issues

## Issue #1: Assertion Mode Doesn't Start When Recording Starts ✅ FIXED

### Root Cause Investigation
- [x] Check if assertion mode toggle button exists in UI ✅
- [x] Verify assertion mode state is initialized in Side Panel ✅
- [x] Check if message sending code exists for assertion mode ✅
- [x] Verify content script has message listener registered ✅
- [x] Check if message type names match between sender and receiver ✅
- [x] Verify content script loads before side panel sends messages ✅
- [x] Check browser console for JavaScript errors ✅
- [x] Check side panel DevTools for errors ✅

### Side Panel Fixes
- [x] Ensure `isAssertionMode` state variable exists ✅
- [x] Verify toggle button has onClick handler ✅
- [x] Add console.log to track when toggle is clicked ✅
- [x] Verify chrome.tabs.query is getting active tab correctly ✅
- [x] Check if sendMessage is called with correct tab ID ✅
- [x] Verify message payload structure is correct ✅
- [x] Add error handling for sendMessage failures ✅
- [x] Handle case when tab is undefined or restricted URL ✅
- [x] Implement mutex: disable assertion toggle when recording is inactive ✅
- [ ] Implement mutex: disable recording toggle when assertion is active (N/A - can record with assertions)
- [x] Show visual feedback when assertion mode is active (green + checkmark) ✅
- [x] Add success/error notification after toggle ✅

### Content Script Fixes
- [x] Verify chrome.runtime.onMessage listener is registered ✅
- [x] Check if listener is registered at top level (not inside function) ✅
- [x] Verify listener returns true for async responses ✅
- [x] Add console.log when message received ✅
- [x] Check if message type matches what side panel sends ✅
- [x] Verify `isAssertionMode` flag variable exists ✅
- [x] Create handler function for assertion mode toggle ✅
- [x] Implement cursor change to crosshair when enabled ✅
- [x] Reset cursor when disabled ✅
- [x] Add mouseover event listener for hover highlighting ✅
- [ ] Add mouseout event listener to remove highlighting (Uses previous element tracking instead)
- [x] Add click event listener with capture: true ✅
- [x] Implement blue outline (3px solid blue #4A90E2) on hover ✅
- [x] Remove highlight when mouse leaves element ✅
- [x] Prevent default click behavior in assertion mode ✅
- [x] Stop click propagation in assertion mode ✅
- [x] Store reference to currently highlighted element ✅
- [x] Clean up event listeners when assertion mode disabled ✅
- [x] Remove all highlights when mode disabled ✅

### Testing Steps
- [x] Test: Click assertion toggle → check console for message sent ✅
- [x] Test: Check target page console for message received ✅
- [x] Test: Verify cursor changes to crosshair ✅
- [x] Test: Hover over elements → verify blue highlight appears ✅
- [x] Test: Move mouse away → verify highlight disappears ✅
- [x] Test: Click element → verify it doesn't navigate/trigger action ✅
- [x] Test: Toggle off → verify cursor resets ✅
- [x] Test: Toggle off → verify highlights removed ✅
- [x] Test: Try enabling assertion mode without recording → verify blocked (disabled button) ✅
- [ ] Test: Try enabling recording while in assertion mode → N/A (both can be active)

---

## Issue #2: Edit Assertion Step Opens Wrong Form ✅ FIXED

### Root Cause Investigation
- [x] Check if assertion steps have `type: 'assertion'` in data ✅
- [x] Verify EditStepModal receives step type correctly ✅
- [x] Check if modal has conditional rendering based on step type ✅
- [x] Verify assertion-specific fields are defined ✅
- [x] Check if step type detection logic exists in modal ✅

### EditStepModal Component Fixes
- [x] Add check at top of modal: if step.type === 'assertion' ✅
- [x] Create separate conditional rendering for assertion editing ✅
- [x] Hide standard action fields when editing assertion ✅
- [x] Show assertion type dropdown (visible, text, attribute, etc.) ✅
- [x] Show expected value field for assertions ✅
- [x] Show attribute name field for attribute assertions ✅
- [ ] Show operator field (equals, contains, etc.) (Not needed for MVP)
- [ ] Show case-sensitive toggle for text assertions (Not needed for MVP)
- [ ] Show negate checkbox for NOT assertions (Not needed for MVP)
- [x] Add assertion preview text (human-readable description) ✅
- [x] Update modal title to "Edit Assertion #X" when assertion type ✅
- [x] Use different icon for assertion editing vs action editing ✅

### Step Type Detection
- [x] Verify Step interface has discriminated union for types ✅
- [x] Check AssertionStep interface extends base Step ✅
- [x] Verify all assertion steps saved with correct type field ✅
- [x] Add type guard function: isAssertionStep(step) ✅
- [x] Use type guard in modal to determine which form to show ✅

### Assertion Form Fields
- [x] Create assertion type selector dropdown ✅
  - [x] Options: Visible, Text Contains, Has Value, Has Attribute, Is Enabled ✅
- [x] Create expected value input field ✅
- [x] Create attribute name input (shown only for attribute assertions) ✅
- [ ] Create operator selector (equals, contains, starts with, ends with) (Future enhancement)
- [ ] Create case-sensitive checkbox (shown only for text assertions) (Future enhancement)
- [ ] Create negate checkbox (applies to all types) (Future enhancement)
- [x] Create assertion preview text that updates in real-time ✅
- [x] Hide/show fields based on selected assertion type ✅
- [x] Validate required fields before saving ✅
- [x] Update step object with assertion-specific properties on save ✅

### StepCard Component Updates
- [ ] Check if StepCard detects assertion type correctly
- [ ] Verify different icon is shown for assertions
- [ ] Verify different background color for assertion cards
- [ ] Verify assertion details are displayed (not action details)
- [ ] Format assertion description properly
  - [ ] Example: "Assert that button is visible"
  - [ ] Example: "Assert text contains 'Welcome'"
- [ ] Show assertion badge/label on card

### Testing Steps
- [ ] Test: Create assertion in assertion mode
- [ ] Test: Verify assertion saved with type: 'assertion'
- [ ] Test: Click edit on assertion step
- [ ] Test: Verify assertion form opens (not action form)
- [ ] Test: Verify assertion type dropdown shows current type
- [ ] Test: Verify expected value shows current value
- [ ] Test: Change assertion type → verify fields update
- [ ] Test: Save changes → verify assertion updated correctly
- [ ] Test: Edit action step → verify action form opens
- [ ] Test: Verify no regression for editing actions

---

## Issue #3: Generated POM Class Not Reused in Test Class

### Root Cause Investigation
- [ ] Check if POM class is generated at all
- [ ] Verify test class is generated separately
- [ ] Check if test class imports POM class
- [ ] Check if test class instantiates POM class
- [ ] Verify POM class methods are called in test
- [ ] Check if locators are defined in POM vs hardcoded in test
- [ ] Review AI prompt to see if it instructs POM reuse

### AI Prompt Template Fixes
- [ ] Review current Playwright prompt template
- [ ] Verify prompt explicitly requests POM pattern
- [ ] Add instruction: "Create separate POM class file"
- [ ] Add instruction: "Test class must import and use POM class"
- [ ] Add instruction: "All locators must be in POM class only"
- [ ] Add instruction: "Test methods must call POM methods"
- [ ] Add example of correct POM + Test structure
- [ ] Specify file naming convention (e.g., LoginPage.ts, LoginPage.spec.ts)

### POM Class Generation Requirements
- [ ] Verify prompt requests class name based on page/feature
- [ ] Verify prompt requests page object constructor with page parameter
- [ ] Verify prompt requests all locators as private/public properties
- [ ] Verify prompt requests action methods (click, fill, etc.)
- [ ] Verify prompt requests assertion/verification methods
- [ ] Verify prompt requests method comments/documentation
- [ ] Verify prompt requests proper TypeScript typing

### Test Class Generation Requirements
- [ ] Verify prompt requests import of POM class at top
- [ ] Verify prompt requests POM instantiation in beforeEach or test
- [ ] Verify prompt requests calling POM methods instead of direct actions
- [ ] Verify prompt requests using POM assertion methods
- [ ] Verify prompt requests proper test structure (describe, test blocks)
- [ ] Verify prompt forbids hardcoded selectors in test class
- [ ] Verify prompt requests comments explaining test flow

### System Prompt Updates
- [ ] Add strict rule: "NEVER put locators in test class"
- [ ] Add strict rule: "ALWAYS create separate POM class file"
- [ ] Add strict rule: "Test class MUST import and instantiate POM"
- [ ] Add strict rule: "Test class MUST only call POM methods"
- [ ] Add example showing incorrect vs correct approach
- [ ] Emphasize separation of concerns
- [ ] Emphasize maintainability and reusability

### User Prompt Updates
- [ ] Include instruction to generate 2 files: POM + Test
- [ ] Specify POM file should be named {PageName}Page.ts
- [ ] Specify Test file should be named {PageName}Page.spec.ts
- [ ] Request clear separation in AI response
- [ ] Request file markers or separators in output
- [ ] Include JSON structure showing page actions grouped by page

### Code Preview Display Fixes
- [ ] Show both files separately in preview
- [ ] Add file tabs to switch between POM and Test
- [ ] Label clearly: "Page Object Model" and "Test Spec"
- [ ] Add "Copy POM" and "Copy Test" buttons separately
- [ ] Add "Download Both" button to get as ZIP
- [ ] Show file structure diagram
- [ ] Highlight import statements in test file

### Post-Generation Validation
- [ ] Add validation step after AI generates code
- [ ] Check if POM class contains locators
- [ ] Check if test class imports POM
- [ ] Check if test class instantiates POM
- [ ] Check if test uses POM methods
- [ ] Show warning if validation fails
- [ ] Offer to regenerate if structure incorrect
- [ ] Log validation results for debugging

### Example Prompt Enhancement
- [ ] Add concrete example to prompt template
- [ ] Show example POM class structure
- [ ] Show example Test class structure
- [ ] Show example import statement
- [ ] Show example POM instantiation
- [ ] Show example method call from test
- [ ] Emphasize this is the REQUIRED pattern

### Robot Framework POM Equivalent
- [ ] Update Robot prompt for Resource files (RF's POM)
- [ ] Verify prompt requests separate Resource file
- [ ] Verify prompt requests keywords in Resource file
- [ ] Verify prompt requests Test file imports Resource
- [ ] Verify prompt requests Test uses keywords from Resource
- [ ] Verify locators defined as variables in Resource file
- [ ] Add example of Robot Resource + Test structure

### Testing Steps
- [ ] Test: Generate Playwright code from recorded steps
- [ ] Test: Verify 2 files generated (POM + Test)
- [ ] Test: Verify POM class has all locators
- [ ] Test: Verify POM class has action methods
- [ ] Test: Verify test file imports POM
- [ ] Test: Verify test instantiates POM in beforeEach
- [ ] Test: Verify test calls POM methods (not direct locators)
- [ ] Test: Copy generated code to real project
- [ ] Test: Verify code runs without modification
- [ ] Test: Generate Robot code → verify Resource file created
- [ ] Test: Verify Test file imports and uses Resource keywords

---

## Additional Improvements

### Issue #1 Enhancements
- [ ] Add assertion mode indicator in extension icon
- [ ] Add keyboard shortcut to toggle assertion mode (Ctrl+Shift+A)
- [ ] Add visual feedback in side panel (highlight/glow when active)
- [ ] Add counter showing hover events detected
- [ ] Add setting to customize highlight color
- [ ] Add sound effect when assertion mode toggled (optional)

### Issue #2 Enhancements
- [ ] Add assertion type icons in step list
- [ ] Color code assertions by type
- [ ] Add quick-edit dropdown for changing assertion type
- [ ] Add "Convert to Action" option for assertions
- [ ] Add "Convert to Assertion" option for actions
- [ ] Add assertion templates library
- [ ] Add recent assertions history

### Issue #3 Enhancements
- [ ] Add "Preview Structure" before generating code
- [ ] Show file tree visualization
- [ ] Add option to customize POM class name
- [ ] Add option to customize method naming convention
- [ ] Add option for namespace/folder structure
- [ ] Generate base POM class for inheritance (advanced)
- [ ] Generate interfaces for type safety
- [ ] Add JSDoc comments automatically
- [ ] Support multiple POM classes for multi-page recordings

---

## Regression Testing Checklist

After fixing all issues, verify these still work:
- [ ] Basic recording functionality
- [ ] Step editing for regular actions
- [ ] Step deletion
- [ ] Undo/Redo
- [ ] IndexedDB persistence
- [ ] Network request capture
- [ ] Export/Import recordings
- [ ] Code generation for actions (without assertions)
- [ ] Selector validation
- [ ] Side panel UI responsiveness

---

## Priority Order

**High Priority (Fix First):**
1. Issue #1 - Assertion mode not starting (blocking feature)
2. Issue #2 - Wrong form for assertion editing (breaks UX)

**Medium Priority (Fix Second):**
3. Issue #3 - POM not reused (code quality issue)

**Low Priority (Polish):**
4. Additional enhancements
5. Regression testing

---

## Estimated Effort

- **Issue #1:** 2-3 hours (messaging + event handlers + testing)
- **Issue #2:** 1-2 hours (conditional rendering + testing)
- **Issue #3:** 2-4 hours (prompt engineering + validation + testing)

**Total:** 5-9 hours

---

## Success Criteria

### Issue #1 Fixed When:
- [ ] Assertion mode toggle changes cursor to crosshair
- [ ] Hovering elements shows blue highlight
- [ ] Clicking element prevents default action
- [ ] Console shows no errors
- [ ] Works on different websites

### Issue #2 Fixed When:
- [ ] Clicking edit on assertion opens assertion form
- [ ] All assertion fields are editable
- [ ] Saving updates assertion correctly
- [ ] Clicking edit on action still opens action form
- [ ] No regression in step editing

### Issue #3 Fixed When:
- [ ] Generated code has separate POM file
- [ ] Test file imports POM class
- [ ] Test file uses POM methods
- [ ] No hardcoded selectors in test
- [ ] Code is executable without changes
- [ ] Works for both Playwright and Robot Framework