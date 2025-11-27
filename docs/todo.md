# Recordly - Development Checklist

## Phase 1: The Skeleton & Communication

### Prompt 1: Project Initialization & Manifest V3
- [ ] Initialize Vite project with TypeScript support
- [ ] Configure Vite for Chrome Extension (multiple entry points)
- [ ] Create `package.json` with all dependencies
  - [ ] React & React-DOM
  - [ ] TypeScript
  - [ ] Vite plugins for Chrome Extension
  - [ ] idb library for IndexedDB
- [ ] Create `vite.config.ts`
  - [ ] Configure entry points: popup, sidepanel, background, content_script
  - [ ] Set up output structure for `dist/` folder
  - [ ] Configure build process for Chrome unpacked loading
- [ ] Create `manifest.json` (Manifest V3)
  - [ ] Set name, version, description
  - [ ] Add permissions: `activeTab`, `scripting`, `storage`, `sidePanel`, `tabs`, `webNavigation`, `webRequest`
  - [ ] Configure side panel (`side_panel` field)
  - [ ] Set action (extension icon) to open side panel
  - [ ] Define background service worker
  - [ ] Define content scripts configuration
- [ ] Create directory structure
  ```
  src/
  ├── background/
  │   └── background.ts
  ├── content/
  │   └── content.ts
  ├── sidepanel/
  │   ├── App.tsx
  │   ├── main.tsx
  │   └── index.html
  ├── popup/ (optional)
  └── shared/
      └── types.ts
  ```
- [ ] Create minimal "Hello World" React component for Side Panel
- [ ] Create placeholder `background.ts`
- [ ] Create placeholder `content.ts`
- [ ] Test: Load extension as unpacked in Chrome
- [ ] Test: Verify side panel opens when clicking extension icon

### Prompt 2: The Event Bus (Messaging Infrastructure)
- [ ] Create `types.ts` with message type definitions
  - [ ] Define `RECORDING_STATUS_UPDATE` message type
  - [ ] Define `NEW_STEP_RECORDED` message type
  - [ ] Define `VALIDATE_SELECTOR` message type
  - [ ] Create discriminated union for all message types
  - [ ] Define `Step` interface (type, target, timestamp, selector, etc.)
- [ ] Create `RuntimeMessage` utility class/helpers
  - [ ] Abstract `chrome.runtime.sendMessage`
  - [ ] Abstract `chrome.runtime.onMessage`
  - [ ] Add TypeScript generics for type safety
  - [ ] Add error handling
- [ ] Implement message listener in `background.ts`
  - [ ] Set up relay logic if needed
  - [ ] Add message routing logic
  - [ ] Add logging for debugging
- [ ] Create `useChromeMessage` React hook in Side Panel
  - [ ] Listen for incoming messages
  - [ ] Filter by message type
  - [ ] Handle cleanup on unmount
  - [ ] Add TypeScript types for message payloads
- [ ] Test: Send message from content script to side panel
- [ ] Test: Verify type safety with intentionally wrong message type

---

## Phase 2: The Core Recorder (UI)

### Prompt 3: Basic DOM Recording & Highlighting
- [ ] Create `Recorder` class in `content.ts`
  - [ ] Add private `isRecording` boolean flag
  - [ ] Implement public `start()` method
  - [ ] Implement public `stop()` method
  - [ ] Implement public `toggle()` method
- [ ] Implement event listeners
  - [ ] Add `click` event listener
  - [ ] Add `input` event listener with debouncing (300ms)
  - [ ] Add `change` event listener
  - [ ] Store listener references for cleanup
- [ ] Create step object structure
  - [ ] Capture event type (click, input, change)
  - [ ] Capture target element reference
  - [ ] Capture timestamp (Date.now())
  - [ ] Add step index/sequence number
- [ ] Implement Simple Selector Generator (temporary)
  - [ ] Try `tag#id` format first
  - [ ] Fallback to `tag.class` format
  - [ ] Handle elements with multiple classes
  - [ ] Add selector to step object
