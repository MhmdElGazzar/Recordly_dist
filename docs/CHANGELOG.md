# Changelog

All notable changes to Recordly will be documented in this file.

---

## [1.2.0] - 2025-11-26

### 🤖 Added - AI-Powered Locator Generation

**Major Feature:** Element selectors are now generated using OpenAI's GPT models for maximum maintainability and robustness.

#### New Files
- `src/shared/services/AILocatorService.ts` - AI locator generation service
- `AI_LOCATORS_GUIDE.md` - Comprehensive guide for AI locators

#### Changes
- **Content Script (`src/content/content.ts`)**
  - Added AI locator generation option
  - Loads API settings from Chrome storage
  - Falls back to traditional locators if AI fails
  - Caches AI-generated locators for performance

- **Settings Component (`src/sidepanel/Settings.tsx`)**
  - Added "AI-Powered Locator Generation" toggle
  - Saves `useAILocators` preference to Chrome storage
  - Visual indicator for AI feature benefits

#### Benefits
- **Context-aware**: AI analyzes element attributes, parent context, and siblings
- **Smart filtering**: Automatically ignores utility classes (Tailwind, Bootstrap)
- **Semantic preference**: Prioritizes meaningful attributes over positional selectors
- **Cached**: 100 most recent locators cached for performance
- **Graceful fallback**: Uses traditional locators if AI fails

#### Cost
- ~$0.0001 per locator (GPT-4o-mini)
- Typical 10-step recording: ~$0.001
- Caching reduces API calls by 30-50%

---

## [1.1.0] - 2025-11-25

### 🔧 Fixed - Message Channel Errors

**Issue:** "Message channel closed before a response was received" errors

#### Changes
- **Side Panel (`src/sidepanel/App.tsx`)**
  - Message listeners now explicitly return `false` to close channel
  - Async operations wrapped in IIFE to prevent blocking
  - Fixed TypeScript warnings for unused parameters

- **Content Script (`src/content/content.ts`)**
  - Only returns `true` for messages it handles
  - Returns `false` for unknown message types
  - Properly sends response before returning

#### Result
✅ No more message channel errors  
✅ Cleaner console output

---

## [1.0.1] - 2025-11-24

### 🐛 Fixed - Build and Runtime Errors

#### Issues Resolved
1. **Background script errors** - Service worker context issues
2. **Process is not defined** - Node.js environment variable in browser
3. **WebSocket connection failed** - Vite dev server (harmless warning)

#### Changes
- **Build Configuration**
  - Added `define` option to inline `process.env.NODE_ENV`
  - Updated background script output to `service-worker.js`
  - Changed output directory to `dist1`

- **Polyfills**
  - Created `public/process-polyfill.js` for CSP compliance
  - Added polyfill script to `src/sidepanel/index.html`

- **Manifest**
  - Removed `webRequestBlocking` (not allowed in Manifest V3)
  - Updated background service worker path

#### Result
✅ Clean build with no errors  
✅ Extension loads without console errors  
✅ All tests passing (104/104)

---

## [1.0.0] - 2025-11-23

### 🎉 Initial Release

#### Core Features
- **Recording System**
  - Click, input, and change event capture
  - Assertion mode for validations
  - Network request monitoring
  - IndexedDB persistence

- **Locator Generation**
  - Priority-based selector generation
  - Data attributes (testid, test)
  - ARIA attributes (label, role)
  - Semantic class names
  - Text content selectors
  - CSS path fallback

- **AI Code Generation**
  - Playwright (TypeScript, Page Object Model)
  - Robot Framework
  - OpenAI integration (GPT-4o, GPT-4 Turbo, GPT-3.5 Turbo)

- **UI Components**
  - Side panel for recording management
  - Settings panel for API configuration
  - Code preview with syntax highlighting
  - Export/Import functionality

- **Testing**
  - Vitest test suite
  - 104 tests covering all core functionality
  - Background script tests
  - Content script tests
  - Storage service tests
  - Locator generator tests

#### Architecture
- **Manifest V3** Chrome Extension
- **Vite** build system
- **React** for UI
- **TypeScript** for type safety
- **IndexedDB** for data persistence

---

## Version Numbering

- **Major (X.0.0)**: Breaking changes, major new features
- **Minor (1.X.0)**: New features, backwards compatible
- **Patch (1.0.X)**: Bug fixes, minor improvements

---

## Upcoming Features

### Planned for v1.3.0
- [ ] Batch locator generation (analyze multiple elements at once)
- [ ] Locator healing (auto-fix broken selectors)
- [ ] Visual selector editor
- [ ] Recording templates
- [ ] Multi-language support

### Planned for v1.4.0
- [ ] Playwright trace viewer integration
- [ ] Screenshot capture on steps
- [ ] Video recording
- [ ] Cloud sync for recordings

### Planned for v2.0.0
- [ ] Firefox support
- [ ] Safari support
- [ ] Standalone desktop app
- [ ] Team collaboration features

---

## Contributing

See `todo.md` and `STATUS.md` for current development status.

---

## License

MIT License - See LICENSE file for details



