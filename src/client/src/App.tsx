import React, { useEffect } from 'react';
import { AppProvider, useAppContext } from './hooks/useAppContext';
import { apiService } from './services/api';
import Header from './components/Header';
import DatasetManagement from './components/DatasetManagement';
import DataGeneration from './components/DataGeneration';
import ResultDisplay from './components/ResultDisplay';
import ErrorDisplay from './components/ErrorDisplay';
import LoadingSpinner from './components/LoadingSpinner';
import Footer from './components/Footer';

const AppContent: React.FC = () => {
  const { state, dispatch } = useAppContext();

  useEffect(() => {
    // Check health and auth status on app load
    const initializeApp = async () => {
      try {
        await apiService.checkHealth();
        const authStatus = await apiService.getAuthStatus();
        dispatch({ type: 'SET_AUTH', payload: authStatus });
      } catch (error) {
        console.error('Failed to initialize app:', error);
        dispatch({
          type: 'SET_ERROR',
          payload: {
            type: 'general',
            error: { message: 'Unable to connect to the server. Please make sure the backend is running.' }
          }
        });
      }
    };

    initializeApp();
  }, [dispatch]);

  return (
    <div className="app">
      <Header />
      
      <div className="container">
        <DatasetManagement />
        
        <div className="section-divider">
          <span>OR</span>
        </div>
        
        <DataGeneration />
        
        <LoadingSpinner 
          show={state.loadingStates.generate === 'loading'} 
          message="Generating your data..."
        />
        
        <ErrorDisplay 
          error={state.errors.general}
          onClose={() => dispatch({ type: 'SET_ERROR', payload: { type: 'general', error: null } })}
        />
        
        {state.currentData && <ResultDisplay />}
      </div>
      
      <Footer />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;