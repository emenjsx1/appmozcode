import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

describe('iOS CI/CD Build Configuration', () => {
  const workflowPath = join(process.cwd(), '.github/workflows/ios-build.yml');
  const exportOptionsPath = join(process.cwd(), 'ios/App/exportOptions.plist');
  const infoPlistPath = join(process.cwd(), 'ios/App/App/Info.plist');

  it('should have iOS build workflow file', () => {
    expect(existsSync(workflowPath)).toBe(true);
  });

  it('should have valid iOS workflow configuration', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    // Check for required workflow triggers
    expect(workflowContent).toContain('on:');
    expect(workflowContent).toContain('push:');
    expect(workflowContent).toContain('pull_request:');
    expect(workflowContent).toContain('workflow_dispatch:');
    
    // Check for required branches
    expect(workflowContent).toContain('- main');
    expect(workflowContent).toContain('- develop');
  });

  it('should configure Node.js setup', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('setup-node@v4');
    expect(workflowContent).toContain("node-version: '20'");
    expect(workflowContent).toContain("cache: 'npm'");
  });

  it('should build web app before iOS build', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('npm run build');
    expect(workflowContent).toContain('npx cap sync ios');
  });

  it('should configure code signing', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    // Check for certificate setup
    expect(workflowContent).toContain('APPLE_CERTIFICATES_P12');
    expect(workflowContent).toContain('APPLE_CERTIFICATES_PASSWORD');
    expect(workflowContent).toContain('APPLE_PROVISIONING_PROFILE');
    
    // Check for keychain creation
    expect(workflowContent).toContain('security create-keychain');
    expect(workflowContent).toContain('security import certificate.p12');
  });

  it('should build and archive iOS app', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('xcodebuild -workspace App.xcworkspace');
    expect(workflowContent).toContain('-scheme App');
    expect(workflowContent).toContain('-configuration Release');
    expect(workflowContent).toContain('archive');
  });

  it('should export IPA', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('xcodebuild -exportArchive');
    expect(workflowContent).toContain('-exportOptionsPlist exportOptions.plist');
  });

  it('should upload to TestFlight', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('xcrun altool --upload-app');
    expect(workflowContent).toContain('APPLE_ID');
    expect(workflowContent).toContain('APPLE_APP_SPECIFIC_PASSWORD');
  });

  it('should upload IPA as artifact', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('upload-artifact@v4');
    expect(workflowContent).toContain('name: ios-app');
    expect(workflowContent).toContain('ios/App/build/*.ipa');
  });

  it('should cleanup keychain after build', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('if: always()');
    expect(workflowContent).toContain('security delete-keychain build.keychain');
    expect(workflowContent).toContain('rm -f certificate.p12');
  });

  it('should have exportOptions.plist file', () => {
    expect(existsSync(exportOptionsPath)).toBe(true);
  });

  it('should have valid exportOptions.plist configuration', () => {
    const exportOptions = readFileSync(exportOptionsPath, 'utf-8');
    
    expect(exportOptions).toContain('<key>method</key>');
    expect(exportOptions).toContain('<string>app-store</string>');
    expect(exportOptions).toContain('<key>teamID</key>');
    expect(exportOptions).toContain('<key>signingStyle</key>');
    expect(exportOptions).toContain('<string>manual</string>');
  });

  it('should have Info.plist with required configurations', () => {
    expect(existsSync(infoPlistPath)).toBe(true);
    
    const infoPlist = readFileSync(infoPlistPath, 'utf-8');
    
    // Check for bundle identifier
    expect(infoPlist).toContain('CFBundleIdentifier');
    expect(infoPlist).toContain('space.mozcodes.app');
    
    // Check for version info
    expect(infoPlist).toContain('CFBundleShortVersionString');
    expect(infoPlist).toContain('CFBundleVersion');
  });

  it('should use environment variables for secrets', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    // Ensure secrets are referenced, not hardcoded
    expect(workflowContent).toContain('secrets.APPLE_ID');
    expect(workflowContent).toContain('secrets.APPLE_APP_SPECIFIC_PASSWORD');
    expect(workflowContent).toContain('secrets.APPLE_TEAM_ID');
    expect(workflowContent).toContain('secrets.APPLE_CERTIFICATES_P12');
    expect(workflowContent).toContain('secrets.KEYCHAIN_PASSWORD');
    
    // Ensure no hardcoded credentials
    expect(workflowContent).not.toMatch(/password:\s*["'][^$]/i);
    expect(workflowContent).not.toMatch(/team-id:\s*["'][A-Z0-9]{10}["']/);
  });

  it('should run on macOS runner', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('runs-on: macos-latest');
  });

  it('should only upload to TestFlight on main branch or manual trigger', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain("if: github.ref == 'refs/heads/main' || github.event.inputs.environment == 'testflight'");
  });
});
