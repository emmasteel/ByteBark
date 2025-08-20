import React from 'react';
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

  return (
    <nav className="sidebar-nav" aria-label="Secondary">
      <div 
        className="sidebar-logo" 
        onClick={() => dispatch({ type: 'SET_VIEW', payload: 'hero' })}
        data-tooltip="Home"
        aria-label="Home"
      >
        🐺
        <span className="label" aria-hidden="true">Home</span>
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
