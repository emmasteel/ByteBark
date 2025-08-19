/**
 * React Cleanup Integration Tests
 * 
 * Tests to validate that the cleanup of orphaned files after React refactor
 * maintains proper functionality and build process.
 */

import { describe, test, expect, beforeAll } from '@jest/globals';
import * as path from 'path';
import * as fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

describe('React Cleanup Validation', () => {
  const projectRoot = path.resolve(__dirname, '../../');
  
  describe('Current File Structure', () => {
    test('should have React entry point index.html', () => {
      const reactIndexPath = path.join(projectRoot, 'src/client/index.html');
      expect(fs.existsSync(reactIndexPath)).toBe(true);
      
      const content = fs.readFileSync(reactIndexPath, 'utf8');
      expect(content).toContain('<div id="root"></div>');
      expect(content).toContain('src="/src/main.tsx"');
      expect(content.length).toBeLessThan(500); // Should be small React template
    });

    test('should NOT have legacy vanilla JS index.html (successfully removed)', () => {
      const legacyIndexPath = path.join(projectRoot, 'src/client/public/index.html');
      expect(fs.existsSync(legacyIndexPath)).toBe(false);
    });

    test('should have React CSS files', () => {
      const reactCssPath = path.join(projectRoot, 'src/client/css');
      expect(fs.existsSync(reactCssPath)).toBe(true);
      expect(fs.existsSync(path.join(reactCssPath, 'main.css'))).toBe(true);
    });

    test('should NOT have duplicate CSS files in public (successfully removed)', () => {
      const legacyCssPath = path.join(projectRoot, 'src/client/public/css');
      expect(fs.existsSync(legacyCssPath)).toBe(false);
      
      // Verify the entire public directory is gone
      const publicPath = path.join(projectRoot, 'src/client/public');
      expect(fs.existsSync(publicPath)).toBe(false);
    });
  });

  describe('Build Process Validation', () => {
    test('should build successfully with current structure', async () => {
      try {
        const { stdout, stderr } = await execPromise('npm run build', { cwd: projectRoot });
        expect(stderr).not.toContain('ERROR');
        expect(stdout).toContain('built in');
      } catch (error) {
        throw new Error(`Build failed: ${error}`);
      }
    });

    test('should create correct output structure', () => {
      const distPublicPath = path.join(projectRoot, 'dist/public');
      expect(fs.existsSync(distPublicPath)).toBe(true);
      
      // Should have built React index.html
      const builtIndexPath = path.join(distPublicPath, 'index.html');
      expect(fs.existsSync(builtIndexPath)).toBe(true);
      
      const content = fs.readFileSync(builtIndexPath, 'utf8');
      expect(content).toContain('<div id="root"></div>');
      expect(content).toContain('/assets/'); // Vite assets
      expect(content.length).toBeLessThan(1000); // Should be small built React template
      
      // Should have CSS assets
      expect(fs.existsSync(path.join(distPublicPath, 'css'))).toBe(true);
      expect(fs.existsSync(path.join(distPublicPath, 'assets'))).toBe(true);
    });
  });

  describe('Server Configuration', () => {
    test('should serve the correct index.html in development', () => {
      const serverPath = path.join(projectRoot, 'src/server/server.ts');
      const serverContent = fs.readFileSync(serverPath, 'utf8');
      
      // Check that server references the React index.html
      expect(serverContent).toContain('../client/public', 'index.html');
      expect(serverContent).toContain('dist/public', 'index.html');
    });
  });

  describe('Documentation Validation', () => {
    test('should have React architecture documentation', () => {
      const reactArchPath = path.join(projectRoot, 'docs/REACT_ARCHITECTURE.md');
      expect(fs.existsSync(reactArchPath)).toBe(true);
      
      const content = fs.readFileSync(reactArchPath, 'utf8');
      expect(content).toContain('React.js application');
      expect(content).toContain('src/client/src/');
    });

    test('should have development documentation', () => {
      const devDocsPath = path.join(projectRoot, 'docs/DEVELOPMENT.md');
      expect(fs.existsSync(devDocsPath)).toBe(true);
      
      const content = fs.readFileSync(devDocsPath, 'utf8');
      expect(content).toContain('npm run dev');
      expect(content).toContain('npm run build');
    });
  });
});