- [ ] Implement visual highlighter
  - [ ] Create CSS for red border outline
  - [ ] Inject style on element interaction
  - [ ] Remove highlight after 2 seconds
  - [ ] Handle multiple rapid interactions
- [ ] Send step via messaging system
  - [ ] Use `RuntimeMessage` utility
  - [ ] Send `NEW_STEP_RECORDED` message type
  - [ ] Include complete step object
- [ ] Add listener for recording status changes from Side Panel
- [ ] Test: Click elements and verify highlighter appears
- [ ] Test: Verify events only fire when `isRecording` is true

### Prompt 4: Side Panel UI & Step Visualization
- [ ] Create `RecordingList` component
  - [ ] Set up component structure
  - [ ] Add TypeScript props interface
  - [ ] Implement rendering logic
- [ ] Implement `useChromeMessage` hook integration
  - [ ] Listen for `NEW_STEP_RECORDED` events
  - [ ] Update component state on message
  - [ ] Handle errors gracefully
- [ ] Manage steps state
  - [ ] Use `useState` for steps array
  - [ ] Implement add step function
  - [ ] Maintain insertion order
- [ ] Create step card component
  - [ ] Display step number (index + 1)
  - [ ] Display action type with icon
  - [ ] Display selector in code format (`<code>` tag)
  - [ ] Add timestamp display
  - [ ] Make card clickable for future features
- [ ] Implement Start/Stop Recording button
  - [ ] Create toggle button UI
  - [ ] Track recording state in component
  - [ ] Send `RECORDING_STATUS_UPDATE` message to content script
  - [ ] Update button text/style based on state
  - [ ] Add keyboard shortcut (optional)
- [ ] Style the UI
  - [ ] Choose styling approach (CSS modules / Tailwind / plain CSS)
  - [ ] Style recording button (primary action)
  - [ ] Style step cards (readable, compact)
  - [ ] Add empty state ("No steps recorded yet")
  - [ ] Make list scrollable
  - [ ] Add responsive layout
- [ ] Test: Start recording and verify button state changes
- [ ] Test: Click elements and verify they appear in list instantly
- [ ] Test: Verify step counter increments correctly

---

## Phase 3: State Management & Storage

### Prompt 5: Advanced Locator Logic (The "Brain")
- [ ] Create `LocatorGenerator` utility class
  - [ ] Set up class structure
  - [ ] Add method: `generateLocator(element: HTMLElement): string`
  - [ ] Add helper methods for each strategy
- [ ] Implement priority-based locator strategy
  - [ ] **Priority 1:** Check for `data-testid` attribute
  - [ ] **Priority 1:** Check for `data-test` attribute
  - [ ] **Priority 2:** Check for `aria-label` attribute
  - [ ] **Priority 2:** Check for `placeholder` attribute
  - [ ] **Priority 3:** Check for ID attribute
    - [ ] Validate ID is not dynamic (no numbers, no "ember", etc.)
    - [ ] Implement dynamic ID detection regex
  - [ ] **Priority 4:** Check for unique class combinations
    - [ ] Test if single class is unique
    - [ ] Try combinations of classes
    - [ ] Validate uniqueness with `querySelectorAll`
  - [ ] **Priority 5:** Use text content
    - [ ] Generate XPath with `text()` function
    - [ ] Alternatively generate Playwright `text=` selector
    - [ ] Trim and normalize text
  - [ ] **Priority 6:** CSS Path fallback
    - [ ] Find nearest parent with ID
    - [ ] Build path from that parent
    - [ ] Use `nth-child` if needed
- [ ] Enhance step object capture
  - [ ] Capture `innerHTML` of element
  - [ ] Capture all attributes as key-value object
  - [ ] Capture computed styles (optional)
  - [ ] Capture element dimensions/position (optional)
