import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { apiService } from '../services/api';
import ErrorDisplay from './ErrorDisplay';

const DATASETS_PER_PAGE = 10;

interface DatasetManagementProps {
  startExpanded?: boolean;
}

const DatasetManagement: React.FC<DatasetManagementProps> = ({ startExpanded }) => {
  const { state, dispatch } = useAppContext();
  const [isCollapsed, setIsCollapsed] = useState(startExpanded ? false : true);
  const [isLoadingDatasets, setIsLoadingDatasets] = useState(false);

  const handleToggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const handleLoadDatasets = async () => {
    setIsLoadingDatasets(true);
    dispatch({ type: 'SET_ERROR', payload: { type: 'dataset', error: null } });

    try {
      const response = await apiService.getDatasets(1000); // Load up to 1000 datasets
      dispatch({ type: 'SET_DATASETS', payload: response.datasets });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load datasets';
      dispatch({
        type: 'SET_ERROR',
        payload: {
          type: 'dataset',
          error: { message: errorMessage }
        }
      });
    } finally {
      setIsLoadingDatasets(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_SEARCH_TERM', payload: e.target.value });
  };

  const handleDatasetSelect = async (datasetId: string) => {
    try {
      const dataset = await apiService.getDataset(datasetId);
      dispatch({ type: 'SET_SELECTED_DATASET', payload: dataset });
      
      // Convert dataset to the expected format for currentData
      const currentData = {
        data: dataset.data,
        metadata: {
          prompt: dataset.prompt,
          count: dataset.count,
          generatedAt: dataset.createdAt,
          source: 'Cosmos DB'
        }
      };
      dispatch({ type: 'SET_CURRENT_DATA', payload: currentData });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load dataset';
      dispatch({
        type: 'SET_ERROR',
        payload: {
          type: 'dataset',
          error: { message: errorMessage }
        }
      });
    }
  };

  const handlePageChange = (page: number) => {
    dispatch({ type: 'SET_CURRENT_PAGE', payload: page });
  };

  // Calculate pagination
  const startIndex = (state.currentPage - 1) * DATASETS_PER_PAGE;
  const endIndex = startIndex + DATASETS_PER_PAGE;
  const currentDatasets = state.filteredDatasets.slice(startIndex, endIndex);
  const totalPages = Math.ceil(state.filteredDatasets.length / DATASETS_PER_PAGE);

  return (
    <div className={`dataset-management-section ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="section-header" onClick={handleToggleCollapse}>
        <h2 className="glow-header">🗃️ Load Saved Data</h2>
        <span className="arrow">{isCollapsed ? '▼' : '▲'}</span>
      </div>
      
      <div className="section-body">
        <p className="description">
          Load and work with previously saved datasets from your Cosmos DB.
        </p>
        
        <div className="dataset-controls">
          <button
            className="btn view-saved-datasets-btn btn-center"
            onClick={handleLoadDatasets}
            disabled={isLoadingDatasets}
          >
            {isLoadingDatasets ? 'Loading...' : 'View Saved Datasets'}
          </button>
          
          {state.datasets.length > 0 && (
            <div className="dataset-selector-wrapper">
              <div className="dataset-search">
                <input
                  type="text"
                  placeholder="Search datasets..."
                  value={state.searchTerm}
                  onChange={handleSearchChange}
                />
                <span className="dataset-count">
                  {state.filteredDatasets.length} dataset{state.filteredDatasets.length !== 1 ? 's' : ''}
                </span>
              </div>
              
              <div className="dataset-list">
                {currentDatasets.map((dataset) => (
                  <div
                    key={dataset.id}
                    className={`dataset-item ${state.selectedDataset?.id === dataset.id ? 'selected' : ''}`}
                    onClick={() => handleDatasetSelect(dataset.id)}
                  >
                    <div className="dataset-prompt">{dataset.prompt}</div>
                    <div className="dataset-meta">
                      {dataset.count} items • {new Date(dataset.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
              
              {totalPages > 1 && (
                <div className="dataset-pagination">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      className={`pagination-btn ${page === state.currentPage ? 'active' : ''}`}
                      onClick={() => handlePageChange(page)}
                    >
                      {page}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        
        <ErrorDisplay
          error={state.errors.dataset}
          onClose={() => dispatch({ type: 'SET_ERROR', payload: { type: 'dataset', error: null } })}
          className="dataset-error-message"
        />
      </div>
    </div>
  );
};

export default DatasetManagement;