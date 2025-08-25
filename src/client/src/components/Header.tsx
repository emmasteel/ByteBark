import React from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { apiService } from '../services/api';
import BrandTitle from './BrandTitle';

const Header: React.FC = () => {
  const { state, dispatch } = useAppContext();

  const handleLogout = async () => {
    try {
      await apiService.logout();
      // Redirect to login or refresh auth status
      window.location.href = '/auth/login';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="header">
      <h1 className="site-title brand-shared brand-nabla" data-brand="logo" aria-label="Byte Bark">
        <BrandTitle />
      </h1>
      <p>AI-Powered Demo Data Generation</p>
      
      {state.auth.isEnabled && state.auth.isAuthenticated && state.auth.user && (
        <div id="authInfo" className="auth-info show">
          <div className="auth-user">
            👤 {state.auth.user.name} ({state.auth.user.email})
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      )}
      
      {state.auth.isEnabled && !state.auth.isAuthenticated && (
        <div id="authInfo" className="auth-info show">
          <div className="auth-user">
            <a href="/auth/login" style={{ color: 'white', textDecoration: 'none' }}>
              🔒 Login Required
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default Header;