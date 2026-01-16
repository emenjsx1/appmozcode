import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

describe('CI/CD General Configuration', () => {
  const gitignorePath = join(process.cwd(), '.gitignore');
  const packageJsonPath = join(process.cwd(), 'package.json');

  it('should have .gitignore configured to exclude sensitive files', () => {
    expect(existsSync(gitignorePath)).toBe(true);
    
    const gitignore = readFileSync(gitignorePath, 'utf-8');
    
    // Android signing files
    expect(gitignore).toContain('*.keystore');
    expect(gitignore).toContain('*.jks');
    expect(gitignore).toContain('key.properties');
    
    // iOS signing files
    expect(gitignore).toContain('*.p12');
    expect(gitignore).toContain('*.mobileprovision');
    expect(gitignore).toContain('*.cer');
    
    // Environment files
    expect(gitignore).toContain('.env');
    expect(gitignore).toContain('.env.local');
  });

  it('should have mobile build scripts in package.json', () => {
    expect(existsSync(packageJsonPath)).toBe(true);
    
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
    
    expect(packageJson.scripts).toHaveProperty('mobile:sync');
    expect(packageJson.scripts).toHaveProperty('mobile:build');
    expect(packageJson.scripts).toHaveProperty('build');
    
    expect(packageJson.scripts['mobile:sync']).toContain('cap sync');
    expect(packageJson.scripts['mobile:build']).toContain('npm run build');
    expect(packageJson.scripts['mobile:build']).toContain('cap sync');
  });

  it('should have Capacitor dependencies', () => {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
    
    expect(packageJson.dependencies).toHaveProperty('@capacitor/core');
    expect(packageJson.dependencies).toHaveProperty('@capacitor/cli');
    expect(packageJson.dependencies).toHaveProperty('@capacitor/ios');
    expect(packageJson.dependencies).toHaveProperty('@capacitor/android');
  });

  it('should have CI/CD setup documentation', () => {
    const iosSetupPath = join(process.cwd(), 'ios/App/CI_CD_SETUP.md');
    const androidSetupPath = join(process.cwd(), 'android/CI_CD_SETUP.md');
    
    expect(existsSync(iosSetupPath)).toBe(true);
    expect(existsSync(androidSetupPath)).toBe(true);
  });

  it('should have iOS CI/CD documentation with required sections', () => {
    const iosSetupPath = join(process.cwd(), 'ios/App/CI_CD_SETUP.md');
    const iosSetup = readFileSync(iosSetupPath, 'utf-8');
    
    expect(iosSetup).toContain('# iOS CI/CD Setup Guide');
    expect(iosSetup).toContain('## Prerequisites');
    expect(iosSetup).toContain('## Required GitHub Secrets');
    expect(iosSetup).toContain('APPLE_ID');
    expect(iosSetup).toContain('APPLE_CERTIFICATES_P12');
    expect(iosSetup).toContain('## Setup Steps');
    expect(iosSetup).toContain('## Troubleshooting');
  });

  it('should have Android CI/CD documentation with required sections', () => {
    const androidSetupPath = join(process.cwd(), 'android/CI_CD_SETUP.md');
    const androidSetup = readFileSync(androidSetupPath, 'utf-8');
    
    expect(androidSetup).toContain('# Android CI/CD Setup Guide');
    expect(androidSetup).toContain('## Prerequisites');
    expect(androidSetup).toContain('## Required GitHub Secrets');
    expect(androidSetup).toContain('ANDROID_KEYSTORE_BASE64');
    expect(androidSetup).toContain('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON');
    expect(androidSetup).toContain('## Setup Steps');
    expect(androidSetup).toContain('## Troubleshooting');
  });

  it('should have workflows directory structure', () => {
    const workflowsDir = join(process.cwd(), '.github/workflows');
    expect(existsSync(workflowsDir)).toBe(true);
  });

  it('should have both iOS and Android workflow files', () => {
    const iosWorkflow = join(process.cwd(), '.github/workflows/ios-build.yml');
    const androidWorkflow = join(process.cwd(), '.github/workflows/android-build.yml');
    
    expect(existsSync(iosWorkflow)).toBe(true);
    expect(existsSync(androidWorkflow)).toBe(true);
  });

  it('should use consistent environment variable names', () => {
    const iosWorkflow = readFileSync(join(process.cwd(), '.github/workflows/ios-build.yml'), 'utf-8');
    const androidWorkflow = readFileSync(join(process.cwd(), '.github/workflows/android-build.yml'), 'utf-8');
    
    // Both should use the same Supabase env vars
    expect(iosWorkflow).toContain('VITE_SUPABASE_URL');
    expect(iosWorkflow).toContain('VITE_SUPABASE_ANON_KEY');
    expect(androidWorkflow).toContain('VITE_SUPABASE_URL');
    expect(androidWorkflow).toContain('VITE_SUPABASE_ANON_KEY');
  });

  it('should have consistent workflow structure', () => {
    const iosWorkflow = readFileSync(join(process.cwd(), '.github/workflows/ios-build.yml'), 'utf-8');
    const androidWorkflow = readFileSync(join(process.cwd(), '.github/workflows/android-build.yml'), 'utf-8');
    
    // Both should have similar structure
    const commonSteps = [
      'Checkout repository',
      'Setup Node.js',
      'Install dependencies',
      'Build web app',
    ];
    
    commonSteps.forEach(step => {
      expect(iosWorkflow).toContain(step);
      expect(androidWorkflow).toContain(step);
    });
  });

  it('should use latest GitHub Actions versions', () => {
    const iosWorkflow = readFileSync(join(process.cwd(), '.github/workflows/ios-build.yml'), 'utf-8');
    const androidWorkflow = readFileSync(join(process.cwd(), '.github/workflows/android-build.yml'), 'utf-8');
    
    // Check for v4 actions (latest stable)
    expect(iosWorkflow).toContain('checkout@v4');
    expect(iosWorkflow).toContain('setup-node@v4');
    expect(iosWorkflow).toContain('upload-artifact@v4');
    
    expect(androidWorkflow).toContain('checkout@v4');
    expect(androidWorkflow).toContain('setup-node@v4');
    expect(androidWorkflow).toContain('upload-artifact@v4');
  });

  it('should have artifact retention configured', () => {
    const iosWorkflow = readFileSync(join(process.cwd(), '.github/workflows/ios-build.yml'), 'utf-8');
    const androidWorkflow = readFileSync(join(process.cwd(), '.github/workflows/android-build.yml'), 'utf-8');
    
    expect(iosWorkflow).toContain('retention-days: 30');
    expect(androidWorkflow).toContain('retention-days: 30');
  });

  it('should support manual workflow dispatch', () => {
    const iosWorkflow = readFileSync(join(process.cwd(), '.github/workflows/ios-build.yml'), 'utf-8');
    const androidWorkflow = readFileSync(join(process.cwd(), '.github/workflows/android-build.yml'), 'utf-8');
    
    expect(iosWorkflow).toContain('workflow_dispatch:');
    expect(androidWorkflow).toContain('workflow_dispatch:');
    
    expect(iosWorkflow).toContain('environment:');
    expect(androidWorkflow).toContain('environment:');
  });
});
