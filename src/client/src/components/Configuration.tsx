import React from 'react';

const Configuration: React.FC = () => {
  return (
    <div className="configuration-panel">
      <h2 className="glow-header">⚙️ Configuration</h2>
      <p className="description">Adjust application settings and preferences (placeholder).</p>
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
