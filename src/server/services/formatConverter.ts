export interface ExportData {
  data: any[];
  metadata: {
    prompt: string;
    count: number;
    generatedAt: string;
    model: string;
  };
}

export type ExportFormat = 'json' | 'csv' | 'xml' | 'fixed-width';

export class FormatConverter {
  /**
   * Convert data to JSON format (pretty printed)
   */
  static toJSON(exportData: ExportData): string {
    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Convert data to CSV format
   */
  static toCSV(exportData: ExportData): string {
    if (!exportData.data || exportData.data.length === 0) {
      return 'No data available';
    }

    // Get all unique keys from all objects to handle varying structures
    const allKeys = new Set<string>();
    exportData.data.forEach(item => {
      if (typeof item === 'object' && item !== null) {
        Object.keys(item).forEach(key => allKeys.add(key));
      }
    });

    const headers = Array.from(allKeys);
    
    // Create CSV header
    const csvHeaders = headers.map(header => `"${header.replace(/"/g, '""')}"`).join(',');
    
    // Create CSV rows
    const csvRows = exportData.data.map(item => {
      if (typeof item !== 'object' || item === null) {
        // Handle primitive values
        return `"${String(item).replace(/"/g, '""')}"`;
      }
      
      return headers.map(header => {
        const value = item[header];
        if (value === null || value === undefined) {
          return '';
        }
        // Escape quotes and wrap in quotes
        return `"${String(value).replace(/"/g, '""')}"`;
      }).join(',');
    });

    return [csvHeaders, ...csvRows].join('\n');
  }

  /**
   * Convert data to XML format
   */
  static toXML(exportData: ExportData): string {
    const escapeXML = (str: string): string => {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    };

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<data>\n';
    
    // Add metadata
    xml += '  <metadata>\n';
    xml += `    <prompt>${escapeXML(exportData.metadata.prompt)}</prompt>\n`;
    xml += `    <count>${exportData.metadata.count}</count>\n`;
    xml += `    <generatedAt>${escapeXML(exportData.metadata.generatedAt)}</generatedAt>\n`;
    xml += `    <model>${escapeXML(exportData.metadata.model)}</model>\n`;
    xml += '  </metadata>\n';
    
    // Add data items
    xml += '  <items>\n';
    exportData.data.forEach((item, index) => {
      xml += `    <item id="${index + 1}">\n`;
      
      if (typeof item === 'object' && item !== null) {
        Object.entries(item).forEach(([key, value]) => {
          const sanitizedKey = key.replace(/[^a-zA-Z0-9_]/g, '_');
          if (value === null || value === undefined) {
            xml += `      <${sanitizedKey}></${sanitizedKey}>\n`;
          } else {
            xml += `      <${sanitizedKey}>${escapeXML(String(value))}</${sanitizedKey}>\n`;
          }
        });
      } else {
        xml += `      <value>${escapeXML(String(item))}</value>\n`;
      }
      
      xml += '    </item>\n';
    });
    xml += '  </items>\n';
    xml += '</data>';

    return xml;
  }

  /**
   * Convert data to fixed-width format
   */
  static toFixedWidth(exportData: ExportData): string {
    if (!exportData.data || exportData.data.length === 0) {
      return 'No data available';
    }

    // Get all unique keys and determine column widths
    const allKeys = new Set<string>();
    exportData.data.forEach(item => {
      if (typeof item === 'object' && item !== null) {
        Object.keys(item).forEach(key => allKeys.add(key));
      }
    });

    const headers = Array.from(allKeys);
    
    // Calculate maximum width for each column
    const columnWidths: { [key: string]: number } = {};
    headers.forEach(header => {
      columnWidths[header] = Math.max(
        header.length,
        ...exportData.data.map(item => {
          if (typeof item === 'object' && item !== null) {
            const value = item[header];
            return value ? String(value).length : 0;
          }
          return 0;
        })
      );
      // Minimum width of 10, maximum of 50 for readability
      columnWidths[header] = Math.min(Math.max(columnWidths[header], 10), 50);
    });

    const padString = (str: string, width: number): string => {
      const truncated = str.length > width ? str.substring(0, width - 3) + '...' : str;
      return truncated.padEnd(width);
    };

    let result = '';
    
    // Add header
    result += headers.map(header => padString(header, columnWidths[header])).join(' | ') + '\n';
    
    // Add separator line
    result += headers.map(header => '-'.repeat(columnWidths[header])).join('-+-') + '\n';
    
    // Add data rows
    exportData.data.forEach(item => {
      if (typeof item === 'object' && item !== null) {
        result += headers.map(header => {
          const value = item[header];
          const strValue = value === null || value === undefined ? '' : String(value);
          return padString(strValue, columnWidths[header]);
        }).join(' | ') + '\n';
      } else {
        // Handle primitive values
        result += padString(String(item), Math.max(...Object.values(columnWidths))) + '\n';
      }
    });

    return result;
  }

  /**
   * Get the appropriate MIME type for the format
   */
  static getMimeType(format: ExportFormat): string {
    switch (format) {
      case 'json':
        return 'application/json';
      case 'csv':
        return 'text/csv';
      case 'xml':
        return 'application/xml';
      case 'fixed-width':
        return 'text/plain';
      default:
        return 'text/plain';
    }
  }

  /**
   * Get the appropriate file extension for the format
   */
  static getFileExtension(format: ExportFormat): string {
    switch (format) {
      case 'json':
        return 'json';
      case 'csv':
        return 'csv';
      case 'xml':
        return 'xml';
      case 'fixed-width':
        return 'txt';
      default:
        return 'txt';
    }
  }

  /**
   * Convert data to the specified format
   */
  static convert(exportData: ExportData, format: ExportFormat): string {
    switch (format) {
      case 'json':
        return FormatConverter.toJSON(exportData);
      case 'csv':
        return FormatConverter.toCSV(exportData);
      case 'xml':
        return FormatConverter.toXML(exportData);
      case 'fixed-width':
        return FormatConverter.toFixedWidth(exportData);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }
}