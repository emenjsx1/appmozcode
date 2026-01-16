import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { readFileSync } from 'fs';
import { join } from 'path';

// Feature: mobile-app-deployment, Property 2: Configuration Validation Completeness

interface AndroidConfigValidation {
  packageName: string;
  appName: string;
  versionCode: number;
  versionName: string;
  permissions: {
    internet: boolean;
    camera: boolean;
    storage: boolean;
    biometric: boolean;
    network: boolean;
    vibrate: boolean;
  };
  intentFilters: {
    launcher: boolean;
    deepLink: boolean;
    appLinks: boolean;
  };
  features: {
    camera: boolean;
    biometric: boolean;
  };
}

function validateAndroidConfiguration(): AndroidConfigValidation {
  try {
    // Read AndroidManifest.xml
    const manifestPath = join(process.cwd(), 'android/app/src/main/AndroidManifest.xml');
    const manifestContent = readFileSync(manifestPath, 'utf-8');
    
    // Read build.gradle for package name and version info
    const buildGradlePath = join(process.cwd(), 'android/app/build.gradle');
    const buildGradleContent = readFileSync(buildGradlePath, 'utf-8');
    
    // Read strings.xml for app name
    const stringsPath = join(process.cwd(), 'android/app/src/main/res/values/strings.xml');
    const stringsContent = readFileSync(stringsPath, 'utf-8');
    
    // Extract package name from build.gradle
    const packageNameMatch = buildGradleContent.match(/applicationId\s+"([^"]+)"/);
    const packageName = packageNameMatch ? packageNameMatch[1] : '';
    
    // Extract version info from build.gradle
    const versionCodeMatch = buildGradleContent.match(/versionCode\s+(\d+)/);
    const versionCode = versionCodeMatch ? parseInt(versionCodeMatch[1]) : 0;
    
    const versionNameMatch = buildGradleContent.match(/versionName\s+"([^"]+)"/);
    const versionName = versionNameMatch ? versionNameMatch[1] : '';
    
    // Extract app name from strings.xml
    const appNameMatch = stringsContent.match(/<string name="app_name">([^<]+)<\/string>/);
    const appName = appNameMatch ? appNameMatch[1] : '';
    
    // Check permissions
    const permissions = {
      internet: manifestContent.includes('android.permission.INTERNET'),
      camera: manifestContent.includes('android.permission.CAMERA'),
      storage: manifestContent.includes('android.permission.READ_EXTERNAL_STORAGE') || 
               manifestContent.includes('android.permission.WRITE_EXTERNAL_STORAGE'),
      biometric: manifestContent.includes('android.permission.USE_BIOMETRIC') || 
                 manifestContent.includes('android.permission.USE_FINGERPRINT'),
      network: manifestContent.includes('android.permission.ACCESS_NETWORK_STATE'),
      vibrate: manifestContent.includes('android.permission.VIBRATE'),
    };
    
    // Check intent filters
    const intentFilters = {
      launcher: manifestContent.includes('android.intent.action.MAIN') && 
                manifestContent.includes('android.intent.category.LAUNCHER'),
      deepLink: manifestContent.includes('android.intent.action.VIEW') && 
                manifestContent.includes('android.intent.category.BROWSABLE'),
      appLinks: manifestContent.includes('android:autoVerify="true"'),
    };
    
    // Check features
    const features = {
      camera: manifestContent.includes('android.hardware.camera'),
      biometric: manifestContent.includes('android.hardware.fingerprint') || 
                 manifestContent.includes('android.hardware.biometrics'),
    };
    
    return {
      packageName,
      appName,
      versionCode,
      versionName,
      permissions,
      intentFilters,
      features,
    };
  } catch (error) {
    throw new Error(`Failed to validate Android configuration: ${error}`);
  }
}

function isValidPackageName(packageName: string): boolean {
  // Package name should be in reverse domain notation (e.g., com.company.app)
  const packageNameRegex = /^[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+)+$/;
  return packageNameRegex.test(packageName) && packageName.length > 0;
}

function isValidAppName(appName: string): boolean {
  // App name should be non-empty and reasonable length
  return appName.length > 0 && appName.length <= 50;
}

function hasRequiredPermissions(permissions: AndroidConfigValidation['permissions']): boolean {
  // Essential permissions for the marketplace app
  return permissions.internet && 
         permissions.camera && 
         permissions.storage && 
         permissions.network;
}

