/**
 * Tests for Deploy-ByteBark.ps1 script authentication improvements
 * These tests validate the script structure and key authentication patterns
 */

import * as fs from 'fs';
import * as path from 'path';

describe('Deploy-ByteBark.ps1 Script Authentication', () => {
    let scriptContent: string;
    
    beforeAll(() => {
        const scriptPath = path.join(__dirname, '../../infrastructure/scripts/Deploy-ByteBark.ps1');
        scriptContent = fs.readFileSync(scriptPath, 'utf8');
    });

    describe('Microsoft Graph Authentication Improvements', () => {
        test('should have improved Ensure-GraphAccess function with retry logic', () => {
            expect(scriptContent).toContain('function Ensure-GraphAccess');
            expect(scriptContent).toContain('maxRetries = 2');
            expect(scriptContent).toContain('Authentication attempt');
            expect(scriptContent).toContain('Microsoft Graph access confirmed');
        });

        test('should have proper Graph scope URL format', () => {
            // Ensure the scope URL is correctly formatted
            expect(scriptContent).toContain('https://graph.microsoft.com/.default');
            // Ensure we don't have the double-slash issue mentioned in the error
            expect(scriptContent).not.toContain('https://graph.microsoft.com//.default');
        });

        test('should have clear manual resolution steps', () => {
            expect(scriptContent).toContain('Manual Resolution Steps');
            expect(scriptContent).toContain('Complete the interactive authentication');
            expect(scriptContent).toContain('grant consent for Microsoft Graph permissions');
            expect(scriptContent).toContain('Re-run this deployment script with --SkipLogin');
        });

        test('should have enhanced error messages for service principal', () => {
            expect(scriptContent).toContain('Application.ReadWrite.All');
            expect(scriptContent).toContain('Directory.Read.All');
            expect(scriptContent).toContain('admin consent');
        });
    });

    describe('Azure AD App Registration Improvements', () => {
        test('should have retry logic for app registration creation', () => {
            expect(scriptContent).toContain('App creation attempt');
            expect(scriptContent).toContain('maxRetries = 3');
            expect(scriptContent).toContain('Waiting 5 seconds before retry');
        });

        test('should handle existing app registration updates', () => {
            expect(scriptContent).toContain('Using existing Azure AD app registration');
            expect(scriptContent).toContain('Updating redirect URI for existing app');
        });

        test('should have comprehensive error handling', () => {
            expect(scriptContent).toContain('insufficient Microsoft Graph permissions');
            expect(scriptContent).toContain('Warning: Could not search for existing app');
            expect(scriptContent).toContain('Service principal creation failed, but this is not critical');
        });
    });

    describe('Troubleshooting Guidance', () => {
        test('should provide specific Graph authentication troubleshooting steps', () => {
            expect(scriptContent).toContain('For Microsoft Graph authentication issues');
            expect(scriptContent).toContain('grant consent when prompted in the browser');
            expect(scriptContent).toContain('Application.ReadWrite.All and Directory.Read.All permissions');
        });
    });

    describe('Script Structure Validation', () => {
        test('should maintain original script parameters', () => {
            expect(scriptContent).toContain('param(');
            expect(scriptContent).toContain('[ValidateSet("dev", "staging", "prod")]');
            expect(scriptContent).toContain('[string]$Environment = "dev"');
            expect(scriptContent).toContain('[ValidateSet("browser","sp","managed")]');
            expect(scriptContent).toContain('[string]$AuthMode = "browser"');
        });

        test('should have proper function declarations', () => {
            expect(scriptContent).toContain('function Write-ColorOutput');
            expect(scriptContent).toContain('function Get-UserInput');
            expect(scriptContent).toContain('function Select-Subscription');
            expect(scriptContent).toContain('function Invoke-AzLogin');
            expect(scriptContent).toContain('function Initialize-AzureAuthentication');
        });
    });
});