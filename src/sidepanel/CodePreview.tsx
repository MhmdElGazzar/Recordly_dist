import React, { useState } from 'react';
import type { GeneratedCode, FrameworkType } from '../shared/services/OpenAIService';

interface CodePreviewProps {
  code: GeneratedCode;
  framework: FrameworkType;
  onClose: () => void;
}

const Icons = {
  copy: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  download: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
  back: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
  file: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  test: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>,
};

const CodePreview: React.FC<CodePreviewProps> = ({ code, framework, onClose }) => {
  const [copiedSection, setCopiedSection] = useState<'pom' | 'test' | null>(null);

  const copyToClipboard = async (text: string, section: 'pom' | 'test') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSection(section);
      setTimeout(() => setCopiedSection(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const downloadCode = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getPomLabel = () => framework === 'playwright' ? 'Page Object Model' : 'Keywords Library';
  const getTestLabel = () => framework === 'playwright' ? 'Test Specification' : 'Test Cases';
  const getPomFilename = () => framework === 'playwright' ? 'page.ts' : 'keywords.robot';
  const getTestFilename = () => framework === 'playwright' ? 'test.spec.ts' : 'tests.robot';
  const getFileExtension = () => framework === 'playwright' ? 'TypeScript' : 'Robot Framework';

  const CodeSection: React.FC<{
    title: string;
    icon: React.ReactNode;
    content: string;
    section: 'pom' | 'test';
    filename: string;
    accentColor: string;
  }> = ({ title, icon, content, section, filename, accentColor }) => (
    <div 
      className="card slide-up" 
      style={{ 
        marginBottom: '20px', 
        padding: 0, 
        overflow: 'hidden',
        border: 'none',
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      {/* Section Header */}
      <div style={{
        padding: '16px 20px',
        background: accentColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ 
            width: '32px', 
            height: '32px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
          }}>
            {icon}
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: 'white' }}>
              {title}
            </h3>
            <p style={{ margin: 0, fontSize: '12px', color: 'rgba(255, 255, 255, 0.7)' }}>
              {filename}
            </p>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => copyToClipboard(content, section)}
            className="btn"
            style={{
              padding: '8px 14px',
              fontSize: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              color: 'white',
              border: '1px solid rgba(255, 255, 255, 0.3)',
            }}
          >
            {copiedSection === section ? Icons.check : Icons.copy}
            <span style={{ marginLeft: '6px' }}>
              {copiedSection === section ? 'Copied!' : 'Copy'}
            </span>
          </button>
          <button
            onClick={() => downloadCode(content, filename)}
            className="btn"
            style={{
              padding: '8px 14px',
              fontSize: '12px',
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              color: 'white',
              border: '1px solid rgba(255, 255, 255, 0.3)',
            }}
          >
            {Icons.download}
            <span style={{ marginLeft: '6px' }}>Download</span>
          </button>
        </div>
      </div>
      
      {/* Code Content */}
      <div style={{
        maxHeight: '350px',
        overflowY: 'auto',
        backgroundColor: '#0f172a',
      }}>
        <pre style={{
          margin: 0,
          padding: '20px',
          fontSize: '13px',
          lineHeight: '1.7',
          fontFamily: "'SF Mono', 'Monaco', 'Consolas', 'Courier New', monospace",
          color: '#e2e8f0',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}>
          {content}
        </pre>
      </div>
    </div>
  );

  return (
    <div 
      style={{ 
        padding: '20px', 
        minHeight: '100vh', 
        backgroundColor: 'var(--bg-primary)' 
      }} 
      className="fade-in"
    >
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        marginBottom: '24px',
      }}>
        <div>
          <h1 style={{ 
            fontSize: '24px', 
            fontWeight: '800', 
            margin: '0 0 6px 0',
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            Generated Code
          </h1>
          <p style={{ 
            margin: 0, 
            fontSize: '14px', 
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <span style={{
              padding: '3px 10px',
              backgroundColor: 'var(--bg-tertiary)',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: '600',
            }}>
              {getFileExtension()}
            </span>
            Production-ready test code
          </p>
        </div>
        <button
          onClick={onClose}
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          {Icons.back}
          <span>Back</span>
        </button>
      </div>

      {/* Code Sections */}
      <CodeSection
        title={getPomLabel()}
        icon={Icons.file}
        content={code.pom}
        section="pom"
        filename={getPomFilename()}
        accentColor="linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)"
      />

      <CodeSection
        title={getTestLabel()}
        icon={Icons.test}
        content={code.test}
        section="test"
        filename={getTestFilename()}
        accentColor="linear-gradient(135deg, #10b981 0%, #059669 100%)"
      />
    </div>
  );
};

export default CodePreview;
