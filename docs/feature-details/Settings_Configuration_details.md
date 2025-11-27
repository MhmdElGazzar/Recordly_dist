# Settings & Configuration

**Consolidated documentation for application settings and OpenAI integration in Recordly.**

---

## 🎯 Overview

Settings & Configuration provides a dedicated interface for managing OpenAI API credentials, model selection, and AI locator preferences. All settings are persisted and synced across devices.

---

## ✅ Implementation Status

**Status:** FULLY IMPLEMENTED (100%)

### Core Features
- ✅ Settings View component
- ✅ Navigation between Recording and Settings
- ✅ API Key input with show/hide toggle
- ✅ Password/text input field with validation
- ✅ Model Selection dropdown
- ✅ Model descriptions displayed
- ✅ Settings persistence via chrome.storage.sync
- ✅ Load settings on mount
- ✅ Success notifications
- ✅ AI locator toggle (BONUS)

---

## ⚙️ Settings Interface

### API Key Management
- **Input field** with password masking
- **Show/Hide toggle** (eye icon)
- **Validation** on save
- **Secure storage** in chrome.storage.sync

### Model Selection
Three AI models available:
1. **GPT-4o** - Most capable, best quality
2. **GPT-4o-mini** - Fast and cost-effective
3. **GPT-4-turbo** - Balanced performance

### AI Locator Toggle
- **Enable/Disable** AI-powered locator generation
- **Default:** ON (if API key is set)
- **Fallback:** Traditional locators if disabled

---

## 💾 Storage & Sync

### Chrome Storage Sync
```typescript
chrome.storage.sync.set({
  apiKey: string,
  model: string,
  useAILocators: boolean
});
```

### Benefits
- **Cross-device sync** - Settings available on all Chrome instances
- **Persistent** - Survives browser restarts
- **Secure** - Encrypted by Chrome
- **Fast access** - Local storage with cloud backup

### Storage Keys
- `apiKey` - OpenAI API key
- `model` - Selected model (default: 'gpt-4o-mini')
- `useAILocators` - AI locator toggle (default: true)

---

## 🔧 How It Works

### Load Settings on Mount
```
Settings component mounts
  ↓
chrome.storage.sync.get() called
  ↓
Settings loaded
  ↓
Form fields populated
  ↓
UI rendered with current settings
```

### Save Settings
```
User modifies settings
  ↓
User clicks "Save Settings"
  ↓
Validation performed
  ↓
chrome.storage.sync.set() called
  ↓
Success notification shown
  ↓
Settings available immediately
```

### Clear Settings
```
User clicks "Clear Settings"
  ↓
Confirmation (optional)
  ↓
chrome.storage.sync.remove() called
  ↓
Form fields cleared
  ↓
AI features disabled
```

---

## 🎨 UI Components

### Settings View
- **Header** with back button
- **Form sections** for each setting group
- **Input fields** with labels
- **Dropdown** for model selection
- **Toggle switch** for AI locators
- **Action buttons** (Save, Clear)

### Model Descriptions
Each model shows:
- **Name** - Model identifier
- **Description** - Capabilities and use case
- **Icon** - Visual indicator

Example:
```
🚀 GPT-4o
Most capable model with best quality output.
Recommended for complex test scenarios.
```

### Success Notifications
- **Toast message** on successful save
- **Auto-dismiss** after 3 seconds
- **Green checkmark** icon

---

## 🔐 Security

### API Key Protection
- **Masked input** by default (password field)
- **Show/hide toggle** for verification
- **Stored securely** in Chrome storage
- **Never logged** or exposed

### Validation
- **Required field** validation
- **Format checking** (starts with 'sk-')
- **Error messages** for invalid input

---

## 🔧 Technical Implementation

### Key Files

**Settings Component:**
- `src/sidepanel/Settings.tsx` (227 lines)
  - Form UI
  - Input handlers
  - Save/load logic
  - Validation

**Integration:**
- `src/sidepanel/App.tsx` (lines 459-492)
  - Navigation to settings
  - Settings button
  - View switching

**Tests:**
- `src/tests/sidepanel/Settings.test.tsx`
  - Component tests
  - Storage mocking
  - User interactions

---

## 🚀 Performance Optimizations

### Lazy Loading
- Settings only loaded when view is opened
- Reduces initial load time
- On-demand data fetching

### Debounced Saves
- Prevents excessive storage writes
- Improves performance
- Reduces API calls

### Cached Values
- Settings cached in component state
- Reduces storage reads
- Faster UI updates

---

## 🎯 Integration with Other Features

### AI Locator Generation
- API key enables AI locators
- Model selection affects quality
- Toggle allows instant disable

### Code Generation
- Same API key used for code generation
- Model selection applies to both features
- Consistent configuration

### Recording
- Settings loaded on recording start
- AI features enabled automatically
- No manual configuration needed

---

## 📁 Key Files

| File | Purpose | Lines |
|------|---------|-------|
| `src/sidepanel/Settings.tsx` | Settings UI & logic | 227 |
| `src/sidepanel/App.tsx` | Navigation integration | 459-492 |
| `src/tests/sidepanel/Settings.test.tsx` | Component tests | - |

---

## 🎉 Summary

Settings & Configuration provides:
- ✅ **Secure API key management** with show/hide
- ✅ **Model selection** (3 options)
- ✅ **AI locator toggle** for flexibility
- ✅ **Cross-device sync** via Chrome storage
- ✅ **Persistent settings** across sessions
- ✅ **User-friendly interface** with validation
- ✅ **Success notifications** for feedback

**Result:** Easy configuration with enterprise-grade security! 🚀

