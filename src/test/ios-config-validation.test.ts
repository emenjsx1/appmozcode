import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { readFileSync } from 'fs';
import { join } from 'path';

// Feature: mobile-app-deployment, Property 2: Configuration Validation Completeness

interface IOSConfigValidation {
  bundleId: string;
  appName: string;
  version: string;
  privacyDescriptions: {
    camera: boolean;
    photoLibrary: boolean;
    faceId: boolean;
    location: boolean;
  };
  urlSchemes: string[];
  hasAppTransportSecurity: boolean;
}

function validateIOSConfiguration(): IOSConfigValidation {
  try {
    // Read Info.plist file
    const infoPlistPath = join(process.cwd(), 'ios/App/App/Info.plist');
    const infoPlistContent = readFileSync(infoPlistPath, 'utf-8');
    
    // Read project.pbxproj file for bundle identifier
    const projectPath = join(process.cwd(), 'ios/App/App.xcodeproj/project.pbxproj');
    const projectContent = readFileSync(projectPath, 'utf-8');
    
    // Extract bundle identifier
    const bundleIdMatch = projectContent.match(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/);
    const bundleId = bundleIdMatch ? bundleIdMatch[1].trim() : '';
    
    // Extract app name
    const appNameMatch = infoPlistContent.match(/<key>CFBundleDisplayName<\/key>\s*<string>([^<]+)<\/string>/);
    const appName = appNameMatch ? appNameMatch[1] : '';
    
    // Extract version
    const versionMatch = infoPlistContent.match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/);
    const version = versionMatch ? versionMatch[1] : '';
    
    // Check privacy descriptions
    const privacyDescriptions = {
      camera: infoPlistContent.includes('NSCameraUsageDescription'),
      photoLibrary: infoPlistContent.includes('NSPhotoLibraryUsageDescription'),
      faceId: infoPlistContent.includes('NSFaceIDUsageDescription'),
      location: infoPlistContent.includes('NSLocationWhenInUseUsageDescription'),
    };
    
    // Extract URL schemes
    const urlSchemeMatches = infoPlistContent.match(/<key>CFBundleURLSchemes<\/key>\s*<array>([\s\S]*?)<\/array>/);
    const urlSchemes: string[] = [];
    if (urlSchemeMatches) {
      const schemeMatches = urlSchemeMatches[1].match(/<string>([^<]+)<\/string>/g);
      if (schemeMatches) {
        urlSchemes.push(...schemeMatches.map(match => match.replace(/<\/?string>/g, '')));
      }
    }
    
    // Check App Transport Security
    const hasAppTransportSecurity = infoPlistContent.includes('NSAppTransportSecurity');
    
    return {
      bundleId,
      appName,
      version,
      privacyDescriptions,
      urlSchemes,
      hasAppTransportSecurity,
    };
  } catch (error) {
    throw new Error(`Failed to validate iOS configuration: ${error}`);
  }
}

function isValidBundleId(bundleId: string): boolean {
  // Bundle ID should be in reverse domain notation (e.g., com.company.app)
  const bundleIdRegex = /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;
  return bundleIdRegex.test(bundleId) && bundleId.length > 0;
}

function isValidAppName(appName: string): boolean {
  // App name should be non-empty and reasonable length
  return appName.length > 0 && appName.length <= 50;
}

function hasRequiredPrivacyDescriptions(privacyDescriptions: IOSConfigValidation['privacyDescriptions']): boolean {
  // All required privacy descriptions should be present
  return privacyDescriptions.camera && 
         privacyDescriptions.photoLibrary && 
         privacyDescriptions.faceId;
}

describe('iOS Configuration Validation', () => {
  describe('Unit Tests', () => {
    it('should have valid bundle identifier', () => {
      const config = validateIOSConfiguration();
      expect(isValidBundleId(config.bundleId)).toBe(true);
      expect(config.bundleId).toBe('space.mozcodes.app');
    });

    it('should have valid app name', () => {
      const config = validateIOSConfiguration();
      expect(isValidAppName(config.appName)).toBe(true);
      expect(config.appName).toBe('MozCodes');
    });

    it('should have all required privacy descriptions', () => {
      const config = validateIOSConfiguration();
      expect(hasRequiredPrivacyDescriptions(config.privacyDescriptions)).toBe(true);
    });

    it('should have URL schemes configured', () => {
      const config = validateIOSConfiguration();
      expect(config.urlSchemes.length).toBeGreaterThan(0);
      expect(config.urlSchemes).toContain('mozcodes');
    });

    it('should have App Transport Security configured', () => {
      const config = validateIOSConfiguration();
      expect(config.hasAppTransportSecurity).toBe(true);
    });
  });

  describe('Property-Based Tests', () => {
    // Feature: mobile-app-deployment, Property 2: Configuration Validation Completeness
    it('should validate that all required configuration fields are present and valid', () => {
      fc.assert(
        fc.property(
          fc.constant(null), // We're testing the actual configuration, not generated data
          () => {
            const config = validateIOSConfiguration();
            
            // For any iOS configuration, all required fields must be present and valid
            const isValid = 
              isValidBundleId(config.bundleId) &&
              isValidAppName(config.appName) &&
              hasRequiredPrivacyDescriptions(config.privacyDescriptions) &&
              config.urlSchemes.length > 0 &&
              config.hasAppTransportSecurity;
            
            return isValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate bundle ID format for any valid reverse domain notation', () => {
      fc.assert(
        fc.property(
          fc.array(fc.stringMatching(/^[a-zA-Z0-9-]+$/), { minLength: 2, maxLength: 5 }),
          (domainParts) => {
            const bundleId = domainParts.join('.');
            const isValid = isValidBundleId(bundleId);
            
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

    it('should validate privacy descriptions completeness', () => {
      fc.assert(
        fc.property(
          fc.record({
            camera: fc.boolean(),
            photoLibrary: fc.boolean(),
            faceId: fc.boolean(),
            location: fc.boolean(),
          }),
          (privacyDescriptions) => {
            const isValid = hasRequiredPrivacyDescriptions(privacyDescriptions);
            
            // For any privacy descriptions object, validation should pass only if all required fields are true
            const expectedValid = privacyDescriptions.camera && 
                                 privacyDescriptions.photoLibrary && 
                                 privacyDescriptions.faceId;
            
            return isValid === expectedValid;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});