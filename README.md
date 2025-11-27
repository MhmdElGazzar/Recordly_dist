# Recordly

AI-powered test recorder for generating Playwright and Robot Framework tests from browser interactions.

## 🚀 Features

- Record browser interactions (clicks, inputs, navigation)
- AI-powered test code generation
- Support for Playwright TypeScript and Robot Framework
- Side panel interface for easy recording management
- Smart element selector generation

## 📋 Prerequisites

- Node.js 16 or higher
- npm or yarn
- Chrome browser (for development)

## 🛠️ Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Recordly_dec
```

2. Install dependencies:
```bash
npm install
```

3. Build the extension:
```bash
npm run build
```

## 🔧 Development

### Build for Production
```bash
npm run build
```

### Development Mode
```bash
npm run dev
```

## 📦 Loading the Extension in Chrome

1. Build the extension using `npm run build`
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked"
5. Select the `dist` folder from the project directory
6. The Recordly icon should appear in your Chrome toolbar

## 🎯 Usage

1. Click the Recordly extension icon to open the side panel
2. Click "Start Recording" to begin capturing interactions
3. Perform actions on the web page (clicks, inputs, etc.)
4. Steps will appear in the side panel in real-time
5. Click "Stop Recording" when done
6. (Future: Generate test code using AI)

## 📁 Project Structure

```
Recordly_dec/
├── src/
│   ├── background/       # Background service worker
│   ├── content/          # Content script for page interaction
│   ├── sidepanel/        # React-based side panel UI
│   └── shared/           # Shared types and utilities
├── public/
│   └── icons/            # Extension icons
├── dist/                 # Build output (generated)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🔄 Current Status

✅ **Phase 1 Completed:**
- Project initialization with Vite + TypeScript
- Chrome Extension Manifest V3 configuration
- Basic project structure
- Background service worker
- Content script (basic recorder)
- React-based side panel UI
- Message passing infrastructure
- Build system setup

🚧 **Next Steps (Phase 2):**
- Implement DOM event recording (clicks, inputs)
- Add element highlighting
- Enhance selector generation
- Add step visualization in UI

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

ISC

## 🐛 Known Issues

- Icons are placeholder files (need actual PNG images)
- Recording functionality is basic (no actual event capture yet)
- No AI integration yet

## 📞 Support

For issues and questions, please open an issue on the repository.
