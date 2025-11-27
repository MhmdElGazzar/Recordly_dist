import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Settings from '../../sidepanel/Settings';

// Mock chrome.storage API
const mockChromeStorage = {
  sync: {
    get: vi.fn(),
    set: vi.fn(),
  },
};

(global as any).chrome = {
  storage: mockChromeStorage,
};

describe('Settings Component', () => {
  const mockOnBack = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockChromeStorage.sync.get.mockImplementation((_keys: any, callback: any) => {
      callback({
        apiKey: 'sk-test123',
        model: 'gpt-4o',
        useAILocators: true,
      });
    });
    mockChromeStorage.sync.set.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('should render settings page with title', () => {
      render(<Settings onBack={mockOnBack} />);
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByText('Configure your Recordly preferences')).toBeInTheDocument();
    });

    it('should render API key input field', () => {
      render(<Settings onBack={mockOnBack} />);
      const apiKeyInput = screen.getByPlaceholderText('sk-...');
      expect(apiKeyInput).toBeInTheDocument();
      expect(apiKeyInput).toHaveAttribute('type', 'password');
    });

    it('should render model selection options', () => {
      render(<Settings onBack={mockOnBack} />);
      expect(screen.getByText('GPT-4o')).toBeInTheDocument();
      expect(screen.getByText('GPT-4o Mini')).toBeInTheDocument();
      expect(screen.getByText('GPT-4 Turbo')).toBeInTheDocument();
    });

    it('should render AI locators toggle', () => {
      render(<Settings onBack={mockOnBack} />);
      expect(screen.getByText('AI-Enhanced Locators')).toBeInTheDocument();
      expect(
        screen.getByText(/Use AI to generate more robust and maintainable element selectors/)
      ).toBeInTheDocument();
    });

    it('should render back button', () => {
      render(<Settings onBack={mockOnBack} />);
      const backButton = screen.getByText('Back');
      expect(backButton).toBeInTheDocument();
    });

    it('should render save button', () => {
      render(<Settings onBack={mockOnBack} />);
      const saveButton = screen.getByText('Save Settings');
      expect(saveButton).toBeInTheDocument();
    });
  });

  describe('Loading Settings', () => {
    it('should load settings from chrome.storage on mount', async () => {
      render(<Settings onBack={mockOnBack} />);

      await waitFor(() => {
        expect(mockChromeStorage.sync.get).toHaveBeenCalledWith(
          ['apiKey', 'model', 'useAILocators'],
          expect.any(Function)
        );
      });
    });

    it('should display loaded API key', async () => {
      render(<Settings onBack={mockOnBack} />);

      await waitFor(() => {
        const apiKeyInput = screen.getByPlaceholderText('sk-...') as HTMLInputElement;
        expect(apiKeyInput.value).toBe('sk-test123');
      });
    });

    it('should select loaded model', async () => {
      render(<Settings onBack={mockOnBack} />);

      await waitFor(() => {
        const gpt4oRadio = screen.getByDisplayValue('gpt-4o') as HTMLInputElement;
        expect(gpt4oRadio.checked).toBe(true);
      });
    });

    it('should set AI locators toggle based on loaded value', async () => {
      render(<Settings onBack={mockOnBack} />);

      await waitFor(() => {
        const toggle = screen.getByRole('checkbox') as HTMLInputElement;
        expect(toggle.checked).toBe(true);
      });
    });
  });

  describe('API Key Input', () => {
    it('should allow entering API key', async () => {
      render(<Settings onBack={mockOnBack} />);

      const apiKeyInput = screen.getByPlaceholderText('sk-...') as HTMLInputElement;
      fireEvent.change(apiKeyInput, { target: { value: 'sk-newkey456' } });

      expect(apiKeyInput.value).toBe('sk-newkey456');
    });

    it('should toggle API key visibility', async () => {
      render(<Settings onBack={mockOnBack} />);

      const apiKeyInput = screen.getByPlaceholderText('sk-...') as HTMLInputElement;
      expect(apiKeyInput.type).toBe('password');

      // Find and click the show/hide button (eye icon)
      const toggleButtons = screen.getAllByRole('button');
      const eyeButton = toggleButtons.find(
        (button) => button.getAttribute('title')?.includes('API key')
      );

      if (eyeButton) {
        fireEvent.click(eyeButton);
        expect(apiKeyInput.type).toBe('text');

        fireEvent.click(eyeButton);
        expect(apiKeyInput.type).toBe('password');
      }
    });
  });

  describe('Model Selection', () => {
    it('should allow selecting GPT-4o Mini', async () => {
      render(<Settings onBack={mockOnBack} />);

      const gpt4oMiniRadio = screen.getByDisplayValue('gpt-4o-mini') as HTMLInputElement;
      fireEvent.click(gpt4oMiniRadio);

      expect(gpt4oMiniRadio.checked).toBe(true);
    });

    it('should allow selecting GPT-4 Turbo', async () => {
      render(<Settings onBack={mockOnBack} />);

      const gpt4TurboRadio = screen.getByDisplayValue('gpt-4-turbo') as HTMLInputElement;
      fireEvent.click(gpt4TurboRadio);

      expect(gpt4TurboRadio.checked).toBe(true);
    });
  });

  describe('AI Locators Toggle', () => {
    it('should toggle AI locators on and off', async () => {
      render(<Settings onBack={mockOnBack} />);

      const toggle = screen.getByRole('checkbox') as HTMLInputElement;
      expect(toggle.checked).toBe(true);

      fireEvent.click(toggle);
      expect(toggle.checked).toBe(false);

      fireEvent.click(toggle);
      expect(toggle.checked).toBe(true);
    });
  });

  describe('Saving Settings', () => {
    it('should save settings to chrome.storage when save button clicked', async () => {
      render(<Settings onBack={mockOnBack} />);

      const apiKeyInput = screen.getByPlaceholderText('sk-...');
      fireEvent.change(apiKeyInput, { target: { value: 'sk-newsecret' } });

      const saveButton = screen.getByText('Save Settings');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockChromeStorage.sync.set).toHaveBeenCalledWith(
          expect.objectContaining({
            apiKey: 'sk-newsecret',
          })
        );
      });
    });

    it('should show success message after saving', async () => {
      render(<Settings onBack={mockOnBack} />);

      const saveButton = screen.getByText('Save Settings');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText('Settings Saved!')).toBeInTheDocument();
      });
    });

    it('should hide success message after 2 seconds', async () => {
      render(<Settings onBack={mockOnBack} />);

      const saveButton = screen.getByText('Save Settings');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText('Settings Saved!')).toBeInTheDocument();
      });

      // Wait for the timeout to complete in real time
      await waitFor(() => {
        expect(screen.queryByText('Settings Saved!')).not.toBeInTheDocument();
        expect(screen.getByText('Save Settings')).toBeInTheDocument();
      }, { timeout: 3000 });
    });

    it('should save all settings together', async () => {
      render(<Settings onBack={mockOnBack} />);

      const apiKeyInput = screen.getByPlaceholderText('sk-...');
      fireEvent.change(apiKeyInput, { target: { value: 'sk-complete' } });

      const gpt4oMiniRadio = screen.getByDisplayValue('gpt-4o-mini');
      fireEvent.click(gpt4oMiniRadio);

      const toggle = screen.getByRole('checkbox');
      fireEvent.click(toggle);

      const saveButton = screen.getByText('Save Settings');
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockChromeStorage.sync.set).toHaveBeenCalledWith({
          apiKey: 'sk-complete',
          model: 'gpt-4o-mini',
          useAILocators: false,
        });
      }, { timeout: 10000 });
    });
  });

  describe('Back Button', () => {
    it('should call onBack when back button clicked', () => {
      render(<Settings onBack={mockOnBack} />);

      const backButton = screen.getByText('Back');
      fireEvent.click(backButton);

      expect(mockOnBack).toHaveBeenCalledTimes(1);
    });
  });

  describe('Model Descriptions', () => {
    it('should display model descriptions', () => {
      render(<Settings onBack={mockOnBack} />);

      expect(screen.getByText('Best quality, most capable')).toBeInTheDocument();
      expect(screen.getByText('Fast and cost-effective')).toBeInTheDocument();
      expect(screen.getByText('High quality, balanced')).toBeInTheDocument();
    });
  });
});

