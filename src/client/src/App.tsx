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
import HeroLanding from './components/HeroLanding';
import SidebarNav from './components/SidebarNav';
import Configuration from './components/Configuration';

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

  // HERO VIEW
  const isHero = state.currentView === 'hero';

  // Determine which main content to render
  let mainContent: React.ReactNode = null;
  switch (state.currentView) {
    case 'load':
      mainContent = (
        <div className="single-view">
          <DatasetManagement startExpanded />
        </div>
      );
      break;
    case 'generate':
      mainContent = (
        <div className="single-view">
          <DataGeneration />
        </div>
      );
      break;
    case 'config':
      mainContent = (
        <div className="single-view">
          <Configuration />
        </div>
      );
      break;
  }

  return (
    <div className={`app ${isHero ? 'hero-mode' : 'main-shell'}`} data-view={state.currentView}>
      <Header />
      {isHero ? (
        <HeroLanding />
      ) : (
        <div className="app-body">
          <SidebarNav />
          <main className="main-content">
            <div className="content-section" data-tone="neutral">
              {mainContent}
              <LoadingSpinner
                show={state.loadingStates.generate === 'loading'}
                message="Generating your data..."
              />
              <ErrorDisplay
                error={state.errors.general}
                onClose={() => dispatch({ type: 'SET_ERROR', payload: { type: 'general', error: null } })}
              />
              {state.currentData && state.currentView !== 'config' && <ResultDisplay />}
            </div>
          </main>
        </div>
      )}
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