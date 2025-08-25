import React from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { LogicalModel } from '../types';

const Configuration: React.FC = () => {
  const { state, dispatch } = useAppContext();

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    dispatch({ type: 'SET_MODEL', payload: e.target.value as LogicalModel });
  };

  return (
    <div className="configuration-panel">
      <h2 className="glow-header">⚙️ Configuration</h2>
      <p className="description">Adjust application settings and preferences.</p>

      <div className="config-group">
        <label htmlFor="model-select">
          <span>Default Model for Generation</span>
          <select id="model-select" value={state.selectedModel} onChange={handleModelChange}>
            <option value="auto">Auto (server default)</option>
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="o3-mini">o3-mini</option>
            <option value="gpt-5">gpt-5</option>
          </select>
        </label>
        <div className="config-hint">Maps to Azure deployments via BYTEBARK_MODEL_MAP or per-model envs.</div>
      </div>
  <div className="config-group">
        <label>
          <span>Theme</span>
          <select disabled>
            <option>Dark (default)</option>
          </select>
        </label>
      </div>
      <div className="config-group">
        <label>
          <span>Autosave Datasets</span>
          <input type="checkbox" disabled />
        </label>
      </div>
      <div className="config-hint">More settings coming soon.</div>
    </div>
  );
};

export default Configuration;
