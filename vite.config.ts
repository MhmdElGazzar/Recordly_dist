import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import webExtension from 'vite-plugin-web-extension';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    react(),
    webExtension({
      skipManifestValidation: false,
      manifest: () => ({
        manifest_version: 3,
        name: 'Recordly',
        version: '1.0.0',
        description: 'AI-powered test recorder for Playwright and Robot Framework',
        permissions: [
          'activeTab',
          'scripting',
          'storage',
          'sidePanel',
          'tabs',
          'webNavigation',
          'webRequest'
        ],
        host_permissions: ['<all_urls>'],
        action: {
          default_title: 'Open Recordly Side Panel',
          default_icon: {
            16: 'icons/icon16.png',
            32: 'icons/icon32.png',
            48: 'icons/icon48.png',
            128: 'icons/icon128.png'
          }
        },
        side_panel: {
          default_path: 'src/sidepanel/index.html'
        },
        background: {
          service_worker: 'background/service-worker.js',
          type: 'module'
        },
        content_scripts: [
          {
            matches: ['<all_urls>'],
            js: ['content/content.js'],
            run_at: 'document_idle'
          }
        ],
        icons: {
          16: 'icons/icon16.png',
          32: 'icons/icon32.png',
          48: 'icons/icon48.png',
          128: 'icons/icon128.png'
        },
        web_accessible_resources: [
          {
            resources: ['icons/*'],
            matches: ['<all_urls>']
          }
        ]
      }),
      disableAutoLaunch: false
    })
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  },
  build: {
    outDir: 'dist1',
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'src/sidepanel/index.html')
      }
    }
  },
  publicDir: 'public'
});