- [ ] Update `Recorder` class
  - [ ] Replace simple selector with `LocatorGenerator`
  - [ ] Store enhanced data in step object
  - [ ] Add selector confidence score (optional)
- [ ] Test: Verify priority order with various elements
- [ ] Test: Elements with `data-testid` always use that
- [ ] Test: Dynamic IDs are avoided
- [ ] Test: Text content selector works for buttons/links

### Prompt 6: IndexedDB & State Persistence
- [ ] Set up IndexedDB infrastructure
  - [ ] Install `idb` library or use raw IndexedDB API
  - [ ] Create database initialization function
  - [ ] Define database schema version
- [ ] Create `StorageService` class/module
  - [ ] Implement `initDB()` method
  - [ ] Implement `saveStep(step)` method
  - [ ] Implement `getAllSteps()` method
  - [ ] Implement `clearSteps()` method
  - [ ] Implement `deleteStep(id)` method
  - [ ] Add error handling for all operations
- [ ] Define object store schema
  - [ ] Store name: `current_recording`
  - [ ] Primary key: auto-increment ID
  - [ ] Indexes: timestamp, type
- [ ] Integrate with Side Panel
  - [ ] Initialize DB on component mount
  - [ ] Save to IndexedDB whenever new step arrives
  - [ ] Implement async/await properly
  - [ ] Add loading state while saving
- [ ] Implement session restoration
  - [ ] Load steps from IndexedDB on Side Panel mount
  - [ ] Display loading indicator
  - [ ] Handle empty state
  - [ ] Preserve step order
- [ ] Add Clear/Delete functionality
  - [ ] Create "Clear Recording" button in UI
  - [ ] Add confirmation dialog
  - [ ] Wipe IndexedDB store on confirm
  - [ ] Reset UI state
  - [ ] Send message to content script to reset
- [ ] Test: Record steps, close side panel, reopen → verify steps persist
- [ ] Test: Record steps, close browser, reopen → verify steps persist
- [ ] Test: Clear button properly resets everything

---

## Phase 4: Network Interception (API)

### Prompt 7: Network Recording (API Interception)
- [ ] Set up web request listeners in `background.ts`
  - [ ] Add `chrome.webRequest.onBeforeRequest` listener
  - [ ] Add `chrome.webRequest.onCompleted` listener
  - [ ] Ensure permissions are correct in manifest
- [ ] Implement request filtering
  - [ ] Filter by resource type: `xmlhttprequest`, `fetch`
  - [ ] Exclude images, CSS, fonts, media
  - [ ] Filter by URL patterns (optional: only capture API domains)
- [ ] Capture request data
  - [ ] Capture URL
  - [ ] Capture HTTP method (GET, POST, etc.)
  - [ ] Capture request headers (if available)
  - [ ] Capture request body (POST/PUT)
  - [ ] Capture timestamp
- [ ] Capture response data
  - [ ] Capture response status code
  - [ ] Capture response headers (if available)
  - [ ] Attempt to capture response body (challenging in MV3)
  - [ ] Calculate request duration
- [ ] Create network log data structure
  - [ ] Define `NetworkRequest` interface
  - [ ] Include all captured fields
  - [ ] Add unique request ID
- [ ] Store network logs
  - [ ] Save to `chrome.storage.local`
  - [ ] Or create separate IndexedDB store
  - [ ] Or send directly to Side Panel
- [ ] Implement correlation logic
  - [ ] Track last UI step timestamp
  - [ ] Compare with network request timestamp
  - [ ] Link if within threshold (5-50ms)
  - [ ] Add `relatedNetworkRequests` array to Step object
- [ ] Update Side Panel to display network data
  - [ ] Show network icon on steps with API calls
  - [ ] Expandable section to show request details
  - [ ] Display method, URL, status in readable format
- [ ] Test: Perform login → verify POST /login is captured
- [ ] Test: Click button → verify correlated API call appears
- [ ] Test: Verify request body is captured for POST requests

