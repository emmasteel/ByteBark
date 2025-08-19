import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { apiService } from '../services/api';
import { ExportFormat } from '../types';

const exportFormats: ExportFormat[] = [
  { id: 'json', label: 'JSON' },
  { id: 'csv', label: 'CSV' },
  { id: 'xml', label: 'XML' },
  { id: 'fixed-width', label: 'Fixed-Width' },
];

interface ExportOptionsProps {
  onPreviewUpdate: (format: ExportFormat['id']) => void;
}

const ExportOptions: React.FC<ExportOptionsProps> = ({ onPreviewUpdate }) => {
  const { state, dispatch } = useAppContext();
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    onPreviewUpdate(state.selectedExportFormat);
  }, [state.selectedExportFormat, onPreviewUpdate]);

  const handleFormatSelect = (formatId: ExportFormat['id']) => {
    dispatch({ type: 'SET_EXPORT_FORMAT', payload: formatId });
  };

  const handleKeyDown = (e: React.KeyboardEvent, formatId: ExportFormat['id']) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleFormatSelect(formatId);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const currentIndex = exportFormats.findIndex(f => f.id === state.selectedExportFormat);
      const nextIndex = (currentIndex + 1) % exportFormats.length;
      handleFormatSelect(exportFormats[nextIndex].id);
      (e.target as HTMLElement).focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const currentIndex = exportFormats.findIndex(f => f.id === state.selectedExportFormat);
      const prevIndex = (currentIndex - 1 + exportFormats.length) % exportFormats.length;
      handleFormatSelect(exportFormats[prevIndex].id);
      (e.target as HTMLElement).focus();
    }
  };

  const handleDownload = async () => {
    if (!state.currentData) return;

    setIsExporting(true);
    dispatch({ type: 'SET_ERROR', payload: { type: 'export', error: null } });

    try {
      const response = await apiService.exportData(
        state.currentData.data,
        state.currentData.metadata,
        state.selectedExportFormat
      );

      // Create download
      const blob = new Blob([response.content], { type: response.mimeType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to export data';
      dispatch({
        type: 'SET_ERROR',
        payload: {
          type: 'export',
          error: { message: errorMessage }
        }
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToCosmosDb = async () => {
    if (!state.currentData) return;

    setIsExporting(true);
    dispatch({ type: 'SET_ERROR', payload: { type: 'export', error: null } });

    try {
      await apiService.saveToCosmosDb(state.currentData.data, state.currentData.metadata);
      // Could add success feedback here
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save to Cosmos DB';
      dispatch({
        type: 'SET_ERROR',
        payload: {
          type: 'export',
          error: { message: errorMessage }
        }
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="export-options">
      <h4 className="glow-sub">🐾 Export Options</h4>
      
      <div className="format-selection">
        <div className="chip-group" role="radiogroup" aria-label="Export format">
          {exportFormats.map((format) => (
            <div
              key={format.id}
              className="chip"
              role="radio"
              aria-checked={state.selectedExportFormat === format.id}
              tabIndex={state.selectedExportFormat === format.id ? 0 : -1}
              data-format={format.id}
              onClick={() => handleFormatSelect(format.id)}
              onKeyDown={(e) => handleKeyDown(e, format.id)}
            >
              {format.label}
            </div>
          ))}
        </div>
      </div>
      
      <div className="export-buttons">
        <button
          className="btn export-button"
          onClick={handleDownload}
          disabled={isExporting}
        >
          📥 Download Selected Format
        </button>
        <button
          className="btn export-button"
          onClick={onPreviewUpdate.bind(null, state.selectedExportFormat)}
        >
          👀 Preview
        </button>
        <button
          className="btn export-button cosmos-save-button"
          onClick={handleSaveToCosmosDb}
          disabled={isExporting}
        >
          🐺 Save to Azure Cosmos DB
        </button>
      </div>
      
      {state.errors.export && (
        <div className="export-error-message show">
          <h4>❌ Export Error</h4>
          <p>{state.errors.export.message}</p>
        </div>
      )}
    </div>
  );
};

export default ExportOptions;