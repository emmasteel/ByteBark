import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { AuthStatus, DemoDataResponse, Dataset, ExportFormat, LoadingState, AppError, LogicalModel, ConfigurationState } from '../types';

interface AppState {
  auth: AuthStatus;
  currentData: DemoDataResponse | null;
  selectedExportFormat: ExportFormat['id'];
  selectedModel: LogicalModel; // logical model selection for generation
  datasets: Dataset[];
  selectedDataset: Dataset | null;
  filteredDatasets: Dataset[];
  currentPage: number;
  searchTerm: string;
  // Which main view is currently active: hero landing, load (saved data), generate (new data), or config
  currentView: 'hero' | 'load' | 'generate' | 'config';
  loadingStates: {
    generate: LoadingState;
    datasets: LoadingState;
    export: LoadingState;
    config: LoadingState;
  };
  errors: {
    general: AppError | null;
    export: AppError | null;
    dataset: AppError | null;
    config: AppError | null;
  };
  // Configuration state
  configuration: ConfigurationState;
}

type AppAction =
  | { type: 'SET_AUTH'; payload: AuthStatus }
  | { type: 'SET_CURRENT_DATA'; payload: DemoDataResponse }
  | { type: 'SET_EXPORT_FORMAT'; payload: ExportFormat['id'] }
  | { type: 'SET_MODEL'; payload: LogicalModel }
  | { type: 'SET_DATASETS'; payload: Dataset[] }
  | { type: 'SET_SELECTED_DATASET'; payload: Dataset | null }
  | { type: 'SET_SEARCH_TERM'; payload: string }
  | { type: 'SET_CURRENT_PAGE'; payload: number }
  | { type: 'SET_VIEW'; payload: AppState['currentView'] }
  | { type: 'SET_LOADING'; payload: { type: keyof AppState['loadingStates']; state: LoadingState } }
  | { type: 'SET_ERROR'; payload: { type: keyof AppState['errors']; error: AppError | null } }
  | { type: 'CLEAR_ERRORS' }
  | { type: 'SET_CONFIGURATION'; payload: Partial<ConfigurationState> }
  | { type: 'RESET_CONFIGURATION'; payload: ConfigurationState }
  | { type: 'MARK_CONFIG_SAVED' };

const initialState: AppState = {
  auth: { isEnabled: false, isAuthenticated: false },
  currentData: null,
  selectedExportFormat: 'json',
  selectedModel: 'auto',
  datasets: [],
  selectedDataset: null,
  filteredDatasets: [],
  currentPage: 1,
  searchTerm: '',
  currentView: 'hero',
  loadingStates: {
    generate: 'idle',
    datasets: 'idle',
    export: 'idle',
    config: 'idle',
  },
  errors: {
    general: null,
    export: null,
    dataset: null,
    config: null,
  },
  configuration: {
    selectedModel: 'auto',
    maxConcurrency: 3,
    maxItemsPerCall: 100,
    maxTokensCap: 6000,
    tokensPerItem: 60,
    tokensOverhead: 120,
    jsonMode: true,
    toolMode: true,
    cosmosEndpoint: '',
    cosmosDatabaseId: 'bytebark',
    cosmosContainerId: 'datasets',
    autosaveDatasets: false,
    port: 3001,
    authenticationEnabled: false,
    hasUnsavedChanges: false,
    isSaving: false,
  },
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_AUTH':
      return { ...state, auth: action.payload };
    case 'SET_CURRENT_DATA':
      return { ...state, currentData: action.payload };
    case 'SET_EXPORT_FORMAT':
      return { ...state, selectedExportFormat: action.payload };
    case 'SET_MODEL':
      return { ...state, selectedModel: action.payload };
    case 'SET_DATASETS':
      return { 
        ...state, 
        datasets: action.payload,
        filteredDatasets: action.payload.filter(dataset =>
          dataset.prompt.toLowerCase().includes(state.searchTerm.toLowerCase())
        )
      };
    case 'SET_SELECTED_DATASET':
      return { ...state, selectedDataset: action.payload };
    case 'SET_SEARCH_TERM':
      return { 
        ...state, 
        searchTerm: action.payload,
        filteredDatasets: state.datasets.filter(dataset =>
          dataset.prompt.toLowerCase().includes(action.payload.toLowerCase())
        ),
        currentPage: 1
      };
    case 'SET_CURRENT_PAGE':
      return { ...state, currentPage: action.payload };
    case 'SET_VIEW':
      // Clear any existing generated/loaded data when navigating between sections
      // Only clear when the target view differs from the current one
      return {
        ...state,
        currentView: action.payload,
        currentData: action.payload !== state.currentView ? null : state.currentData,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loadingStates: {
          ...state.loadingStates,
          [action.payload.type]: action.payload.state,
        },
      };
    case 'SET_ERROR':
      return {
        ...state,
        errors: {
          ...state.errors,
          [action.payload.type]: action.payload.error,
        },
      };
    case 'CLEAR_ERRORS':
      return {
        ...state,
        errors: {
          general: null,
          export: null,
          dataset: null,
          config: null,
        },
      };
    case 'SET_CONFIGURATION':
      return {
        ...state,
        configuration: {
          ...state.configuration,
          ...action.payload,
          hasUnsavedChanges: true,
        },
      };
    case 'RESET_CONFIGURATION':
      return {
        ...state,
        configuration: action.payload,
      };
    case 'MARK_CONFIG_SAVED':
      return {
        ...state,
        configuration: {
          ...state.configuration,
          hasUnsavedChanges: false,
          isSaving: false,
        },
      };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};