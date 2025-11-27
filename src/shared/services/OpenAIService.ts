import type { Step } from '../types';

export type FrameworkType = 'playwright' | 'robot';
export type ModelType = 'gpt-4o' | 'gpt-4o-mini' | 'gpt-4-turbo';

export interface GeneratedCode {
  pom: string;
  test: string;
}

export interface PageMetadata {
  url?: string;
  title?: string;
}

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIRequest {
  model: string;
  messages: OpenAIMessage[];
  temperature: number;
  max_tokens: number;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class OpenAIService {
  private static readonly API_URL = 'https://api.openai.com/v1/chat/completions';

  /**
   * Generate test code from recorded steps (split into POM and Test)
   */
  static async generateCode(
    steps: Step[],
    framework: FrameworkType,
    apiKey: string,
    model: ModelType = 'gpt-4o',
    pageMetadata?: PageMetadata
  ): Promise<GeneratedCode> {
    if (!apiKey || !apiKey.startsWith('sk-')) {
      throw new Error('Invalid API key. Please configure your OpenAI API key in settings.');
    }

    if (steps.length === 0) {
      throw new Error('No steps to generate code from. Please record some interactions first.');
    }

    if (framework === 'robot') {
      // For Robot Framework, generate keywords and test cases separately
      const [keywords, testCases] = await Promise.all([
        this.generateRobotKeywords(steps, apiKey, model, pageMetadata),
        this.generateRobotTestCases(steps, apiKey, model, pageMetadata)
      ]);
      return { pom: keywords, test: testCases };
    } else {
      // For Playwright, generate POM and test class separately
      const [pom, test] = await Promise.all([
        this.generatePlaywrightPOM(steps, apiKey, model, pageMetadata),
        this.generatePlaywrightTest(steps, apiKey, model, pageMetadata)
      ]);
      return { pom, test };
    }
  }

  /**
   * Generate Playwright Page Object Model
   */
  private static async generatePlaywrightPOM(
    steps: Step[],
    apiKey: string,
    model: ModelType,
    pageMetadata?: PageMetadata
  ): Promise<string> {
    const messages = this.buildPOMMessages(steps, pageMetadata);
    return this.callOpenAI(messages, apiKey, model);
  }

  /**
   * Generate Playwright Test Class
   */
  private static async generatePlaywrightTest(
    steps: Step[],
    apiKey: string,
    model: ModelType,
    pageMetadata?: PageMetadata
  ): Promise<string> {
    const messages = this.buildTestMessages(steps, pageMetadata);
    return this.callOpenAI(messages, apiKey, model);
  }

  /**
   * Generate Robot Framework Keywords
   */
  private static async generateRobotKeywords(
    steps: Step[],
    apiKey: string,
    model: ModelType,
    pageMetadata?: PageMetadata
  ): Promise<string> {
    const messages = this.buildRobotKeywordsMessages(steps, pageMetadata);
    return this.callOpenAI(messages, apiKey, model);
  }

  /**
   * Generate Robot Framework Test Cases
   */
  private static async generateRobotTestCases(
    steps: Step[],
    apiKey: string,
    model: ModelType,
    pageMetadata?: PageMetadata
  ): Promise<string> {
    const messages = this.buildRobotTestMessages(steps, pageMetadata);
    return this.callOpenAI(messages, apiKey, model);
  }

  /**
   * Call OpenAI API
   */
  private static async callOpenAI(
    messages: OpenAIMessage[],
    apiKey: string,
    model: ModelType
  ): Promise<string> {
    const request: OpenAIRequest = {
      model,
      messages,
      temperature: 0.3,
      max_tokens: 4000
    };

    try {
      const response = await fetch(this.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
        throw new Error(error.error?.message || `API request failed: ${response.status}`);
      }

      const data: OpenAIResponse = await response.json();
      
      if (!data.choices || data.choices.length === 0) {
        throw new Error('No response from OpenAI');
      }

      return data.choices[0].message.content;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to generate code. Please check your internet connection and API key.');
    }
  }

  /**
   * Build messages for Playwright POM generation
   */
  private static buildPOMMessages(steps: Step[], pageMetadata?: PageMetadata): OpenAIMessage[] {
    const systemPrompt = this.getPlaywrightPOMSystemPrompt();
    const userPrompt = this.buildUserPrompt(steps, 'playwright', pageMetadata);

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];
  }

  /**
   * Build messages for Playwright Test generation
   */
  private static buildTestMessages(steps: Step[], pageMetadata?: PageMetadata): OpenAIMessage[] {
    const systemPrompt = this.getPlaywrightTestSystemPrompt();
    const userPrompt = this.buildUserPrompt(steps, 'playwright', pageMetadata);

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];
  }

  /**
   * Build messages for Robot Framework Keywords
   */
  private static buildRobotKeywordsMessages(steps: Step[], pageMetadata?: PageMetadata): OpenAIMessage[] {
    const systemPrompt = this.getRobotKeywordsSystemPrompt();
    const userPrompt = this.buildUserPrompt(steps, 'robot', pageMetadata);

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];
  }

  /**
   * Build messages for Robot Framework Test Cases
   */
  private static buildRobotTestMessages(steps: Step[], pageMetadata?: PageMetadata): OpenAIMessage[] {
    const systemPrompt = this.getRobotTestSystemPrompt();
    const userPrompt = this.buildUserPrompt(steps, 'robot', pageMetadata);

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];
  }

  /**
   * Build user prompt with recording data
   */
  private static buildUserPrompt(steps: Step[], framework: FrameworkType, pageMetadata?: PageMetadata): string {
    const recordingData = {
      pageInfo: {
        url: pageMetadata?.url || 'Unknown URL',
        title: pageMetadata?.title || 'Unknown Page',
      },
      steps: steps.map(step => ({
        type: step.type,
        selector: step.selector,
        value: step.value,
        target: step.target,
        confidence: step.confidence,
        assertionType: 'assertionType' in step ? (step as any).assertionType : undefined,
        expectedValue: 'expectedValue' in step ? (step as any).expectedValue : undefined,
        relatedNetworkRequests: step.relatedNetworkRequests?.map(req => ({
          method: req.method,
          url: req.url,
          status: req.responseStatus
        }))
      })),
      metadata: {
        totalSteps: steps.length,
        hasAssertions: steps.some(s => s.type === 'assertion'),
        hasNetworkRequests: steps.some(s => s.relatedNetworkRequests && s.relatedNetworkRequests.length > 0)
      }
    };

    return `Generate a ${framework === 'playwright' ? 'Playwright TypeScript' : 'Robot Framework'} test from this recording:

\`\`\`json
${JSON.stringify(recordingData, null, 2)}
\`\`\`

Please generate clean, production-ready test code following best practices.`;
  }

  /**
   * Playwright POM system prompt
   */
  private static getPlaywrightPOMSystemPrompt(): string {
    return `You are an expert Playwright test automation engineer. Generate ONLY a Page Object Model (POM) class in TypeScript following these requirements:

**CRITICAL: INTELLIGENT CLASS NAMING**
1. **Analyze the page URL, title, and recorded actions to determine the page purpose**
2. **Generate a meaningful class name** (e.g., LoginPage, CheckoutPage, ProductSearchPage, RegistrationPage)
3. **Use PascalCase** ending with "Page" (e.g., HomePage, DashboardPage, AccountSettingsPage)
4. **If page purpose is unclear**, use a generic but descriptive name based on the URL path
5. **Examples:**
   - URL: /login, /signin → LoginPage
   - URL: /checkout, /cart/checkout → CheckoutPage
   - URL: /products, /search → ProductSearchPage
   - URL: /register, /signup → RegistrationPage
   - URL: /dashboard, /home → DashboardPage
   - Title: "User Profile - App" → UserProfilePage

**STRUCTURE:**
1. Create a single Page class with an intelligent name based on the page context
2. Use proper TypeScript typing throughout
3. Export the class as default

**BEST PRACTICES:**
1. Store all locators as private properties
2. Create public methods for user actions
3. Use await for all async operations
4. Use proper locator strategies (prefer data-testid, then text, then CSS)
5. Add JSDoc comments for each method
6. Group related actions logically
7. Handle network requests with page.waitForResponse() when API calls are present
8. Return 'this' from action methods for method chaining

**LOCATORS:**
- Store as: private readonly buttonLocator = this.page.locator('[data-testid="submit"]');
- Use descriptive names: loginButton, usernameInput, etc.

**METHODS:**
- Format: async methodName(): Promise<void> or Promise<PageClass>
- Example: async clickLogin(): Promise<void> { await this.loginButton.click(); }
- Add JSDoc: /** Clicks the login button */

**CODE STYLE:**
- Use single quotes for strings
- Use descriptive variable names
- Keep methods focused and small

**OUTPUT FORMAT:**
Provide ONLY the Page Object class with:
1. Import statements (import { Page } from '@playwright/test';)
2. Class definition with constructor
3. Private locator properties
4. Public action methods
5. No test code

Do not include test cases or test.describe blocks. Only output the Page Object class code.`;
  }

  /**
   * Playwright Test system prompt
   */
  private static getPlaywrightTestSystemPrompt(): string {
    return `You are an expert Playwright test automation engineer. Generate ONLY test cases in TypeScript following these requirements:

**CRITICAL: REUSE THE GENERATED POM CLASS**
1. **ALWAYS import the previously generated Page Object class**
2. **Use the EXACT class name from the POM** (e.g., LoginPage, CheckoutPage, etc.)
3. **Use ONLY the methods defined in the POM class - DO NOT duplicate actions**
4. **Create a single page object instance and reuse it throughout the test**
5. Import from './page-object' or use the appropriate class name (e.g., './LoginPage')

**STRUCTURE:**
1. Import { test, expect } from '@playwright/test'
2. Import the Page Object class from './page-object'
3. Use test.describe() for the test suite
4. Create page object instance in test.beforeEach()
5. Use test() for individual test cases
6. Call ONLY the methods from the POM class

**BEST PRACTICES:**
1. Create page object instance in test.beforeEach() for reusability
2. Use descriptive test names that describe the user flow
3. Call POM methods for ALL actions (clicks, inputs, navigation)
4. Use expect() from @playwright/test for assertions
5. Handle async operations properly with await
6. Add comments for complex business logic only
7. Keep tests readable and maintainable

**CRITICAL - METHOD REUSE:**
- If POM has clickLoginButton(), use it - DO NOT write: await page.click()
- If POM has fillUsername(), use it - DO NOT write: await page.fill()
- ALWAYS prefer POM methods over direct page interactions
- Add assertions separately in test, but use POM for all actions

**ASSERTIONS:**
- For 'visible': await expect(page.locator('...')).toBeVisible()
- For 'text' (contains): await expect(page.locator('...')).toContainText('text')
- For 'attribute': await expect(page.locator('...')).toHaveAttribute('name', 'value')
- For 'value': await expect(page.locator('...')).toHaveValue('value')
- For 'enabled': await expect(page.locator('...')).toBeEnabled()
- For 'disabled': await expect(page.locator('...')).toBeDisabled()

**TEST STRUCTURE:**
import { test, expect } from '@playwright/test';
import LoginPage from './LoginPage'; // Use the actual POM class name generated

test.describe('Login Tests', () => { // Use descriptive suite name
  let loginPage: LoginPage; // Use the actual class name

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page); // Use the actual class name
  });

  test('should do something', async ({ page }) => {
    await loginPage.methodFromPOM(); // REUSE POM methods
    await loginPage.anotherMethod();  // REUSE POM methods
    // Assertions using expect
    await expect(page.locator('...')).toBeVisible();
  });
});

**NOTE:** Replace "LoginPage" and "loginPage" with the actual class name from the generated POM (e.g., CheckoutPage, DashboardPage, etc.).

**CODE STYLE:**
- Use single quotes
- Descriptive test names
- Clear, readable code
- ALWAYS reuse POM methods - never duplicate actions

**OUTPUT FORMAT:**
Provide ONLY the test file with:
1. Import statements (import { test, expect } from '@playwright/test'; and import PageClass from './page-object')
2. test.describe() block
3. test.beforeEach() to create page object instance
4. test() blocks with test cases that CALL POM METHODS
5. Assertions using expect()

**REMEMBER:** The Page Object class was already generated. Your job is to REUSE its methods, not recreate them. Import it and call its methods. Do not include the Page Object class definition.`;
  }

  /**
   * Robot Framework Keywords system prompt
   */
  private static getRobotKeywordsSystemPrompt(): string {
    return `You are an expert Robot Framework test automation engineer. Generate ONLY reusable keywords (resource file) following these requirements:

**CRITICAL: INTELLIGENT FILE NAMING**
1. **Analyze the page URL, title, and recorded actions** to determine the page purpose
2. **Add a comment at the top** suggesting the resource filename (e.g., # Resource file: login_keywords.robot, checkout_keywords.robot)
3. **Use snake_case** ending with "_keywords.robot"
4. **Examples:**
   - URL: /login → # Resource file: login_keywords.robot
   - URL: /checkout → # Resource file: checkout_keywords.robot
   - URL: /products → # Resource file: product_search_keywords.robot

**CRITICAL: USE BROWSER LIBRARY (NOT SELENIUMLIBRARY)**
- Import: Library    Browser
- Use Browser Library keywords exclusively
- Modern, faster, and more reliable than SeleniumLibrary

**STRUCTURE:**
1. Comment with suggested filename at the top
2. *** Settings *** section with Browser Library import
3. *** Variables *** section with locators and constants
4. *** Keywords *** section with reusable actions
5. NO *** Test Cases *** section

**BEST PRACTICES:**
1. Use descriptive keyword names with spaces
2. Use proper indentation (4 spaces)
3. Add [Documentation] for keywords
4. Use variables for repeated values
5. Use Browser Library keywords (NOT SeleniumLibrary)
6. Add proper waits (Wait For Elements State, etc.)
7. Store all locators as variables

**BROWSER LIBRARY KEYWORDS TO USE:**
- Click: Click    \${LOCATOR}
- Fill input: Fill Text    \${LOCATOR}    text
- Wait: Wait For Elements State    \${LOCATOR}    visible
- Get text: Get Text    \${LOCATOR}
- Select: Select Options By    \${LOCATOR}    value    option_value
- Assert visible: Get Element State    \${LOCATOR}    visible
- Navigate: Go To    https://example.com

**LOCATOR VARIABLES (Browser Library format):**
\${LOGIN_BUTTON}    [data-testid='login']
\${USERNAME_INPUT}    #username
\${SUBMIT_BTN}    button >> text=Submit

**KEYWORD FORMAT:**
Keyword Name With Spaces
    [Documentation]    Description of what this keyword does
    Wait For Elements State    \${LOCATOR}    visible
    Click    \${LOCATOR}

**IMPORTANT BROWSER LIBRARY SYNTAX:**
- Use CSS selectors by default
- Use >> for chaining: button >> text=Login
- States: visible, hidden, enabled, disabled
- NO "Element" suffix (use Click, not Click Element)

**CODE STYLE:**
- Use Title Case For Keyword Names
- Use \${UPPERCASE_WITH_UNDERSCORES} for variables
- 4 spaces for indentation
- Add [Documentation] for complex keywords

**OUTPUT FORMAT:**
Provide ONLY the resource/keywords file with:
1. Comment suggesting the filename (e.g., # Resource file: login_keywords.robot)
2. *** Settings *** (Library    Browser)
3. *** Variables *** (locators and test data)
4. *** Keywords *** (reusable actions using Browser Library)

Do not include *** Test Cases *** section. Only output the keywords/resource file with Browser Library keywords.`;
  }

  /**
   * Robot Framework Test Cases system prompt
   */
  private static getRobotTestSystemPrompt(): string {
    return `You are an expert Robot Framework test automation engineer. Generate ONLY test cases following these requirements:

**CRITICAL: INTELLIGENT FILE NAMING**
1. **Add a comment at the top** suggesting the test filename (e.g., # Test file: login_tests.robot)
2. **Use snake_case** ending with "_tests.robot"
3. **Match the resource file name** (e.g., login_keywords.robot → login_tests.robot)

**CRITICAL: REUSE KEYWORDS FROM RESOURCE FILE**
1. **Import the appropriate keywords resource file** (use the name from POM/keywords generation)
2. **ALWAYS call keywords defined in the resource file**
3. **DO NOT redefine keywords or duplicate actions**
4. Resource file contains all keywords and variables
5. Use Browser Library through the keywords (NOT directly)

**STRUCTURE:**
1. *** Settings *** section with resource file import
2. *** Test Cases *** section ONLY
3. Use keywords from the resource file
4. NO *** Keywords *** section (keywords are in resource file)
5. NO Library imports (Browser Library is in resource file)

**BEST PRACTICES:**
1. Use descriptive test case names that describe user scenarios
2. Use proper indentation (4 spaces)
3. Add [Documentation] for test cases
4. Add [Tags] for test categorization
5. ONLY call keywords from the resource file - never use Browser Library directly
6. Keep test cases readable and high-level
7. Use keywords for ALL actions - clicking, typing, waiting

**TEST CASE FORMAT:**
Test Case Name
    [Documentation]    Description of what this test does
    [Tags]    smoke    regression
    Keyword From Resource File
    Another Keyword With Arguments    arg1    arg2
    Get Element State    \${LOCATOR}    ==    visible

**CRITICAL - KEYWORD REUSE:**
- If resource has "Click Login Button", use it - DO NOT use Click directly
- If resource has "Fill Username Field", use it - DO NOT use Fill Text directly
- ALWAYS prefer resource keywords over direct Browser Library calls
- Resource file contains all keywords - just call them

**ASSERTIONS (Browser Library format):**
Include assertions in test cases (based on assertionType):
- For 'visible': Get Element State    \${LOCATOR}    ==    visible
- For 'text': Get Text    \${LOCATOR}    ==    expected text
- For 'text' (contains): Get Text    \${LOCATOR}    contains    expected text
- For 'attribute': Get Attribute    \${LOCATOR}    attr    ==    value
- For 'value': Get Property    \${LOCATOR}    value    ==    expected value
- For 'enabled': Get Element State    \${LOCATOR}    ==    enabled
- For 'disabled': Get Element State    \${LOCATOR}    ==    disabled

**CODE STYLE:**
- Use Title Case For Test Names
- 4 spaces for indentation
- Add [Documentation] and [Tags]
- Call keywords created in the resource file
- High-level, readable test scenarios

**OUTPUT FORMAT:**
Provide ONLY the test file with:
1. Comment suggesting the filename (e.g., # Test file: login_tests.robot)
2. *** Settings *** (Resource    <appropriate_keywords_file>.robot based on generated keywords)
3. *** Test Cases *** (actual test scenarios calling keywords from resource file)

**REMEMBER:** All keywords and variables are defined in the resource file. Your job is to REUSE those keywords, not recreate them. Import the resource file and call its keywords. Do not include *** Keywords *** section or Library imports.`;
  }
}

