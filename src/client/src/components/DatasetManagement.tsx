import React, { useState } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { apiService } from '../services/api';
import ErrorDisplay from './ErrorDisplay';

const DATASETS_PER_PAGE = 10;

const DatasetManagement: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [isLoadingDatasets, setIsLoadingDatasets] = useState(false);
  const [hasAttemptedLoad, setHasAttemptedLoad] = useState(false);

  const handleLoadDatasets = async () => {
    setIsLoadingDatasets(true);
    dispatch({ type: 'SET_ERROR', payload: { type: 'dataset', error: null } });

    try {
      const response = await apiService.getDatasets(100); // Server allows up to 100
      // Normalize server shape ({ id, metadata, dataCount }) to client UI shape
      const normalized = response.datasets.map((d: any) => ({
        id: d.id,
        prompt: d.metadata?.prompt ?? '',
        count: typeof d.dataCount === 'number' ? d.dataCount : (d.metadata?.count ?? 0),
        createdAt: d.metadata?.savedAt ?? d.metadata?.generatedAt ?? new Date().toISOString(),
        data: [] as any[],
      }));
      dispatch({ type: 'SET_DATASETS', payload: normalized });
  // Reset pagination when loading new list
  dispatch({ type: 'SET_CURRENT_PAGE', payload: 1 });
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
  setHasAttemptedLoad(true);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_SEARCH_TERM', payload: e.target.value });
  };

  const handleDatasetSelect = async (datasetId: string) => {
    try {
      const dataset: any = await apiService.getDataset(datasetId);
      const normalizedSelected = {
        id: dataset.id,
        prompt: dataset.metadata?.prompt ?? '',
        count: dataset.metadata?.count ?? (Array.isArray(dataset.data) ? dataset.data.length : 0),
        createdAt: dataset.metadata?.savedAt ?? dataset.metadata?.generatedAt ?? new Date().toISOString(),
        data: Array.isArray(dataset.data) ? dataset.data : [],
      };
      dispatch({ type: 'SET_SELECTED_DATASET', payload: normalizedSelected });
      
      // Convert dataset to the expected format for currentData
      const currentData = {
        data: Array.isArray(dataset.data) ? dataset.data : [],
        metadata: {
          prompt: dataset.metadata?.prompt ?? '',
          count: dataset.metadata?.count ?? (Array.isArray(dataset.data) ? dataset.data.length : 0),
          generatedAt: dataset.metadata?.savedAt ?? dataset.metadata?.generatedAt ?? new Date().toISOString(),
          source: 'Cosmos DB',
          model: dataset.metadata?.model,
          modelVersion: dataset.metadata?.modelVersion,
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

  const handleLoadMore = () => {
    const totalPages = Math.ceil(state.filteredDatasets.length / DATASETS_PER_PAGE);
    if (state.currentPage < totalPages) {
      dispatch({ type: 'SET_CURRENT_PAGE', payload: state.currentPage + 1 });
    }
  };

  // Calculate pagination
  // Cumulative pagination for simple "Load more"
  const endIndex = state.currentPage * DATASETS_PER_PAGE;
  const currentDatasets = state.filteredDatasets.slice(0, endIndex);
  const totalPages = Math.ceil(state.filteredDatasets.length / DATASETS_PER_PAGE);
  const hasMore = state.currentPage < totalPages;

  return (
    <div className="dataset-management-section">
      <div className="panel-header">
        <h2 className="glow-header panel-title">🗃️ Load Saved Data</h2>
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
          
          {hasAttemptedLoad && (
            <div className={`dataset-selector-wrapper show`}>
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
              
              <div className={`dataset-list ${isLoadingDatasets ? 'loading' : (state.filteredDatasets.length === 0 ? 'empty' : '')}`}>
                {isLoadingDatasets && (
                  <>
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div className="skeleton-item" key={idx}>
                        <div className="skeleton-line skeleton-title"></div>
                        <div className="skeleton-meta" style={{ marginTop: '10px' }}>
                          <div className="skeleton-line skeleton-chip"></div>
                          <div className="skeleton-line skeleton-date"></div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
                {!isLoadingDatasets && state.filteredDatasets.length === 0 && (
                  <div>
                    <div className="empty-icon">🗃️</div>
                    <div>No datasets found</div>
                    <div style={{ fontSize: '.85rem', opacity: .8 }}>Try clearing the search filter.</div>
                  </div>
                )}
                {!isLoadingDatasets && currentDatasets.map((dataset) => (
                  <div
                    key={dataset.id}
                    className={`dataset-item ${state.selectedDataset?.id === dataset.id ? 'selected' : ''}`}
                    onClick={() => handleDatasetSelect(dataset.id)}
                  >
                    <div className="dataset-item-header">
                      <div className="dataset-item-title">{dataset.prompt || '(no prompt)'}</div>
                      <div className="dataset-item-date">{new Date(dataset.createdAt).toLocaleDateString()}</div>
                    </div>
                    <div className="dataset-item-meta">
                      <div className="dataset-item-count">{dataset.count} items</div>
                    </div>
                  </div>
                ))}
              </div>
              
              {hasMore && (
                <div className="dataset-pagination">
                  <button className="btn pagination-btn load-more-btn" onClick={handleLoadMore}>
                    Load more
                  </button>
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