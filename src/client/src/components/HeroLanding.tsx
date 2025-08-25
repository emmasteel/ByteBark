import React from 'react';
import { useAppContext } from '../hooks/useAppContext';
import BrandTitle from './BrandTitle';

const HeroLanding: React.FC = () => {
  const { dispatch } = useAppContext();

  const navigate = (view: 'load' | 'generate' | 'config') => {
    dispatch({ type: 'SET_VIEW', payload: view });
  };

  return (
    <div className="hero-landing">
      <div className="hero-center">
  <div className="hero-logo-wrapper">
    <h1 className="site-title hero-site-title brand-shared brand-nabla" data-brand="logo" aria-label="Byte Bark">
      <BrandTitle />
    </h1>
  </div>
        <p className="hero-tagline">AI-Powered Demo Data Generation</p>
        <div className="hero-actions" role="navigation" aria-label="Primary">
          <button className="btn hero-action" onClick={() => navigate('load')}>
            <span className="icon" role="img" aria-label="Load Saved Data">🗃️</span>
            <span className="label">Load Data</span>
          </button>
          <button className="btn hero-action" onClick={() => navigate('generate')}>
            <span className="icon" role="img" aria-label="Generate New Data">🧬</span>
            <span className="label">Generate</span>
          </button>
          <button className="btn hero-action" onClick={() => navigate('config')}>
            <span className="icon" role="img" aria-label="Configuration">⚙️</span>
            <span className="label">Config</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default HeroLanding;
