import { useState, useCallback, useEffect } from 'react';
import { ScheduleProvider } from './context/ScheduleContext';
import { ScheduleView } from './components/ScheduleView';
import { Sun, Moon, Minus, X } from 'lucide-react';
import './index.css';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
  });

  const isElectron = typeof window !== 'undefined' && (window as any).process && (window as any).process.type === 'renderer';

  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ScheduleProvider>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg-obsidian)', color: 'var(--text-primary)', width: '100%' }}>
        {isElectron && (
          <div className="window-controls-container">
            <button 
              className="window-control-btn window-minimize-btn" 
              onClick={() => (window as any).electronAPI?.minimizeWindow?.()}
              title="Minimize Window"
            >
              <Minus size={14} />
            </button>
            <button 
              className="window-control-btn window-close-btn" 
              onClick={() => (window as any).electronAPI?.closeWindow?.()}
              title="Close Window"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Header Controls for Standalone App */}
        <header 
          className="display-flex justify-content-between align-center" 
          style={{ 
            padding: '16px 24px', 
            background: 'var(--bg-surface)', 
            borderBottom: '1px solid var(--border-glass)',
            zIndex: 10
          }}
        >
          <div className="portal-header-logo-wrap">
            <div className="portal-header-logo">R</div>
            <span className="portal-header-logo-text" style={{ color: 'var(--text-primary)', marginLeft: '10px' }}>OPSFLOW ROSTER</span>
          </div>

          <div className="portal-header-actions">
            <button 
              onClick={toggleTheme}
              className="portal-theme-btn"
              title="Toggle Light/Dark Theme"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="flex-1 padding-20">
          <ScheduleView />
        </main>
      </div>
    </ScheduleProvider>
  );
}
