import React, { useState, useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';
import { apiService } from '../services/api';
import ExportOptions from './ExportOptions';
import { ExportFormat } from '../types';

const ResultDisplay: React.FC = () => {
  const { state } = useAppContext();
  const [previewContent, setPreviewContent] = useState('');

  const updatePreview = async (format: ExportFormat['id']) => {
    if (!state.currentData) return;

    try {
      const response = await apiService.exportData(
        state.currentData.data,
        state.currentData.metadata,
        format
      );
      // The export API returns { content, mimeType, filename }
      setPreviewContent(response.content);
    } catch (error) {
      console.error('Failed to update preview:', error);
      // For preview errors, let's generate the content directly
      try {
        let content = '';
        switch (format) {
          case 'json':
            content = JSON.stringify(state.currentData.data, null, 2);
            break;
          case 'csv':
            if (state.currentData.data.length > 0) {
              const headers = Object.keys(state.currentData.data[0]);
              content = headers.join(',') + '\n';
              content += state.currentData.data.map(row => 
                headers.map(header => `"${String(row[header] || '').replace(/"/g, '""')}"`).join(',')
              ).join('\n');
            }
            break;
          case 'xml':
            content = '<?xml version="1.0" encoding="UTF-8"?>\n<root>\n';
            content += state.currentData.data.map(item => {
              let itemXml = '  <item>\n';
              Object.entries(item).forEach(([key, value]) => {
                itemXml += `    <${key}>${String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</${key}>\n`;
              });
              itemXml += '  </item>\n';
              return itemXml;
            }).join('');
            content += '</root>';
            break;
          case 'fixed-width':
            if (state.currentData.data.length > 0) {
              const headers = Object.keys(state.currentData.data[0]);
              const maxWidths = headers.reduce((acc, header) => {
                acc[header] = Math.max(
                  header.length,
                  ...state.currentData.data.map(row => String(row[header] || '').length)
                );
                return acc;
              }, {} as Record<string, number>);
              content = headers.map(h => h.padEnd(maxWidths[h])).join(' ') + '\n';
              content += state.currentData.data.map(row =>
                headers.map(h => String(row[h] || '').padEnd(maxWidths[h])).join(' ')
              ).join('\n');
            }
            break;
        }
        setPreviewContent(content);
      } catch (fallbackError) {
        setPreviewContent('Error generating preview');
      }
    }
  };

  useEffect(() => {
    if (state.currentData) {
      updatePreview(state.selectedExportFormat);
    }
  }, [state.currentData, state.selectedExportFormat]);

  if (!state.currentData) return null;

  const { data, metadata } = state.currentData;

  return (
    <div className="result-section show">
      <h3 className="glow-header">✅ Generated Data</h3>
      
      <div className="metadata">
        <p><strong>Prompt:</strong> {metadata.prompt}</p>
        <p><strong>Count:</strong> {metadata.count} items</p>
        <p><strong>Generated:</strong> {new Date(metadata.generatedAt).toLocaleString()}</p>
        <p><strong>Source:</strong> {metadata.source}</p>
      </div>
      
      <ExportOptions onPreviewUpdate={updatePreview} />
      
      <div className="data-output">
        <h4>Data Preview:</h4>
        <div className="json-output">
          <pre>{previewContent}</pre>
        </div>
      </div>
    </div>
  );
};

export default ResultDisplay;