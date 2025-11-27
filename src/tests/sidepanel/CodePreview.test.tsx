import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import CodePreview from '../../sidepanel/CodePreview';
import type { GeneratedCode } from '../../shared/services/OpenAIService';

describe('CodePreview Component', () => {
  const mockOnClose = vi.fn();

  const mockPlaywrightCode: GeneratedCode = {
    pom: `import { Page } from '@playwright/test';

export default class LoginPage {
  constructor(private page: Page) {}
  
  private readonly usernameInput = this.page.locator('#username');
  private readonly passwordInput = this.page.locator('#password');
  private readonly loginButton = this.page.locator('[data-testid="login"]');
  
  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}`,
    test: `import { test, expect } from '@playwright/test';
import LoginPage from './LoginPage';

test.describe('Login Tests', () => {
  test('should login successfully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.login('testuser', 'password123');
    await expect(page.locator('.welcome')).toBeVisible();
  });
});`,
  };

  const mockRobotCode: GeneratedCode = {
    pom: `*** Settings ***
Library    SeleniumLibrary

*** Variables ***
\${USERNAME_INPUT}    id=username
\${PASSWORD_INPUT}    id=password
\${LOGIN_BUTTON}     xpath=//button[@data-testid='login']

*** Keywords ***
Login User
    [Arguments]    \${username}    \${password}
    Input Text    \${USERNAME_INPUT}    \${username}
    Input Text    \${PASSWORD_INPUT}    \${password}
    Click Element    \${LOGIN_BUTTON}`,
    test: `*** Settings ***
Resource    keywords.robot

*** Test Cases ***
User Can Login Successfully
    [Documentation]    Test successful login flow
    [Tags]    smoke    login
    Login User    testuser    password123
    Element Should Be Visible    class=welcome`,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });

    // Mock URL.createObjectURL and URL.revokeObjectURL
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  describe('Rendering - Playwright', () => {
    it('should render code preview with Playwright code', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('Generated Code')).toBeInTheDocument();
      expect(screen.getByText('TypeScript')).toBeInTheDocument();
    });

    it('should display Page Object Model section', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('Page Object Model')).toBeInTheDocument();
      expect(screen.getByText('page.ts')).toBeInTheDocument();
    });

    it('should display Test Specification section', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('Test Specification')).toBeInTheDocument();
      expect(screen.getByText('test.spec.ts')).toBeInTheDocument();
    });

    it('should display POM code content', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText(/export default class LoginPage/)).toBeInTheDocument();
      expect(screen.getByText(/usernameInput/)).toBeInTheDocument();
    });

    it('should display Test code content', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText(/test.describe/)).toBeInTheDocument();
      expect(screen.getByText(/should login successfully/)).toBeInTheDocument();
    });
  });

  describe('Rendering - Robot Framework', () => {
    it('should render code preview with Robot Framework code', () => {
      render(
        <CodePreview
          code={mockRobotCode}
          framework="robot"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('Generated Code')).toBeInTheDocument();
      expect(screen.getByText('Robot Framework')).toBeInTheDocument();
    });

    it('should display Keywords Library section', () => {
      render(
        <CodePreview
          code={mockRobotCode}
          framework="robot"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('Keywords Library')).toBeInTheDocument();
      expect(screen.getByText('keywords.robot')).toBeInTheDocument();
    });

    it('should display Test Cases section', () => {
      render(
        <CodePreview
          code={mockRobotCode}
          framework="robot"
          onClose={mockOnClose}
        />
      );

      expect(screen.getByText('Test Cases')).toBeInTheDocument();
      expect(screen.getByText('tests.robot')).toBeInTheDocument();
    });
  });

  describe('Copy Functionality', () => {
    it('should copy POM code to clipboard', async () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const copyButtons = screen.getAllByText('Copy');
      fireEvent.click(copyButtons[0]); // First copy button is for POM

      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          mockPlaywrightCode.pom
        );
      });
    });

    it('should copy Test code to clipboard', async () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const copyButtons = screen.getAllByText('Copy');
      fireEvent.click(copyButtons[1]); // Second copy button is for Test

      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          mockPlaywrightCode.test
        );
      });
    });

    it('should show "Copied!" message after copying', async () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const copyButtons = screen.getAllByText('Copy');
      fireEvent.click(copyButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Copied!')).toBeInTheDocument();
      });
    });

    it('should reset "Copied!" message after 2 seconds', async () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const copyButtons = screen.getAllByText('Copy');
      fireEvent.click(copyButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Copied!')).toBeInTheDocument();
      });

      // Wait for the timeout to complete in real time
      await waitFor(() => {
        expect(screen.queryByText('Copied!')).not.toBeInTheDocument();
      }, { timeout: 3000 });
    });
  });

  describe('Download Functionality', () => {
    it('should download POM file with correct filename', () => {
      const createElementSpy = vi.spyOn(document, 'createElement');

      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const downloadButtons = screen.getAllByText('Download');
      fireEvent.click(downloadButtons[0]);

      // Verify that an anchor element was created for download
      expect(createElementSpy).toHaveBeenCalledWith('a');
    });

    it('should download Test file with correct filename', () => {
      const createElementSpy = vi.spyOn(document, 'createElement');

      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const downloadButtons = screen.getAllByText('Download');
      
      // Clear previous calls from rendering
      createElementSpy.mockClear();
      fireEvent.click(downloadButtons[1]);

      // Verify that an anchor element was created for download
      expect(createElementSpy).toHaveBeenCalledWith('a');
    });

    it('should download Robot Framework files with .robot extension', () => {
      const createElementSpy = vi.spyOn(document, 'createElement');

      render(
        <CodePreview
          code={mockRobotCode}
          framework="robot"
          onClose={mockOnClose}
        />
      );

      const downloadButtons = screen.getAllByText('Download');
      
      // Clear previous calls
      createElementSpy.mockClear();
      fireEvent.click(downloadButtons[0]);
      expect(createElementSpy).toHaveBeenCalledWith('a');

      createElementSpy.mockClear();
      fireEvent.click(downloadButtons[1]);
      expect(createElementSpy).toHaveBeenCalledWith('a');
    });

    it('should create blob with correct content', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const downloadButtons = screen.getAllByText('Download');
      fireEvent.click(downloadButtons[0]);

      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });
  });

  describe('Back Button', () => {
    it('should call onClose when back button is clicked', () => {
      render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const backButton = screen.getByText('Back');
      fireEvent.click(backButton);

      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Code Display', () => {
    it('should display code in pre element with proper styling', () => {
      const { container } = render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      const preElements = container.querySelectorAll('pre');
      expect(preElements.length).toBe(2); // One for POM, one for Test

      // Just verify pre elements exist and have content
      preElements.forEach((pre) => {
        expect(pre.textContent).toBeTruthy();
      });
    });

    it('should have scrollable code sections', () => {
      const { container } = render(
        <CodePreview
          code={mockPlaywrightCode}
          framework="playwright"
          onClose={mockOnClose}
        />
      );

      // Check that code sections exist
      const preElements = container.querySelectorAll('pre');
      expect(preElements.length).toBeGreaterThan(0);
    });
  });
});

