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

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as LogicalModel;
    dispatch({ type: 'SET_MODEL', payload: value });
    dispatch({ type: 'SET_CONFIGURATION', payload: { selectedModel: value } });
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
      <p className="description">Fine-tune your Byte Bark experience with powerful settings and monitoring.</p>

      {/* Model & AI Settings Section */}
      <div className="config-section">
        <h3 className="config-section-header">🤖 Model & AI Settings</h3>
        
        <div className="config-group">
          <label htmlFor="model-select">
            <Tooltip text="Choose the default AI model for data generation">
              <span>Default Model for Generation</span>
            </Tooltip>
            <select id="model-select" value={configuration.selectedModel} onChange={handleModelChange} className="config-select">
              <option value="auto">Auto (server default)</option>
              <option value="gpt-4o">gpt-4o</option>
              <option value="gpt-4o-mini">gpt-4o-mini</option>
              <option value="o3-mini">o3-mini</option>
              <option value="gpt-5">gpt-5</option>
            </select>
          </label>
          <div className="config-hint">Maps to Azure deployments via BYTEBARK_MODEL_MAP or per-model envs.</div>
        </div>

        <div className="config-row">
          <div className="config-group">
            <label>
              <Tooltip text="Number of parallel requests to improve performance">
                <span>Max Concurrency</span>
              </Tooltip>
              <NumberSpinner
                value={configuration.maxConcurrency}
                onChange={handleNumberChange('maxConcurrency')}
                min={1}
                max={10}
                aria-label="Maximum concurrent requests"
              />
            </label>
          </div>
          
          <div className="config-group">
            <label>
              <Tooltip text="Maximum items per API call for optimal batching">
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
              <Tooltip text="Token limit per response to prevent truncation">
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
              <Tooltip text="Estimated tokens per generated item">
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
            <Tooltip text="Additional tokens for prompt and formatting overhead">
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
              <Tooltip text="Use JSON mode for structured responses when available">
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
              <Tooltip text="Use function calling tools as fallback">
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
      </div>

      {/* Cosmos DB Settings Section */}
      <div className="config-section">
        <h3 className="config-section-header">🗄️ Cosmos DB Settings</h3>
        
        <div className="config-group">
          <label>
            <Tooltip text="Your Azure Cosmos DB endpoint URL">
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
              <Tooltip text="Database name in your Cosmos DB account">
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
              <Tooltip text="Container name for storing datasets">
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
      </div>

      {/* Application Settings Section */}
      <div className="config-section">
        <h3 className="config-section-header">⚙️ Application Settings</h3>
        
        <div className="config-row">
          <div className="config-group">
            <label>
              <Tooltip text="Server port (requires restart)">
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
              <Tooltip text="Automatically save generated datasets to Cosmos DB">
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
            <Tooltip text="Enable Azure AD authentication (requires restart)">
              <span>Authentication</span>
            </Tooltip>
            <input 
              type="checkbox" 
              checked={configuration.authenticationEnabled}
              onChange={handleCheckboxChange('authenticationEnabled')}
              className="config-checkbox"
            />
          </label>
          <div className="config-hint">
            {serverConfig?.auth.configured ? '✅ Configured' : '⚠️ Not configured - check environment variables'}
          </div>
        </div>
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
