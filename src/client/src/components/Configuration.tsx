import React, { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { LogicalModel, ServerConfigResponse } from '../types';
import { ConfigurationService } from '../services/configurationService';
import NumberSpinner from './NumberSpinner';

interface TooltipProps {
  text: string;
  children: React.ReactNode;
}

const Tooltip: React.FC<TooltipProps> = ({ text, children }) => (
  <div className="tooltip-container" data-tooltip={text}>
    {children}
  </div>
);

const Configuration: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const { configuration } = state;
  const [serverStatus, setServerStatus] = useState<any>(null);
  const [serverConfig, setServerConfig] = useState<ServerConfigResponse | null>(null);
  const [connectionTest, setConnectionTest] = useState<{status: 'idle' | 'testing' | 'success' | 'error'; message?: string}>({
    status: 'idle'
  });
  
  // Collapsible section states
  const [expandedSections, setExpandedSections] = useState({
    modelAI: false,
    cosmosDB: false,
    application: false
  });

  // Load server configuration on mount
  useEffect(() => {
    loadServerConfig();
    loadServerStatus();
  }, []);

  const loadServerConfig = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: { type: 'config', state: 'loading' } });
      const config = await ConfigurationService.getServerConfig();
      setServerConfig(config);
      
      // Update local configuration state with server values
      dispatch({ 
        type: 'RESET_CONFIGURATION', 
        payload: {
          ...configuration,
          maxConcurrency: config.openai.maxConcurrency,
          maxItemsPerCall: config.openai.maxItemsPerCall,
          maxTokensCap: config.openai.maxTokensCap,
          tokensPerItem: config.openai.tokensPerItem,
          tokensOverhead: config.openai.tokensOverhead,
          jsonMode: config.openai.jsonMode,
          toolMode: config.openai.toolMode,
          cosmosEndpoint: config.cosmos.connectionDetails?.endpoint || '',
          cosmosDatabaseId: config.cosmos.connectionDetails?.databaseId || 'bytebark',
          cosmosContainerId: config.cosmos.connectionDetails?.containerId || 'datasets',
          authenticationEnabled: config.auth.enabled,
          port: config.server.port,
          hasUnsavedChanges: false,
          isSaving: false,
        }
      });
      
      dispatch({ type: 'SET_LOADING', payload: { type: 'config', state: 'success' } });
    } catch (error) {
      console.error('Failed to load server configuration:', error);
      dispatch({ type: 'SET_ERROR', payload: { type: 'config', error: { message: 'Failed to load configuration' } } });
      dispatch({ type: 'SET_LOADING', payload: { type: 'config', state: 'error' } });
    }
  };

  const loadServerStatus = async () => {
    try {
      const status = await ConfigurationService.getServerStatus();
      setServerStatus(status);
    } catch (error) {
      console.error('Failed to load server status:', error);
    }
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as LogicalModel;
    dispatch({ type: 'SET_MODEL', payload: value });
    dispatch({ type: 'SET_CONFIGURATION', payload: { selectedModel: value } });
  };

  const handleModelChipSelect = (model: LogicalModel) => {
    dispatch({ type: 'SET_MODEL', payload: model });
    dispatch({ type: 'SET_CONFIGURATION', payload: { selectedModel: model } });
  };

  const handleModelChipKeyDown = (e: React.KeyboardEvent, model: LogicalModel) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleModelChipSelect(model);
    }
  };

  const handleNumberChange = (field: string) => (value: number) => {
    dispatch({ type: 'SET_CONFIGURATION', payload: { [field]: value } });
  };

  const handleTextChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_CONFIGURATION', payload: { [field]: e.target.value } });
  };

  const handleCheckboxChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_CONFIGURATION', payload: { [field]: e.target.checked } });
  };

  const handleSave = async () => {
    try {
      dispatch({ type: 'SET_CONFIGURATION', payload: { isSaving: true } });
      const result = await ConfigurationService.saveConfiguration(configuration);
      
      if (result.success) {
        dispatch({ type: 'MARK_CONFIG_SAVED' });
        if (result.requiresRestart) {
          alert('⚠️ Configuration saved! Some changes require a server restart to take effect.');
        }
      } else {
        throw new Error(result.message || 'Failed to save configuration');
      }
    } catch (error) {
      console.error('Failed to save configuration:', error);
      dispatch({ type: 'SET_ERROR', payload: { type: 'config', error: { message: 'Failed to save configuration' } } });
      dispatch({ type: 'SET_CONFIGURATION', payload: { isSaving: false } });
    }
  };

  const handleReset = () => {
    if (serverConfig) {
      dispatch({ 
        type: 'RESET_CONFIGURATION', 
        payload: {
          ...configuration,
          maxConcurrency: serverConfig.openai.maxConcurrency,
          maxItemsPerCall: serverConfig.openai.maxItemsPerCall,
          maxTokensCap: serverConfig.openai.maxTokensCap,
          tokensPerItem: serverConfig.openai.tokensPerItem,
          tokensOverhead: serverConfig.openai.tokensOverhead,
          jsonMode: serverConfig.openai.jsonMode,
          toolMode: serverConfig.openai.toolMode,
          cosmosEndpoint: serverConfig.cosmos.connectionDetails?.endpoint || '',
          cosmosDatabaseId: serverConfig.cosmos.connectionDetails?.databaseId || 'bytebark',
          cosmosContainerId: serverConfig.cosmos.connectionDetails?.containerId || 'datasets',
          authenticationEnabled: serverConfig.auth.enabled,
          port: serverConfig.server.port,
          hasUnsavedChanges: false,
          isSaving: false,
        }
      });
    }
  };

  const testCosmosConnection = async () => {
    setConnectionTest({ status: 'testing' });
    try {
      const result = await ConfigurationService.testCosmosConnection(
        configuration.cosmosEndpoint,
        configuration.cosmosDatabaseId,
        configuration.cosmosContainerId
      );
      setConnectionTest({ 
        status: result.success ? 'success' : 'error', 
        message: result.message 
      });
    } catch (error) {
      setConnectionTest({ 
        status: 'error', 
        message: error instanceof Error ? error.message : 'Connection test failed' 
      });
    }
  };

  const formatUptime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const formatMemory = (bytes: number): string => {
    return `${Math.round(bytes / (1024 * 1024))} MB`;
  };

  if (state.loadingStates.config === 'loading') {
    return (
      <div className="configuration-panel">
        <h2 className="glow-header">⚙️ Configuration</h2>
        <div className="loading-spinner">Loading configuration...</div>
      </div>
    );
  }

  return (
    <div className="configuration-panel">
      <h2 className="glow-header">⚙️ Configuration</h2>
      <p className="description">Fine-tune your Byte Bark experience with advanced settings and monitoring.</p>

      {/* Model & AI Settings Section */}
      <div className="config-section">
        <h3 className="config-section-header" onClick={() => toggleSection('modelAI')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ transform: expandedSections.modelAI ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}>▶</span>
          🤖 Model & AI Settings
        </h3>
        
        {expandedSections.modelAI && (
          <>
            <div className="config-group">
              <label>
                <Tooltip text="Choose the AI model that best fits your data generation needs">
                  <span>Default Model for Generation</span>
                </Tooltip>
                <div className="chip-group" role="radiogroup" aria-label="AI Model Selection">
                  {[
                    { id: 'auto', label: 'Auto' },
                    { id: 'gpt-4o', label: 'GPT-4o' },
                    { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
                    { id: 'o3-mini', label: 'O3 Mini' },
                    { id: 'gpt-5', label: 'GPT-5' }
                  ].map((model) => (
                    <div
                      key={model.id}
                      className="chip"
                      role="radio"
                      aria-checked={configuration.selectedModel === model.id}
                      tabIndex={configuration.selectedModel === model.id ? 0 : -1}
                      onClick={() => handleModelChipSelect(model.id as LogicalModel)}
                      onKeyDown={(e) => handleModelChipKeyDown(e, model.id as LogicalModel)}
                    >
                      {model.label}
                    </div>
                  ))}
                </div>
              </label>
            </div>

            <div className="config-row">
              <div className="config-group">
                <label>
                  <Tooltip text="Controls how many requests run simultaneously - higher values speed up generation but use more resources">
                    <span>Max Concurrency</span>
                  </Tooltip>
                  <NumberSpinner
                    value={configuration.maxConcurrency}
                    onChange={handleNumberChange('maxConcurrency')}
                    min={1}
                    max={5}
                    aria-label="Maximum concurrent requests"
                  />
                </label>
              </div>
              
              <div className="config-group">
                <label>
                  <Tooltip text="Number of data items generated per API call - larger batches are more efficient but use more tokens">
                    <span>Items per Call</span>
                  </Tooltip>
                  <NumberSpinner
                    value={configuration.maxItemsPerCall}
                    onChange={handleNumberChange('maxItemsPerCall')}
                    min={10}
                    max={500}
                    step={10}
                    aria-label="Maximum items per call"
                  />
                </label>
              </div>
            </div>

            <div className="config-row">
              <div className="config-group">
                <label>
                  <Tooltip text="Maximum tokens the AI can use in responses - higher values allow more detailed output but cost more">
                    <span>Max Tokens</span>
                  </Tooltip>
                  <NumberSpinner
                    value={configuration.maxTokensCap}
                    onChange={handleNumberChange('maxTokensCap')}
                    min={1000}
                    max={20000}
                    step={500}
                    aria-label="Maximum tokens per response"
                  />
                </label>
              </div>
              
              <div className="config-group">
                <label>
                  <Tooltip text="Expected tokens per data item - helps estimate costs and batch sizes">
                    <span>Tokens per Item</span>
                  </Tooltip>
                  <NumberSpinner
                    value={configuration.tokensPerItem}
                    onChange={handleNumberChange('tokensPerItem')}
                    min={10}
                    max={200}
                    step={5}
                    aria-label="Tokens per item estimate"
                  />
                </label>
              </div>
            </div>

            <div className="config-group">
              <label>
                <Tooltip text="Extra tokens reserved for instructions and formatting - ensures complete responses">
                  <span>Overhead Tokens</span>
                </Tooltip>
                <NumberSpinner
                  value={configuration.tokensOverhead}
                  onChange={handleNumberChange('tokensOverhead')}
                  min={50}
                  max={500}
                  step={10}
                  aria-label="Token overhead"
                />
              </label>
            </div>

            <div className="config-toggles">
              <div className="config-group">
                <label className="toggle-label">
                  <Tooltip text="Enables structured JSON output for better data consistency and parsing">
                    <span>JSON Mode</span>
                  </Tooltip>
                  <input 
                    type="checkbox" 
                    checked={configuration.jsonMode}
                    onChange={handleCheckboxChange('jsonMode')}
                    className="config-checkbox"
                  />
                </label>
              </div>
              
              <div className="config-group">
                <label className="toggle-label">
                  <Tooltip text="Uses function calling tools when JSON mode fails - provides fallback reliability">
                    <span>Tool Mode</span>
                  </Tooltip>
                  <input 
                    type="checkbox" 
                    checked={configuration.toolMode}
                    onChange={handleCheckboxChange('toolMode')}
                    className="config-checkbox"
                  />
                </label>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Cosmos DB Settings Section */}
      <div className="config-section">
        <h3 className="config-section-header" onClick={() => toggleSection('cosmosDB')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ transform: expandedSections.cosmosDB ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}>▶</span>
          🗄️ Cosmos DB Settings
        </h3>
        
        {expandedSections.cosmosDB && (
          <>
            <div className="config-group">
              <label>
                <Tooltip text="Your Azure Cosmos DB endpoint URL - where your data will be stored">
                  <span>Cosmos DB Endpoint</span>
                </Tooltip>
                <input
                  type="text"
                  value={configuration.cosmosEndpoint}
                  onChange={handleTextChange('cosmosEndpoint')}
                  placeholder="https://your-account.documents.azure.com:443/"
                  className="config-input"
                />
              </label>
            </div>

            <div className="config-row">
              <div className="config-group">
                <label>
                  <Tooltip text="Database name in your Cosmos DB account - organises your collections">
                    <span>Database ID</span>
                  </Tooltip>
                  <input
                    type="text"
                    value={configuration.cosmosDatabaseId}
                    onChange={handleTextChange('cosmosDatabaseId')}
                    placeholder="bytebark"
                    className="config-input"
                  />
                </label>
              </div>
              
              <div className="config-group">
                <label>
                  <Tooltip text="Container name for storing datasets - like a table in traditional databases">
                    <span>Container ID</span>
                  </Tooltip>
                  <input
                    type="text"
                    value={configuration.cosmosContainerId}
                    onChange={handleTextChange('cosmosContainerId')}
                    placeholder="datasets"
                    className="config-input"
                  />
                </label>
              </div>
            </div>

            <div className="config-test">
              <button 
                type="button"
                onClick={testCosmosConnection}
                disabled={connectionTest.status === 'testing' || !configuration.cosmosEndpoint}
                className={`btn test-btn ${connectionTest.status === 'success' ? 'success' : connectionTest.status === 'error' ? 'error' : ''}`}
              >
                {connectionTest.status === 'testing' ? '🔄 Testing...' : '🔍 Test Connection'}
              </button>
              {connectionTest.message && (
                <div className={`test-result ${connectionTest.status}`}>
                  {connectionTest.status === 'success' ? '✅' : '❌'} {connectionTest.message}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Application Settings Section */}
      <div className="config-section">
        <h3 className="config-section-header" onClick={() => toggleSection('application')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ transform: expandedSections.application ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}>▶</span>
          ⚙️ Application Settings
        </h3>
        
        {expandedSections.application && (
          <>
            <div className="config-row">
              <div className="config-group">
                <label>
                  <Tooltip text="Port the server runs on - change requires restart to take effect">
                    <span>Server Port</span>
                  </Tooltip>
                  <NumberSpinner
                    value={configuration.port}
                    onChange={handleNumberChange('port')}
                    min={3000}
                    max={9999}
                    aria-label="Server port"
                  />
                </label>
              </div>
              
              <div className="config-group">
                <label className="toggle-label">
                  <Tooltip text="Automatically saves generated datasets to Cosmos DB when enabled and configured">
                    <span>Autosave Datasets</span>
                  </Tooltip>
                  <input 
                    type="checkbox" 
                    checked={configuration.autosaveDatasets}
                    onChange={handleCheckboxChange('autosaveDatasets')}
                    className="config-checkbox"
                  />
                </label>
              </div>
            </div>

            <div className="config-group">
              <label className="toggle-label">
                <Tooltip text="Enables Azure AD authentication for secure access - requires restart to take effect">
                  <span>Authentication</span>
                </Tooltip>
                <input 
                  type="checkbox" 
                  checked={configuration.authenticationEnabled}
                  onChange={handleCheckboxChange('authenticationEnabled')}
                  className="config-checkbox"
                />
              </label>
            </div>
          </>
        )}
      </div>

      {/* Restart Requirements Notice */}
      <div className="restart-notice">
        <h4>⚠️ Restart Required</h4>
        <p>Changes to Server Port and Authentication require a server restart to take effect.</p>
      </div>

      {/* Fun Server Stats Section */}
      <div className="config-section fun-section">
        <h3 className="config-section-header">📊 Server Status & Stats</h3>
        
        {serverStatus && (
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-icon">🏃‍♂️</span>
              <div className="stat-content">
                <div className="stat-label">Uptime</div>
                <div className="stat-value">{formatUptime(serverStatus.uptime)}</div>
              </div>
            </div>
            
            <div className="stat-item">
              <span className="stat-icon">🧠</span>
              <div className="stat-content">
                <div className="stat-label">Memory</div>
                <div className="stat-value">{formatMemory(serverStatus.memory.used)} / {formatMemory(serverStatus.memory.total)}</div>
              </div>
            </div>
            
            <div className="stat-item">
              <span className="stat-icon">{serverConfig?.openai.isConfigured ? '🤖' : '😴'}</span>
              <div className="stat-content">
                <div className="stat-label">AI Status</div>
                <div className="stat-value">{serverConfig?.openai.isConfigured ? 'Ready' : 'Demo Mode'}</div>
              </div>
            </div>
            
            <div className="stat-item">
              <span className="stat-icon">{serverConfig?.cosmos.isConfigured ? '🗄️' : '💾'}</span>
              <div className="stat-content">
                <div className="stat-label">Storage</div>
                <div className="stat-value">{serverConfig?.cosmos.isConfigured ? 'Cosmos DB' : 'Memory Only'}</div>
              </div>
            </div>

            <div className="stat-item">
              <span className="stat-icon">{serverConfig?.auth.configured ? '🔐' : '🔓'}</span>
              <div className="stat-content">
                <div className="stat-label">Authentication</div>
                <div className="stat-value">{serverConfig?.auth.configured ? 'Configured' : 'Not Configured'}</div>
              </div>
            </div>
          </div>
        )}
        
        <div className="bark-meter">
          <span className="bark-icon">🐺</span>
          <div className="bark-content">
            <div className="bark-label">Bark Level</div>
            <div className="bark-value">Maximum Awoo! 🚀</div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="config-actions">
        <button
          type="button"
          onClick={handleReset}
          disabled={!configuration.hasUnsavedChanges || configuration.isSaving}
          className="btn reset-btn"
        >
          🔄 Reset
        </button>
        
        <button
          type="button"
          onClick={handleSave}
          disabled={!configuration.hasUnsavedChanges || configuration.isSaving}
          className="btn save-btn"
        >
          {configuration.isSaving ? '💾 Saving...' : '💾 Save Configuration'}
        </button>
      </div>

      {configuration.hasUnsavedChanges && (
        <div className="unsaved-notice">
          ⚠️ You have unsaved changes
        </div>
      )}
    </div>
  );
};

export default Configuration;