---

## Phase 5: The AI Brain & Generation

### Prompt 8: Assertion Mode
- [ ] Add Assertion Mode toggle in Side Panel
  - [ ] Create toggle button/switch
  - [ ] Track assertion mode state
  - [ ] Send mode change to content script
- [ ] Update cursor in Assertion Mode (content script)
  - [ ] Inject CSS to change cursor to crosshair
  - [ ] Apply cursor style to body
  - [ ] Remove when mode is disabled
- [ ] Modify event handling in Assertion Mode
  - [ ] Prevent normal click recording
  - [ ] Add hover listener
  - [ ] Highlight hovered element in blue (not red)
  - [ ] Remove highlight when hover ends
- [ ] Implement assertion overlay/dialog
  - [ ] Create overlay component (inject into page DOM)
  - [ ] Or send message to Side Panel for modal
  - [ ] Position near clicked element
  - [ ] Style for clarity
- [ ] Add assertion options
  - [ ] "Is Visible" checkbox/option
  - [ ] "Contains Text" with current text pre-filled
  - [ ] "Has Attribute" with attribute name/value inputs
  - [ ] "Has Value" for form inputs
  - [ ] "Is Enabled/Disabled" for buttons
- [ ] Create `ASSERTION` step type
  - [ ] Add to TypeScript types
  - [ ] Include assertion type and expected value
  - [ ] Include element selector
  - [ ] Add to recording list with special icon
- [ ] Update Side Panel to display assertions
  - [ ] Different visual style for assertion steps
  - [ ] Show assertion type and expected value
  - [ ] Use distinct icon (checkmark, eye, etc.)
- [ ] Test: Enable assertion mode → verify cursor changes
- [ ] Test: Hover element → verify blue highlight
- [ ] Test: Click element → verify assertion dialog appears
- [ ] Test: Add assertion → verify it appears in step list

### Prompt 9: AI Settings & Integration
- [ ] Create Settings View in Side Panel
  - [ ] Create separate Settings component/tab
  - [ ] Add navigation to switch between Recording and Settings
  - [ ] Design settings layout
- [ ] Implement API Key input
  - [ ] Create password/text input field
  - [ ] Add "Show/Hide" toggle for key
  - [ ] Add validation (basic format check)
  - [ ] Add save button
- [ ] Implement Model Selection dropdown
  - [ ] Add dropdown with options: GPT-4o, GPT-4-turbo, GPT-3.5-turbo
  - [ ] Set default model
  - [ ] Display model descriptions (optional)
- [ ] Implement settings persistence
  - [ ] Save to `chrome.storage.sync` (syncs across devices)
  - [ ] Load settings on Settings view mount
  - [ ] Add success/error notifications
- [ ] Create `OpenAIService` class
  - [ ] Set up class structure
  - [ ] Add method: `generateCode(recordingJson, type, apiKey, model)`
  - [ ] Implement HTTP request to OpenAI API
  - [ ] Use `fetch` API
  - [ ] Add proper headers (Authorization, Content-Type)
- [ ] Handle OpenAI API response
  - [ ] Parse JSON response
  - [ ] Extract generated code from response
  - [ ] Handle API errors (rate limit, invalid key, etc.)
  - [ ] Add retry logic (optional)
- [ ] Create prompt construction infrastructure
  - [ ] Method to build system prompt
  - [ ] Method to build user prompt with JSON data
  - [ ] Combine into messages array
  - [ ] Don't implement full prompt text yet (next step)
- [ ] Add code generation trigger in UI
  - [ ] "Generate Code" button in Side Panel
  - [ ] Dropdown to select framework (Playwright/Robot)
  - [ ] Disable if no API key configured
  - [ ] Show loading state during generation
- [ ] Test: Save API key → verify it persists across sessions
- [ ] Test: Call OpenAI service → verify proper error if key is invalid
- [ ] Test: Verify settings sync across browser instances (if logged in)

