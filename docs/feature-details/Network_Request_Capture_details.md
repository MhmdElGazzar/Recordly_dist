# Network Request Capture

**Consolidated documentation for API interception and network monitoring in Recordly.**

---

## 🎯 Overview

Network Request Capture automatically intercepts and records all API calls made during test recording. It correlates network requests with UI interactions to provide complete test context.

---

## ✅ Implementation Status

**Status:** FULLY IMPLEMENTED (100%)

### Core Features
- ✅ Web request listeners in background.ts
- ✅ `chrome.webRequest.onBeforeRequest` listener
- ✅ `chrome.webRequest.onCompleted` listener
- ✅ `chrome.webRequest.onErrorOccurred` listener
- ✅ Request filtering by resource type (xmlhttprequest, fetch)
- ✅ Exclude images, CSS, fonts, media
- ✅ Capture request data (URL, method, headers, body)
- ✅ Capture response data (status code, duration)
- ✅ NetworkRequest interface defined
- ✅ Correlation logic (5-second window)
- ✅ Link to step's relatedNetworkRequests array
- ✅ Side panel display with expandable sections
- ✅ Network icon on steps with API calls

---

## 📦 What Gets Captured

### Request Data
- **URL** - Full request URL
- **HTTP Method** - GET, POST, PUT, DELETE, PATCH, etc.
- **Request Body** - For POST/PUT requests
- **Timestamp** - When request was initiated
- **Request ID** - Unique identifier

### Response Data
- **Status Code** - 200, 404, 500, etc.
- **Response Time** - Duration in milliseconds
- **Error Information** - If request failed

### Filtered Out
- ❌ Images (png, jpg, gif, svg, webp)
- ❌ CSS files
- ❌ Fonts (woff, woff2, ttf)
- ❌ Media files (mp4, webm, mp3)
- ❌ Static resources

---

## 🔧 How It Works

### Step 1: Request Initiated
```
User performs action (click button, submit form)
  ↓
Browser makes API call
  ↓
chrome.webRequest.onBeforeRequest fires
  ↓
Request details captured
  ↓
Stored in pending requests map
```

### Step 2: Request Completed
```
Server responds
  ↓
chrome.webRequest.onCompleted fires
  ↓
Response details captured
  ↓
Duration calculated
  ↓
Request marked as complete
```

### Step 3: Correlation with UI Steps
```
Check last UI step timestamp
  ↓
If within 5-second window
  ↓
Link request to step
  ↓
Add to step.relatedNetworkRequests array
  ↓
Update step in storage
```

### Step 4: Display in UI
```
Step card renders
  ↓
Check for relatedNetworkRequests
  ↓
Show network icon (📡) if present
  ↓
Expandable section with details
  ↓
Method, URL, status, duration displayed
```

---

## 📊 Network Request Structure

```typescript
interface NetworkRequest {
  id: string;
  url: string;
  method: string;
  statusCode?: number;
  timestamp: number;
  duration?: number;
  requestBody?: string;
}
```

**Fields:**
- `id` - Unique request ID: "net-{timestamp}-{random}"
- `url` - Full request URL
- `method` - HTTP method (GET, POST, etc.)
- `statusCode` - Response status code (optional)
- `timestamp` - Request initiation time
- `duration` - Response time in ms (optional)
- `requestBody` - POST/PUT body (optional)

---

## 🎯 Correlation Logic

### 5-Second Window
- Network requests are correlated with the **last UI step**
- If request occurs within **5 seconds** of last step, they're linked
- Handles async operations and delayed API calls

### Why 5 Seconds?
- Covers most typical API response times
- Accounts for slow networks
- Prevents false correlations with unrelated steps

### Multiple Requests
- One step can have multiple related requests
- All requests within window are captured
- Displayed as expandable list in UI

---

## 🎨 UI Display

### Network Icon
- **📡 Icon** appears on steps with API calls
- **Badge** shows number of requests
- **Color-coded** by status:
  - 🟢 Green: 2xx (success)
  - 🟡 Yellow: 3xx (redirect)
  - 🔴 Red: 4xx/5xx (error)

### Expandable Section
```
Step #5: Click "Submit" button
  📡 2 Network Requests
  
  [Expand ▼]
  
  ├─ POST /api/users
  │  Status: 201 Created
  │  Duration: 245ms
  │
  └─ GET /api/profile
     Status: 200 OK
     Duration: 123ms
```

### Request Details
- **Method badge** (GET, POST, etc.)
- **URL** (truncated if too long)
- **Status code** with color
- **Duration** in milliseconds
- **Request body** (for POST/PUT, expandable)

---

## 🔧 Technical Implementation

### Key Files

**Background Service Worker:**
- `src/background/background.ts` (lines 23-139)
  - Network capture listeners
  - Request/response correlation
  - Pending requests management
  - Message relay to side panel

**Types:**
- `src/shared/types.ts` (lines 1-12)
  - NetworkRequest interface
  - Step interface with relatedNetworkRequests

**Side Panel:**
- `src/sidepanel/App.tsx` (lines 151-186)
  - Network correlation logic
  - Linking requests to steps
  - UI state management

**Step Card:**
- `src/sidepanel/components/StepCard.tsx`
  - Network request display
  - Expandable sections
  - Status color coding

---

## 🚀 Performance Optimizations

### Efficient Filtering
- Filters at listener level (not post-processing)
- Reduces memory usage
- Faster processing

### Pending Requests Map
- Uses Map for O(1) lookup
- Automatically cleaned up on completion
- Prevents memory leaks

### Selective Capture
- Only captures relevant resource types
- Excludes static resources
- Reduces data volume

### Async Correlation
- Correlation happens asynchronously
- Doesn't block UI interactions
- Background processing

---

## 🎯 Integration with Other Features

### Browser Interaction Recording
- Network requests linked to recorded steps
- Provides complete test context
- Helps understand test flow

### Code Generation
- Network requests included in generated comments
- Helps document API dependencies
- Useful for debugging

### Step Storage
- Network requests stored with steps
- Persisted to IndexedDB
- Available after session restoration

---

## 📁 Key Files

| File | Purpose | Lines |
|------|---------|-------|
| `src/background/background.ts` | Network capture logic | 23-139 |
| `src/shared/types.ts` | NetworkRequest interface | 1-12 |
| `src/sidepanel/App.tsx` | Correlation logic | 151-186 |
| `src/sidepanel/components/StepCard.tsx` | UI display | 231 |

---

## 🎉 Summary

Network Request Capture provides:
- ✅ **Automatic interception** of all API calls
- ✅ **Request & response data** capture
- ✅ **Smart correlation** with UI steps (5-second window)
- ✅ **Visual indicators** in step cards
- ✅ **Expandable details** for each request
- ✅ **Performance optimized** filtering
- ✅ **Complete test context** for debugging

**Result:** Full visibility into network activity during test recording! 🚀

