import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { apiService } from '../services/api';
import NumberSpinner from './NumberSpinner';

const DataGeneration: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [prompt, setPrompt] = useState('');
  const [count, setCount] = useState(5);
  const selectedModel = state.selectedModel;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      dispatch({
        type: 'SET_ERROR',
        payload: {
          type: 'general',
          error: { message: 'Please enter a prompt describing the data you need.' }
        }
      });
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: { type: 'generate', state: 'loading' } });
    dispatch({ type: 'CLEAR_ERRORS' });

    try {
      const modelParam = selectedModel === 'auto' ? undefined : selectedModel;
      const data = await apiService.generateDemoData(prompt.trim(), count, modelParam);
      dispatch({ type: 'SET_CURRENT_DATA', payload: data });
      dispatch({ type: 'SET_LOADING', payload: { type: 'generate', state: 'success' } });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate demo data. Please try again.';
      dispatch({
        type: 'SET_ERROR',
        payload: {
          type: 'general',
          error: { message: errorMessage }
        }
      });
      dispatch({ type: 'SET_LOADING', payload: { type: 'generate', state: 'error' } });
    }
  };

  const isLoading = state.loadingStates.generate === 'loading';

  return (
    <div className="generator-form">
      <div className="panel-header"><h2 className="glow-header panel-title">🧬 Generate New Data</h2></div>
      <p className="description">
        Generate realistic demo data using AI. Describe what kind of data you need and how many items you'd like.
      </p>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="prompt">
            What kind of demo data do you need?
          </label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Employee records with names, departments, and salaries"
            rows={3}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="count">
            Number of items (1-10,000)
          </label>
          <NumberSpinner
            id="count"
            value={count}
            onChange={setCount}
            min={1}
            max={10000}
            aria-label="Number of items to generate"
            required
          />
        </div>

  {/* Model selection moved to Configuration panel; uses context-selected model */}

        <button
          type="submit"
          className="btn generate-button btn-center"
          disabled={isLoading}
        >
          {isLoading ? 'Generating...' : 'Generate Data'}
        </button>
      </form>
    </div>
  );
};

export default DataGeneration;