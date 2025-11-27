import { useState, useEffect } from 'react';
import type { ModelType } from '../shared/services/OpenAIService';
import Button from './components/Button';

interface SettingsProps {
  onBack: () => void;
}

const Icons = {
  back: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
  key: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
  model: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>,
  ai: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13A1.5 1.5 0 0 0 6 14.5 1.5 1.5 0 0 0 7.5 16 1.5 1.5 0 0 0 9 14.5 1.5 1.5 0 0 0 7.5 13m9 0a1.5 1.5 0 0 0-1.5 1.5 1.5 1.5 0 0 0 1.5 1.5 1.5 1.5 0 0 0 1.5-1.5 1.5 1.5 0 0 0-1.5-1.5M12 18a1 1 0 0 0-1 1 1 1 0 0 0 1 1 1 1 0 0 0 1-1 1 1 0 0 0-1-1z"/></svg>,
  save: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  eye: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
};

const Settings: React.FC<SettingsProps> = ({ onBack }) => {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState<ModelType>('gpt-4o');
  const [useAILocators, setUseAILocators] = useState(true);
  const [showApiKey, setShowApiKey] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    chrome.storage.sync.get(['apiKey', 'model', 'useAILocators'], (result) => {
      if (result.apiKey) setApiKey(result.apiKey as string);
      if (result.model) setModel(result.model as ModelType);
      if (typeof result.useAILocators === 'boolean') setUseAILocators(result.useAILocators);
    });
  }, []);

  const saveSettings = async () => {
    await chrome.storage.sync.set({ apiKey, model, useAILocators });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const models: { value: ModelType; label: string; description: string }[] = [
    { value: 'gpt-4o', label: 'GPT-4o', description: 'Best quality, most capable' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini', description: 'Fast and cost-effective' },
    { value: 'gpt-4-turbo', label: 'GPT-4 Turbo', description: 'High quality, balanced' },
  ];

  return (
    <div style={{ padding: '20px', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }} className="fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <h1 style={{ 
            fontSize: '28px', 
            fontWeight: '800', 
            margin: '0 0 6px 0',
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            Settings
          </h1>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
            Configure your Recordly preferences
          </p>
        </div>
        <Button variant="secondary" icon={Icons.back} onClick={onBack}>
          Back
        </Button>
      </div>

      {/* API Key Section */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="section-header" style={{ marginBottom: '16px' }}>
          <div className="section-header-icon">{Icons.key}</div>
          <span className="section-header-title">OpenAI API Key</span>
        </div>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 16px 0' }}>
          Your API key is stored locally and never sent to any server except OpenAI.
        </p>
        <div style={{ position: 'relative' }}>
          <input
            type={showApiKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            className="input"
            style={{ paddingRight: '50px' }}
          />
          <button
            onClick={() => setShowApiKey(!showApiKey)}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-tertiary)',
              padding: '4px',
              display: 'flex',
              transition: 'color 0.15s ease',
            }}
            title={showApiKey ? 'Hide API key' : 'Show API key'}
          >
            {showApiKey ? Icons.eyeOff : Icons.eye}
          </button>
        </div>
      </div>

      {/* Model Selection */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="section-header" style={{ marginBottom: '16px' }}>
          <div className="section-header-icon">{Icons.model}</div>
          <span className="section-header-title">AI Model</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {models.map((m) => (
            <label
              key={m.value}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '14px 16px',
                backgroundColor: model === m.value ? 'var(--color-primary-light)' : 'var(--bg-tertiary)',
                border: `2px solid ${model === m.value ? 'var(--color-primary)' : 'transparent'}`,
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <input
                type="radio"
                name="model"
                value={m.value}
                checked={model === m.value}
                onChange={(e) => setModel(e.target.value as ModelType)}
                style={{ 
                  width: '18px', 
                  height: '18px',
                  accentColor: 'var(--color-primary)',
                }}
              />
              <div>
                <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '14px' }}>
                  {m.label}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {m.description}
                </div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* AI Locators Toggle */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="section-header" style={{ marginBottom: '12px' }}>
          <div className="section-header-icon" style={{ background: 'var(--gradient-purple)' }}>{Icons.ai}</div>
          <span className="section-header-title">AI-Enhanced Locators</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
              Use AI to generate more robust and maintainable element selectors
            </p>
          </div>
          <label style={{ 
            position: 'relative',
            display: 'inline-block',
            width: '52px',
            height: '28px',
          }}>
            <input
              type="checkbox"
              checked={useAILocators}
              onChange={(e) => setUseAILocators(e.target.checked)}
              style={{ opacity: 0, width: 0, height: 0 }}
            />
            <span style={{
              position: 'absolute',
              cursor: 'pointer',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: useAILocators ? 'var(--color-primary)' : 'var(--bg-hover)',
              transition: 'all 0.3s ease',
              borderRadius: '14px',
              boxShadow: useAILocators ? '0 2px 8px rgba(99, 102, 241, 0.4)' : 'none',
            }}>
              <span style={{
                position: 'absolute',
                content: '',
                height: '22px',
                width: '22px',
                left: useAILocators ? '27px' : '3px',
                bottom: '3px',
                backgroundColor: 'white',
                transition: 'all 0.3s ease',
                borderRadius: '50%',
                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
              }} />
            </span>
          </label>
        </div>
      </div>

      {/* Save Button */}
      <Button
        variant="success"
        size="lg"
        icon={saved ? Icons.check : Icons.save}
        onClick={saveSettings}
        style={{ width: '100%' }}
      >
        {saved ? 'Settings Saved!' : 'Save Settings'}
      </Button>
    </div>
  );
};

export default Settings;
