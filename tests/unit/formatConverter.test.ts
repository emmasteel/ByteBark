import { FormatConverter, ExportData } from '../../src/server/services/formatConverter';
import sampleData from '../fixtures/sampleData.json';

describe('FormatConverter', () => {
  const mockExportData: ExportData = {
    data: sampleData.sampleEmployeeData,
    metadata: sampleData.sampleMetadata
  };

  describe('toJSON', () => {
    it('should convert data to properly formatted JSON', () => {
      const result = FormatConverter.toJSON(mockExportData);
      const parsed = JSON.parse(result);
      
      expect(parsed.data).toEqual(sampleData.sampleEmployeeData);
      expect(parsed.metadata).toEqual(sampleData.sampleMetadata);
      expect(result).toContain('  '); // Should be pretty-printed with spaces
    });
  });

  describe('toCSV', () => {
    it('should convert data to CSV format with headers', () => {
      const result = FormatConverter.toCSV(mockExportData);
      const lines = result.split('\n');
      
      // Should have header row + data rows
      expect(lines.length).toBe(3); // header + 2 data rows
      
      // Check headers are present
      expect(lines[0]).toContain('"id"');
      expect(lines[0]).toContain('"name"');
      expect(lines[0]).toContain('"department"');
      
      // Check data is present
      expect(lines[1]).toContain('"John Smith"');
      expect(lines[2]).toContain('"Sarah Johnson"');
    });

    it('should handle empty data array', () => {
      const emptyData: ExportData = {
        data: [],
        metadata: sampleData.sampleMetadata
      };
      
      const result = FormatConverter.toCSV(emptyData);
      expect(result).toBe('No data available');
    });

    it('should escape quotes in CSV data', () => {
      const dataWithQuotes: ExportData = {
        data: [{ name: 'John "Johnny" Smith', title: 'Senior "Expert" Developer' }],
        metadata: sampleData.sampleMetadata
      };
      
      const result = FormatConverter.toCSV(dataWithQuotes);
      expect(result).toContain('"John ""Johnny"" Smith"');
      expect(result).toContain('"Senior ""Expert"" Developer"');
    });
  });

  describe('toXML', () => {
    it('should convert data to valid XML format', () => {
      const result = FormatConverter.toXML(mockExportData);
      
      // Check XML structure
      expect(result).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?\>/);
      expect(result).toContain('<data>');
      expect(result).toContain('</data>');
      expect(result).toContain('<metadata>');
      expect(result).toContain('<items>');
      
      // Check metadata
      expect(result).toContain('<prompt>Generate sample employee data</prompt>');
      expect(result).toContain('<count>2</count>');
      
      // Check data items
      expect(result).toContain('<name>John Smith</name>');
      expect(result).toContain('<department>Engineering</department>');
    });

    it('should escape XML special characters', () => {
      const dataWithSpecialChars: ExportData = {
        data: [{ name: 'John & Jane', description: '<script>alert("test")</script>' }],
        metadata: sampleData.sampleMetadata
      };
      
      const result = FormatConverter.toXML(dataWithSpecialChars);
      expect(result).toContain('John &amp; Jane');
      expect(result).toContain('&lt;script&gt;alert(&quot;test&quot;)&lt;/script&gt;');
    });
  });

  describe('toFixedWidth', () => {
    it('should convert data to fixed-width format', () => {
      const result = FormatConverter.toFixedWidth(mockExportData);
      const lines = result.split('\n');
      
      // Should have header, separator, and data rows
      expect(lines.length).toBeGreaterThan(3);
      
      // Check for headers and separator
      expect(lines[0]).toContain('id');
      expect(lines[0]).toContain('name');
      expect(lines[1]).toContain('---'); // separator line
      
      // Check data alignment
      expect(lines[2]).toContain('John Smith');
      expect(lines[3]).toContain('Sarah Johnson');
    });

    it('should handle empty data', () => {
      const emptyData: ExportData = {
        data: [],
        metadata: sampleData.sampleMetadata
      };
      
      const result = FormatConverter.toFixedWidth(emptyData);
      expect(result).toBe('No data available');
    });
  });

  describe('getMimeType', () => {
    it('should return correct MIME types', () => {
      expect(FormatConverter.getMimeType('json')).toBe('application/json');
      expect(FormatConverter.getMimeType('csv')).toBe('text/csv');
      expect(FormatConverter.getMimeType('xml')).toBe('application/xml');
      expect(FormatConverter.getMimeType('fixed-width')).toBe('text/plain');
    });
  });

  describe('getFileExtension', () => {
    it('should return correct file extensions', () => {
      expect(FormatConverter.getFileExtension('json')).toBe('json');
      expect(FormatConverter.getFileExtension('csv')).toBe('csv');
      expect(FormatConverter.getFileExtension('xml')).toBe('xml');
      expect(FormatConverter.getFileExtension('fixed-width')).toBe('txt');
    });
  });

  describe('convert', () => {
    it('should delegate to appropriate format converter', () => {
      const jsonResult = FormatConverter.convert(mockExportData, 'json');
      expect(jsonResult).toContain('"data":');
      
      const csvResult = FormatConverter.convert(mockExportData, 'csv');
      expect(csvResult).toContain('"id","name"');
      
      const xmlResult = FormatConverter.convert(mockExportData, 'xml');
      expect(xmlResult).toContain('<?xml');
      
      const fixedWidthResult = FormatConverter.convert(mockExportData, 'fixed-width');
      expect(fixedWidthResult).toContain('id');
    });

    it('should throw error for unsupported format', () => {
      expect(() => {
        FormatConverter.convert(mockExportData, 'unsupported' as any);
      }).toThrow('Unsupported format: unsupported');
    });
  });
});