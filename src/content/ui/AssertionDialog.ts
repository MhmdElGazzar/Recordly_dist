export type AssertionCallback = (
  assertionType: 'visible' | 'text' | 'attribute' | 'value' | 'enabled',
  expectedValue: string
) => void;

export class AssertionDialog {
  private static readonly OVERLAY_ID = 'recordly-assertion-overlay';
  private static readonly DIALOG_ID = 'recordly-assertion-dialog';

  static show(
    element: HTMLElement,
    selector: string,
    onAdd: AssertionCallback,
    onClose: () => void
  ): void {
    // Clean up any existing dialog first
    this.close();

    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = this.OVERLAY_ID;
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 999998;
    `;
    
    // Create dialog
    const dialog = document.createElement('div');
    dialog.id = this.DIALOG_ID;
    dialog.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      padding: 24px;
      border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
      z-index: 999999;
      min-width: 320px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;
    
    const elementText = element.textContent?.trim().substring(0, 50) || '';
    const elementValue = (element as HTMLInputElement).value || '';
    
    dialog.innerHTML = `
      <h3 style="margin: 0 0 16px 0; font-size: 18px; color: #1a1a1a;">Add Assertion</h3>
      <p style="margin: 0 0 12px 0; font-size: 14px; color: #666;">
        Element: <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 4px;">${element.tagName.toLowerCase()}</code>
      </p>
      <p style="margin: 0 0 16px 0; font-size: 13px; color: #888; word-break: break-all;">
        Selector: <code style="background: #f0f0f0; padding: 2px 6px; border-radius: 4px;">${selector}</code>
      </p>
      
      <label style="display: block; margin-bottom: 12px;">
        <span style="display: block; font-size: 14px; font-weight: 500; margin-bottom: 4px;">Assertion Type</span>
        <select id="recordly-assertion-type" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 8px; font-size: 14px;">
          <option value="visible">Element is Visible</option>
          <option value="text">Contains Text</option>
          <option value="value">Has Value</option>
          <option value="attribute">Has Attribute</option>
          <option value="enabled">Is Enabled</option>
        </select>
      </label>
      
      <label style="display: block; margin-bottom: 20px;">
        <span style="display: block; font-size: 14px; font-weight: 500; margin-bottom: 4px;">Expected Value</span>
        <input 
          type="text" 
          id="recordly-assertion-value" 
          value="${elementText || elementValue}"
          placeholder="Expected value..."
          style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 8px; font-size: 14px; box-sizing: border-box;"
        />
      </label>
      
      <div style="display: flex; gap: 10px; justify-content: flex-end;">
        <button id="recordly-assertion-cancel" style="padding: 10px 20px; border: 1px solid #ddd; background: white; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500;">
          Cancel
        </button>
        <button id="recordly-assertion-add" style="padding: 10px 20px; border: none; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500;">
          Add Assertion
        </button>
      </div>
    `;
    
    document.body.appendChild(overlay);
    document.body.appendChild(dialog);
    
    // Add button handlers
    const addBtn = document.getElementById('recordly-assertion-add');
    const cancelBtn = document.getElementById('recordly-assertion-cancel');
    const typeSelect = document.getElementById('recordly-assertion-type') as HTMLSelectElement;
    const valueInput = document.getElementById('recordly-assertion-value') as HTMLInputElement;
    
    addBtn?.addEventListener('click', () => {
      const assertionType = typeSelect.value as 'visible' | 'text' | 'attribute' | 'value' | 'enabled';
      const expectedValue = valueInput.value;
      onAdd(assertionType, expectedValue);
      this.close();
    });
    
    cancelBtn?.addEventListener('click', () => {
      this.close();
      onClose();
    });
    
    // Close on overlay click
    overlay.addEventListener('click', () => {
      this.close();
      onClose();
    });
    
    // Focus input
    valueInput?.focus();
  }

  static close(): void {
    const dialog = document.getElementById(this.DIALOG_ID);
    const overlay = document.getElementById(this.OVERLAY_ID);
    if (dialog) dialog.remove();
    if (overlay) overlay.remove();
  }
}