### Prompt 10: The AI Prompts & Code Generation Logic
- [ ] Create `PromptTemplates.ts` file
  - [ ] Set up module structure
  - [ ] Export template functions
- [ ] Define Playwright TypeScript template
  - [ ] Write system prompt
    - [ ] Enforce Page Object Model structure
    - [ ] Require strict TypeScript typing
    - [ ] Use `test.describe` and `test` blocks
    - [ ] Separate locators from actions
    - [ ] Add best practices (waits, assertions)
  - [ ] Write user prompt template
    - [ ] Format for JSON input
    - [ ] Request specific output structure
    - [ ] Include example if helpful
- [ ] Define Robot Framework template
  - [ ] Write system prompt
    - [ ] Use `*** Keywords ***` section
    - [ ] Use `*** Test Cases ***` section
    - [ ] Organize into Resource files
    - [ ] Follow Robot Framework conventions
  - [ ] Write user prompt template
    - [ ] Format for JSON input
    - [ ] Request proper RF syntax
- [ ] Implement prompt injection logic
  - [ ] Function to serialize recording JSON
  - [ ] Function to inject into user prompt
  - [ ] Handle special characters/escaping
  - [ ] Limit JSON size if needed (token limits)
- [ ] Update `OpenAIService`
  - [ ] Integrate `PromptTemplates`
  - [ ] Select correct template based on framework type
  - [ ] Construct full prompt
  - [ ] Send to API
- [ ] Create Code Preview UI
  - [ ] Create modal/drawer component
  - [ ] Display generated code with syntax highlighting
  - [ ] Use library like `prism.js` or `highlight.js`
  - [ ] Make code read-only but selectable
- [ ] Add Copy to Clipboard functionality
  - [ ] Add "Copy" button
  - [ ] Use Clipboard API
  - [ ] Show success notification
  - [ ] Handle clipboard permission
- [ ] Add Download functionality (optional)
  - [ ] Button to download as `.ts` or `.robot` file
  - [ ] Set proper filename based on test name
  - [ ] Use Blob API
- [ ] Handle generation errors
  - [ ] Display error message to user
  - [ ] Log error for debugging
  - [ ] Suggest fixes (check API key, check internet, etc.)
- [ ] Test: Generate Playwright code → verify POM structure
- [ ] Test: Generate Robot code → verify proper syntax
- [ ] Test: Copy code → verify clipboard works
- [ ] Test: Verify code is executable (paste into real project)

---

## Additional Features & Polish

### Undo/Redo Functionality
- [ ] Implement undo/redo stack
  - [ ] Track history of all actions
  - [ ] Implement undo method (pop from history)
  - [ ] Implement redo method (restore from undo stack)
- [ ] Add UI controls
  - [ ] Undo button (keyboard: Ctrl+Z)
  - [ ] Redo button (keyboard: Ctrl+Y)
  - [ ] Disable when stack is empty
- [ ] Update storage on undo/redo
- [ ] Test: Record steps → undo → verify step removed
- [ ] Test: Undo → redo → verify step restored

### Step Editing
- [ ] Allow editing step details
  - [ ] Edit selector
  - [ ] Edit input value
  - [ ] Edit assertion expected value
- [ ] Add edit button/icon to each step
- [ ] Create edit modal/inline form
- [ ] Validate edited values
- [ ] Update in both state and IndexedDB
- [ ] Test: Edit selector → verify change persists

### Step Deletion
- [ ] Add delete button to each step
- [ ] Add confirmation dialog
- [ ] Remove from state and IndexedDB
- [ ] Reindex remaining steps
- [ ] Test: Delete step → verify removal

### Export/Import Recordings
- [ ] Implement JSON export
  - [ ] Button to export recording as JSON file
  - [ ] Include all steps and metadata
  - [ ] Proper filename with timestamp
