import React, { useCallback } from 'react';
import { useAppContext } from '../hooks/useAppContext';

interface NavItem {
  id: 'load' | 'generate' | 'config';
  icon: string;
  label: string;
}

const items: NavItem[] = [
  { id: 'load', icon: '🗃️', label: 'Load Data' },
  { id: 'generate', icon: '🧬', label: 'Generate' },
  { id: 'config', icon: '⚙️', label: 'Config' },
];

const SidebarNav: React.FC = () => {
  const { state, dispatch } = useAppContext();

  const applyEnter = useCallback((labelEl: HTMLElement | null) => {
    if (!labelEl) return;
    labelEl.classList.remove('anim-leave');
    // Remove any lingering inline styles from prior animations if needed
    // Force reflow if we want to restart keyframe when removing/adding classes repeatedly
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    void labelEl.offsetWidth;
  }, []);

  const applyLeave = useCallback((labelEl: HTMLElement | null) => {
    if (!labelEl) return;
    labelEl.classList.add('anim-leave');
  }, []);

  const handleMouseEnter = (e: React.MouseEvent<HTMLElement>) => {
    const label = (e.currentTarget.querySelector('.label') as HTMLElement) || null;
    applyEnter(label);
  };
  const handleMouseLeave = (e: React.MouseEvent<HTMLElement>) => {
    const label = (e.currentTarget.querySelector('.label') as HTMLElement) || null;
    applyLeave(label);
  };
  const handleFocus = (e: React.FocusEvent<HTMLElement>) => {
    const label = (e.currentTarget.querySelector('.label') as HTMLElement) || null;
    applyEnter(label);
  };
  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    const label = (e.currentTarget.querySelector('.label') as HTMLElement) || null;
    applyLeave(label);
  };

  return (
    <nav className="sidebar-nav" aria-label="Secondary">
      <div 
        className="sidebar-logo" 
        onClick={() => dispatch({ type: 'SET_VIEW', payload: 'hero' })}
        data-tooltip="Home"
        aria-label="Home"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        tabIndex={0}
      >
        🐺
        <span className="label" aria-hidden="true">awoo!</span>
      </div>
      <ul>
        {items.map(item => (
          <li key={item.id}>
            <button
              className={`sidebar-btn ${state.currentView === item.id ? 'active' : ''}`}
              onClick={() => dispatch({ type: 'SET_VIEW', payload: item.id })}
              aria-current={state.currentView === item.id ? 'page' : undefined}
              aria-label={item.label}
              data-tooltip={item.label}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onFocus={handleFocus}
              onBlur={handleBlur}
            >
              <span className="icon" aria-hidden>{item.icon}</span>
              <span className="label" aria-hidden="true">{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default SidebarNav;
