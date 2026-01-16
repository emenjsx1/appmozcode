import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { isApiCompatible } from '../services/appUpdate';

/**
 * Property 13: API Backward Compatibility
 * 
 * This property test validates that the API version compatibility check
 * correctly identifies compatible and incompatible versions based on
 * semantic versioning rules.
 * 
 * Key properties:
 * 1. Same major version = compatible (backward compatible within major version)
 * 2. Different major version = incompatible (breaking changes)
 * 3. Minor/patch versions don't affect compatibility (within same major)
 * 4. Compatibility is symmetric for same major versions
 * 
 * Validates Requirements: 9.5
 */

// Arbitrary for generating semantic version strings
const semanticVersionArbitrary = fc.record({
  major: fc.integer({ min: 0, max: 10 }),
  minor: fc.integer({ min: 0, max: 20 }),
  patch: fc.integer({ min: 0, max: 50 }),
  includePrefix: fc.boolean(),
});

describe('API Backward Compatibility Property Tests', () => {
  describe('Property 13: API Backward Compatibility', () => {
    it('should consider versions compatible when major versions match', async () => {
      await fc.assert(
        fc.asyncProperty(
          semanticVersionArbitrary,
          semanticVersionArbitrary,
          async (apiVer, appVer) => {
            // Force same major version
            const apiVersion = `${apiVer.includePrefix ? 'v' : ''}${apiVer.major}.${apiVer.minor}.${apiVer.patch}`;
            const appVersion = `${appVer.includePrefix ? 'v' : ''}${apiVer.major}.${appVer.minor}.${appVer.patch}`;
            
            const compatible = await isApiCompatible(apiVersion, appVersion);
            
            // Same major version should always be compatible
            return compatible === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should consider versions incompatible when major versions differ', async () => {
      await fc.assert(
        fc.asyncProperty(
          semanticVersionArbitrary,
          semanticVersionArbitrary,
          async (apiVer, appVer) => {
            // Ensure different major versions
            if (apiVer.major === appVer.major) {
              return true; // Skip this case
            }
            
            const apiVersion = `${apiVer.includePrefix ? 'v' : ''}${apiVer.major}.${apiVer.minor}.${apiVer.patch}`;
            const appVersion = `${appVer.includePrefix ? 'v' : ''}${appVer.major}.${appVer.minor}.${appVer.patch}`;
            
            const compatible = await isApiCompatible(apiVersion, appVersion);
            
            // Different major versions should always be incompatible
            return compatible === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain compatibility symmetry for same major version', async () => {
      await fc.assert(
        fc.asyncProperty(
          semanticVersionArbitrary,
          semanticVersionArbitrary,
          async (ver1, ver2) => {
            // Force same major version
            const version1 = `${ver1.includePrefix ? 'v' : ''}${ver1.major}.${ver1.minor}.${ver1.patch}`;
            const version2 = `${ver2.includePrefix ? 'v' : ''}${ver1.major}.${ver2.minor}.${ver2.patch}`;
            
            const compat1 = await isApiCompatible(version1, version2);
            const compat2 = await isApiCompatible(version2, version1);
            
            // Compatibility should be symmetric
            return compat1 === compat2;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle version prefix consistently', async () => {
      await fc.assert(
        fc.asyncProperty(
          semanticVersionArbitrary,
          fc.boolean(),
          fc.boolean(),
          async (ver, apiPrefix, appPrefix) => {
            const apiVersion = `${apiPrefix ? 'v' : ''}${ver.major}.${ver.minor}.${ver.patch}`;
            const appVersion = `${appPrefix ? 'v' : ''}${ver.major}.${ver.minor}.${ver.patch}`;
            
            const compatible = await isApiCompatible(apiVersion, appVersion);
            
            // Same version with different prefixes should be compatible
            return compatible === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain transitivity for compatibility within major version', async () => {
      await fc.assert(
        fc.asyncProperty(
          semanticVersionArbitrary,
          semanticVersionArbitrary,
          semanticVersionArbitrary,
          async (ver1, ver2, ver3) => {
            // Force all to have same major version
            const majorVersion = ver1.major;
            const version1 = `${majorVersion}.${ver1.minor}.${ver1.patch}`;
            const version2 = `${majorVersion}.${ver2.minor}.${ver2.patch}`;
            const version3 = `${majorVersion}.${ver3.minor}.${ver3.patch}`;
            
            const compat12 = await isApiCompatible(version1, version2);
            const compat23 = await isApiCompatible(version2, version3);
            const compat13 = await isApiCompatible(version1, version3);
            
            // If v1 compatible with v2, and v2 compatible with v3,
            // then v1 should be compatible with v3 (all same major)
            if (compat12 && compat23) {
              return compat13 === true;
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify breaking changes across major versions', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 5 }),
          fc.integer({ min: 0, max: 10 }),
          fc.integer({ min: 0, max: 10 }),
          async (majorDiff, minor, patch) => {
            const apiVersion = `${majorDiff}.${minor}.${patch}`;
            const appVersion = `${majorDiff + 1}.${minor}.${patch}`;
            
            const compatible = await isApiCompatible(apiVersion, appVersion);
            
            // Major version difference indicates breaking changes
            return compatible === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow minor and patch version differences within same major', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 0, max: 10 }),
          fc.integer({ min: 0, max: 20 }),
          fc.integer({ min: 0, max: 50 }),
          fc.integer({ min: 0, max: 20 }),
          fc.integer({ min: 0, max: 50 }),
          async (major, apiMinor, apiPatch, appMinor, appPatch) => {
            const apiVersion = `${major}.${apiMinor}.${apiPatch}`;
            const appVersion = `${major}.${appMinor}.${appPatch}`;
            
            const compatible = await isApiCompatible(apiVersion, appVersion);
            
            // Same major version should be compatible regardless of minor/patch
            return compatible === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge case of version 0.x.x (pre-release)', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 0, max: 20 }),
          fc.integer({ min: 0, max: 50 }),
          fc.integer({ min: 0, max: 20 }),
          fc.integer({ min: 0, max: 50 }),
          async (apiMinor, apiPatch, appMinor, appPatch) => {
            const apiVersion = `0.${apiMinor}.${apiPatch}`;
            const appVersion = `0.${appMinor}.${appPatch}`;
            
            const compatible = await isApiCompatible(apiVersion, appVersion);
            
            // Version 0.x.x should follow same rules (major version 0)
            return compatible === true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle identical versions', async () => {
      expect(await isApiCompatible('1.0.0', '1.0.0')).toBe(true);
      expect(await isApiCompatible('2.5.3', '2.5.3')).toBe(true);
      expect(await isApiCompatible('0.1.0', '0.1.0')).toBe(true);
    });

    it('should handle major version 0 (pre-release)', async () => {
      expect(await isApiCompatible('0.1.0', '0.2.0')).toBe(true);
      expect(await isApiCompatible('0.9.9', '0.1.0')).toBe(true);
      expect(await isApiCompatible('0.1.0', '1.0.0')).toBe(false);
    });

    it('should handle large version numbers', async () => {
      expect(await isApiCompatible('100.200.300', '100.999.999')).toBe(true);
      expect(await isApiCompatible('100.0.0', '101.0.0')).toBe(false);
    });

    it('should handle versions with v prefix', async () => {
      expect(await isApiCompatible('v1.0.0', 'v1.5.0')).toBe(true);
      expect(await isApiCompatible('v1.0.0', 'v2.0.0')).toBe(false);
      expect(await isApiCompatible('v1.0.0', '1.0.0')).toBe(true);
    });

    it('should handle backward compatibility within major version', async () => {
      // API v1.5.0 should be compatible with app v1.0.0 (backward compatible)
      expect(await isApiCompatible('1.5.0', '1.0.0')).toBe(true);
      
      // API v1.0.0 should be compatible with app v1.5.0 (forward compatible within major)
      expect(await isApiCompatible('1.0.0', '1.5.0')).toBe(true);
    });
  });
});