- [ ] Implement JSON import
  - [ ] File upload input
  - [ ] Validate JSON structure
  - [ ] Load into current session
  - [ ] Merge or replace option
- [ ] Test: Export → import in new session → verify identical

### Error Handling & Logging
- [ ] Add comprehensive error handling
  - [ ] Try-catch blocks around critical code
  - [ ] User-friendly error messages
  - [ ] Fallback behaviors
- [ ] Implement logging system
  - [ ] Console logging in development
  - [ ] Optional debug mode
  - [ ] Log important events and errors
- [ ] Add error boundary in React components

### Performance Optimization
- [ ] Optimize event listeners
  - [ ] Proper debouncing for input events
  - [ ] Event delegation where possible
  - [ ] Remove listeners on stop
- [ ] Optimize IndexedDB writes
  - [ ] Batch writes if possible
  - [ ] Use transactions properly
- [ ] Optimize message passing
  - [ ] Avoid sending large payloads unnecessarily
  - [ ] Use structured cloning efficiently

### UI/UX Improvements
- [ ] Add keyboard shortcuts
  - [ ] Start/stop recording
  - [ ] Toggle assertion mode
  - [ ] Undo/redo
- [ ] Add tooltips and help text
- [ ] Improve loading states
- [ ] Add animations/transitions
- [ ] Responsive design for different screen sizes
- [ ] Dark mode support (optional)

### Documentation
- [ ] Write README.md
  - [ ] Project description
  - [ ] Features list
  - [ ] Installation instructions
  - [ ] Usage guide
  - [ ] Architecture overview
- [ ] Add inline code comments
- [ ] Create API documentation
- [ ] Write troubleshooting guide

### Testing
- [ ] Unit tests
  - [ ] Test LocatorGenerator logic
  - [ ] Test message utilities
  - [ ] Test StorageService
  - [ ] Test PromptTemplates
- [ ] Integration tests
  - [ ] Test full recording flow
  - [ ] Test code generation
- [ ] Manual testing checklist
  - [ ] Test on different websites
  - [ ] Test with various element types
  - [ ] Test with single-page apps
  - [ ] Test with complex forms

---

## Deployment & Distribution

### Prepare for Chrome Web Store
- [ ] Create promotional materials
  - [ ] Extension icon (128x128, 48x48, 16x16)
  - [ ] Screenshots
  - [ ] Promotional images
  - [ ] Demo video (optional)
- [ ] Write store listing
  - [ ] Compelling description
  - [ ] Feature list
  - [ ] Privacy policy
- [ ] Test in production mode
  - [ ] Build optimized version
  - [ ] Test all features
  - [ ] Check bundle size
- [ ] Submit to Chrome Web Store
  - [ ] Pay developer fee
  - [ ] Fill out submission form
  - [ ] Wait for review

### Version Control & CI/CD
- [ ] Set up Git repository
- [ ] Create `.gitignore`
- [ ] Set up branch strategy
- [ ] Set up GitHub Actions (optional)
  - [ ] Automated builds
  - [ ] Automated tests
- [ ] Create release process

---

## Future Enhancements (Backlog)

- [ ] Support for Firefox/Safari extensions
- [ ] Multi-tab recording
- [ ] Recording analytics/metrics
- [ ] Custom prompt templates
- [ ] Support for other frameworks (Selenium, Cypress)
- [ ] AI-powered selector healing
- [ ] Visual regression testing
- [ ] Cloud storage for recordings
- [ ] Team collaboration features
- [ ] Recording sharing/export
- [ ] Advanced network HAR export
- [ ] Video recording alongside steps
- [ ] Mobile device simulation
- [ ] Accessibility testing integration

---

## Notes

- Tackle phases sequentially for best results
- Test thoroughly after each prompt/feature
- Keep TypeScript strict mode enabled
- Maintain clean separation of concerns
- Document complex logic
- Consider edge cases early
- Get user feedback continuously

**Current Status:** 🎯 Ready to start Phase 1