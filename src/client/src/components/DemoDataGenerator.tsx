import React, { useState } from 'react';
import { apiService } from '../services/api';
import { DemoDataResponse } from '../types/api';
import './DemoDataGenerator.css';

const DemoDataGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [count, setCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<DemoDataResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    if (count < 1 || count > 100) {
      setError('Count must be between 1 and 100');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await apiService.generateDemoData({ prompt, count });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="demo-data-generator">
      <div className="generator-form">
        <h2>🐺 Demo Data Generator</h2>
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
              disabled={isLoading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="count">
              Number of items (1-100)
            </label>
            <input
              type="number"
              id="count"
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value) || 1)}
              min="1"
              max="100"
              disabled={isLoading}
              required
            />
          </div>

          <button 
            type="submit" 
            className="generate-button"
            disabled={isLoading || !prompt.trim()}
          >
            {isLoading ? 'Generating...' : 'Generate Demo Data'}
          </button>
        </form>
      </div>

      {error && (
        <div className="error-message">
          <h3>❌ Error</h3>
          <p>{error}</p>
        </div>
      )}

      {result && (
        <div className="result-section">
          <h3>✅ Generated Demo Data</h3>
          <div className="metadata">
            <p><strong>Prompt:</strong> {result.metadata.prompt}</p>
            <p><strong>Count:</strong> {result.metadata.count} items</p>
            <p><strong>Generated:</strong> {new Date(result.metadata.generatedAt).toLocaleString()}</p>
            <p><strong>Model:</strong> {result.metadata.model}</p>
          </div>
          
          <div className="data-output">
            <h4>Data Output:</h4>
            <pre className="json-output">
              {JSON.stringify(result.data, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default DemoDataGenerator;