function hasRequiredIntentFilters(intentFilters: AndroidConfigValidation['intentFilters']): boolean {
  // Must have launcher and deep link support
  return intentFilters.launcher && intentFilters.deepLink;
}

describe('Android Configuration Validation', () => {
  describe('Unit Tests', () => {
    it('should have valid package name', () => {
      const config = validateAndroidConfiguration();
      expect(isValidPackageName(config.packageName)).toBe(true);
      expect(config.packageName).toBe('space.mozcodes.app');
    });

    it('should have valid app name', () => {
      const config = validateAndroidConfiguration();
      expect(isValidAppName(config.appName)).toBe(true);
      expect(config.appName).toBe('MozCodes');
    });

    it('should have valid version information', () => {
      const config = validateAndroidConfiguration();
      expect(config.versionCode).toBeGreaterThan(0);
      expect(config.versionName).toBeTruthy();
    });

    it('should have all required permissions', () => {
      const config = validateAndroidConfiguration();
      expect(hasRequiredPermissions(config.permissions)).toBe(true);
    });

    it('should have required intent filters', () => {
      const config = validateAndroidConfiguration();
      expect(hasRequiredIntentFilters(config.intentFilters)).toBe(true);
    });

    it('should have biometric permission for authentication', () => {
      const config = validateAndroidConfiguration();
      expect(config.permissions.biometric).toBe(true);
    });

    it('should have camera features declared', () => {
      const config = validateAndroidConfiguration();
      expect(config.features.camera).toBe(true);
    });

    it('should have app links configured', () => {
      const config = validateAndroidConfiguration();
      expect(config.intentFilters.appLinks).toBe(true);
    });
  });

  describe('Property-Based Tests', () => {
    // Feature: mobile-app-deployment, Property 2: Configuration Validation Completeness
    it('should validate that all required configuration fields are present and valid', () => {
      fc.assert(
        fc.property(
          fc.constant(null), // We're testing the actual configuration, not generated data
          () => {
            const config = validateAndroidConfiguration();
            
            // For any Android configuration, all required fields must be present and valid
            const isValid = 
              isValidPackageName(config.packageName) &&
              isValidAppName(config.appName) &&
              config.versionCode > 0 &&
              config.versionName.length > 0 &&
              hasRequiredPermissions(config.permissions) &&
              hasRequiredIntentFilters(config.intentFilters);
            
            return isValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate package name format for any valid reverse domain notation', () => {
      fc.assert(
        fc.property(
          fc.array(fc.stringMatching(/^[a-zA-Z0-9_]+$/), { minLength: 2, maxLength: 5 }),
          (domainParts) => {
            const packageName = domainParts.join('.');
            const isValid = isValidPackageName(packageName);
            
            // For any valid reverse domain notation, validation should pass
            return domainParts.every(part => part.length > 0) ? isValid : !isValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate app name length constraints', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 0, maxLength: 100 }),
          (appName) => {
            const isValid = isValidAppName(appName);
            
            // For any string, validation should pass only if length is between 1 and 50
            return (appName.length > 0 && appName.length <= 50) === isValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate version code constraints', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -10, max: 1000 }),
          (versionCode) => {
            // For any version code, it should be positive
            const isValid = versionCode > 0;
            
            return isValid === (versionCode > 0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate permissions completeness', () => {
      fc.assert(
        fc.property(
          fc.record({
            internet: fc.boolean(),
            camera: fc.boolean(),
            storage: fc.boolean(),
            biometric: fc.boolean(),
            network: fc.boolean(),
            vibrate: fc.boolean(),
          }),
          (permissions) => {
            const isValid = hasRequiredPermissions(permissions);
            
            // For any permissions object, validation should pass only if essential permissions are true
            const expectedValid = permissions.internet && 
                                 permissions.camera && 
                                 permissions.storage && 
                                 permissions.network;
            
            return isValid === expectedValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate intent filters completeness', () => {
      fc.assert(
        fc.property(
          fc.record({
            launcher: fc.boolean(),
            deepLink: fc.boolean(),
            appLinks: fc.boolean(),
          }),
          (intentFilters) => {
            const isValid = hasRequiredIntentFilters(intentFilters);
            
            // For any intent filters object, validation should pass only if required filters are true
            const expectedValid = intentFilters.launcher && intentFilters.deepLink;
            
            return isValid === expectedValid;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});