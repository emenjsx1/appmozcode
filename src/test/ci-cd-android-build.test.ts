import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

describe('Android CI/CD Build Configuration', () => {
  const workflowPath = join(process.cwd(), '.github/workflows/android-build.yml');
  const buildGradlePath = join(process.cwd(), 'android/app/build.gradle');
  const manifestPath = join(process.cwd(), 'android/app/src/main/AndroidManifest.xml');

  it('should have Android build workflow file', () => {
    expect(existsSync(workflowPath)).toBe(true);
  });

  it('should have valid Android workflow configuration', () => {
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

  it('should configure Node.js and Java setup', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('setup-node@v4');
    expect(workflowContent).toContain("node-version: '20'");
    expect(workflowContent).toContain('setup-java@v4');
    expect(workflowContent).toContain("java-version: '17'");
    expect(workflowContent).toContain("distribution: 'temurin'");
  });

  it('should build web app before Android build', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('npm run build');
    expect(workflowContent).toContain('npx cap sync android');
  });

  it('should configure Android signing', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    // Check for keystore setup
    expect(workflowContent).toContain('ANDROID_KEYSTORE_BASE64');
    expect(workflowContent).toContain('base64 --decode > android/app/mozcodes-release.keystore');
    
    // Check for key.properties creation
    expect(workflowContent).toContain('cat > android/key.properties');
    expect(workflowContent).toContain('storePassword=');
    expect(workflowContent).toContain('keyPassword=');
    expect(workflowContent).toContain('keyAlias=');
    expect(workflowContent).toContain('storeFile=mozcodes-release.keystore');
  });

  it('should build Android App Bundle (AAB)', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('./gradlew bundleRelease');
  });

  it('should build and sign Android APK', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('./gradlew assembleRelease');
    expect(workflowContent).toContain('jarsigner -verbose');
    expect(workflowContent).toContain('zipalign -v 4');
  });

  it('should upload AAB and APK as artifacts', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('upload-artifact@v4');
    expect(workflowContent).toContain('name: android-aab');
    expect(workflowContent).toContain('name: android-apk');
    expect(workflowContent).toContain('android/app/build/outputs/bundle/release/*.aab');
    expect(workflowContent).toContain('android/app/build/outputs/apk/release/app-release-signed.apk');
  });

  it('should upload to Play Console', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('upload-google-play@v1');
    expect(workflowContent).toContain('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON');
    expect(workflowContent).toContain('packageName: space.mozcodes.app');
    expect(workflowContent).toContain('track: internal');
  });

  it('should cleanup sensitive files after build', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('if: always()');
    expect(workflowContent).toContain('rm -f android/app/mozcodes-release.keystore');
    expect(workflowContent).toContain('rm -f android/key.properties');
  });

  it('should have build.gradle with signing configuration', () => {
    expect(existsSync(buildGradlePath)).toBe(true);
    
    const buildGradle = readFileSync(buildGradlePath, 'utf-8');
    
    expect(buildGradle).toContain('signingConfigs');
    expect(buildGradle).toContain('release {');
    expect(buildGradle).toContain('keyAlias');
    expect(buildGradle).toContain('keyPassword');
    expect(buildGradle).toContain('storeFile');
    expect(buildGradle).toContain('storePassword');
  });

  it('should load signing config from key.properties', () => {
    const buildGradle = readFileSync(buildGradlePath, 'utf-8');
    
    expect(buildGradle).toContain('key.properties');
    expect(buildGradle).toContain('keystoreProperties');
    expect(buildGradle).toContain('FileInputStream');
  });

  it('should apply signing config to release build', () => {
    const buildGradle = readFileSync(buildGradlePath, 'utf-8');
    
    expect(buildGradle).toContain('buildTypes');
    expect(buildGradle).toContain('release {');
    expect(buildGradle).toContain('signingConfig signingConfigs.release');
  });

  it('should have AndroidManifest.xml configured', () => {
    expect(existsSync(manifestPath)).toBe(true);
    
    const manifest = readFileSync(manifestPath, 'utf-8');
    
    // Check for required manifest elements
    expect(manifest).toContain('<manifest');
    expect(manifest).toContain('<application');
    expect(manifest).toContain('android.permission.INTERNET');
  });

  it('should use environment variables for secrets', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    // Ensure secrets are referenced, not hardcoded
    expect(workflowContent).toContain('secrets.ANDROID_KEYSTORE_BASE64');
    expect(workflowContent).toContain('secrets.ANDROID_KEYSTORE_PASSWORD');
    expect(workflowContent).toContain('secrets.ANDROID_KEY_PASSWORD');
    expect(workflowContent).toContain('secrets.ANDROID_KEY_ALIAS');
    expect(workflowContent).toContain('secrets.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON');
    
    // Ensure no hardcoded credentials
    expect(workflowContent).not.toMatch(/storePassword:\s*["'][^$]/);
    expect(workflowContent).not.toMatch(/keyPassword:\s*["'][^$]/);
  });

  it('should run on Ubuntu runner', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('runs-on: ubuntu-latest');
  });

  it('should only upload to Play Console on main branch or manual trigger', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain("if: github.ref == 'refs/heads/main' || github.event.inputs.environment == 'internal'");
  });

  it('should have release notes directory', () => {
    const releaseNotesPath = join(process.cwd(), 'android/release-notes/en-US/default.txt');
    expect(existsSync(releaseNotesPath)).toBe(true);
  });

  it('should support production deployment', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain("if: github.event.inputs.environment == 'production'");
    expect(workflowContent).toContain('track: production');
  });

  it('should grant execute permission to gradlew', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain('chmod +x android/gradlew');
  });

  it('should cache Gradle dependencies', () => {
    const workflowContent = readFileSync(workflowPath, 'utf-8');
    
    expect(workflowContent).toContain("cache: 'gradle'");
  });
});
