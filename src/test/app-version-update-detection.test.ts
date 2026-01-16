import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  compareVersions,
  isUpdateRequired,
  VersionComparison,
} from '../services/appUpdate';

// Feature: mobile-app-deployment, Property 12: App Version Update Detection
// Validates: Requirements 9.2, 9.4

describe('App Version Update Detection Property Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Property 12: App Version Update Detection', () => {
    it('should correctly identify when an update is available', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            currentMajor: fc.integer({ min: 0, max: 10 }),
            currentMinor: fc.integer({ min: 0, max: 20 }),
            currentPatch: fc.integer({ min: 0, max: 50 }),
            latestMajor: fc.integer({ min: 0, max: 10 }),
            latestMinor: fc.integer({ min: 0, max: 20 }),
            latestPatch: fc.integer({ min: 0, max: 50 }),
          }),
          async ({ currentMajor, currentMinor, currentPatch, latestMajor, latestMinor, latestPatch }) => {
            const currentVersion = `${currentMajor}.${currentMinor}.${currentPatch}`;
            const latestVersion = `${latestMajor}.${latestMinor}.${latestPatch}`;

            const comparison = compareVersions(latestVersion, currentVersion);
            const updateAvailable = comparison === VersionComparison.GREATER;

            // Verify the comparison is correct
            if (latestMajor > currentMajor) {
              return updateAvailable === true;
            } else if (latestMajor < currentMajor) {
              return updateAvailable === false;
            } else if (latestMinor > currentMinor) {
              return updateAvailable === true;
            } else if (latestMinor < currentMinor) {
              return updateAvailable === false;
            } else if (latestPatch > currentPatch) {
              return updateAvailable === true;
            } else {
              return updateAvailable === false;
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify when a force update is required', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            currentMajor: fc.integer({ min: 0, max: 10 }),
            currentMinor: fc.integer({ min: 0, max: 20 }),
            currentPatch: fc.integer({ min: 0, max: 50 }),
            minimumMajor: fc.integer({ min: 0, max: 10 }),
            minimumMinor: fc.integer({ min: 0, max: 20 }),
            minimumPatch: fc.integer({ min: 0, max: 50 }),
          }),
          async ({ currentMajor, currentMinor, currentPatch, minimumMajor, minimumMinor, minimumPatch }) => {
            const currentVersion = `${currentMajor}.${currentMinor}.${currentPatch}`;
            const minimumVersion = `${minimumMajor}.${minimumMinor}.${minimumPatch}`;

            const forceUpdate = isUpdateRequired(currentVersion, minimumVersion);
            const comparison = compareVersions(currentVersion, minimumVersion);

            // Force update should be required when current < minimum
            return forceUpdate === (comparison === VersionComparison.LESS);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain version comparison transitivity', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.tuple(
            fc.record({
              major: fc.integer({ min: 0, max: 10 }),
              minor: fc.integer({ min: 0, max: 20 }),
              patch: fc.integer({ min: 0, max: 50 }),
            }),
            fc.record({
              major: fc.integer({ min: 0, max: 10 }),
              minor: fc.integer({ min: 0, max: 20 }),
              patch: fc.integer({ min: 0, max: 50 }),
            }),
            fc.record({
              major: fc.integer({ min: 0, max: 10 }),
              minor: fc.integer({ min: 0, max: 20 }),
              patch: fc.integer({ min: 0, max: 50 }),
            })
          ),
          async ([v1, v2, v3]) => {
            const version1 = `${v1.major}.${v1.minor}.${v1.patch}`;
            const version2 = `${v2.major}.${v2.minor}.${v2.patch}`;
            const version3 = `${v3.major}.${v3.minor}.${v3.patch}`;

            const cmp12 = compareVersions(version1, version2);
            const cmp23 = compareVersions(version2, version3);
            const cmp13 = compareVersions(version1, version3);

            // Transitivity: if v1 < v2 and v2 < v3, then v1 < v3
            if (cmp12 === VersionComparison.LESS && cmp23 === VersionComparison.LESS) {
              return cmp13 === VersionComparison.LESS;
            }

            // Transitivity: if v1 > v2 and v2 > v3, then v1 > v3
            if (cmp12 === VersionComparison.GREATER && cmp23 === VersionComparison.GREATER) {
              return cmp13 === VersionComparison.GREATER;
            }

            // Transitivity: if v1 == v2 and v2 == v3, then v1 == v3
            if (cmp12 === VersionComparison.EQUAL && cmp23 === VersionComparison.EQUAL) {
              return cmp13 === VersionComparison.EQUAL;
            }

            return true; // Other cases don't violate transitivity
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain version comparison symmetry', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            v1Major: fc.integer({ min: 0, max: 10 }),
            v1Minor: fc.integer({ min: 0, max: 20 }),
            v1Patch: fc.integer({ min: 0, max: 50 }),
            v2Major: fc.integer({ min: 0, max: 10 }),
            v2Minor: fc.integer({ min: 0, max: 20 }),
            v2Patch: fc.integer({ min: 0, max: 50 }),
          }),
          async ({ v1Major, v1Minor, v1Patch, v2Major, v2Minor, v2Patch }) => {
            const version1 = `${v1Major}.${v1Minor}.${v1Patch}`;
            const version2 = `${v2Major}.${v2Minor}.${v2Patch}`;

            const cmp12 = compareVersions(version1, version2);
            const cmp21 = compareVersions(version2, version1);

            // Symmetry: if v1 < v2, then v2 > v1
            if (cmp12 === VersionComparison.LESS) {
              return cmp21 === VersionComparison.GREATER;
            }

            // Symmetry: if v1 > v2, then v2 < v1
            if (cmp12 === VersionComparison.GREATER) {
              return cmp21 === VersionComparison.LESS;
            }

            // Symmetry: if v1 == v2, then v2 == v1
            if (cmp12 === VersionComparison.EQUAL) {
              return cmp21 === VersionComparison.EQUAL;
            }

            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle version strings with v prefix consistently', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            major: fc.integer({ min: 0, max: 10 }),
            minor: fc.integer({ min: 0, max: 20 }),
            patch: fc.integer({ min: 0, max: 50 }),
            usePrefix1: fc.boolean(),
            usePrefix2: fc.boolean(),
          }),
          async ({ major, minor, patch, usePrefix1, usePrefix2 }) => {
            const version1 = usePrefix1 ? `v${major}.${minor}.${patch}` : `${major}.${minor}.${patch}`;
            const version2 = usePrefix2 ? `v${major}.${minor}.${patch}` : `${major}.${minor}.${patch}`;

            const comparison = compareVersions(version1, version2);

            // Versions with and without 'v' prefix should be equal
            return comparison === VersionComparison.EQUAL;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly handle versions with different number of parts', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            major: fc.integer({ min: 0, max: 10 }),
            minor: fc.integer({ min: 0, max: 20 }),
            patch: fc.integer({ min: 0, max: 50 }),
            includePatch: fc.boolean(),
          }),
          async ({ major, minor, patch, includePatch }) => {
            // version1 always has patch, version2 may or may not have patch
            const version1 = `${major}.${minor}.${patch}`;
            const version2 = includePatch ? `${major}.${minor}.${patch}` : `${major}.${minor}`;

            const comparison = compareVersions(version1, version2);

            // Standard semver: "1.2" is treated as "1.2.0"
            // So "1.2.1" > "1.2.0" and "1.2.0" == "1.2.0"
            if (includePatch) {
              // Both have same version
              return comparison === VersionComparison.EQUAL;
            } else {
              // version2 is implicitly "major.minor.0"
              if (patch === 0) {
                return comparison === VersionComparison.EQUAL;
              } else {
                return comparison === VersionComparison.GREATER;
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain reflexivity for version comparison', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            major: fc.integer({ min: 0, max: 10 }),
            minor: fc.integer({ min: 0, max: 20 }),
            patch: fc.integer({ min: 0, max: 50 }),
          }),
          async ({ major, minor, patch }) => {
            const version = `${major}.${minor}.${patch}`;

            const comparison = compareVersions(version, version);

            // A version should always be equal to itself
            return comparison === VersionComparison.EQUAL;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly determine update requirement across version ranges', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            currentMajor: fc.integer({ min: 1, max: 5 }),
            currentMinor: fc.integer({ min: 0, max: 10 }),
            minimumMajor: fc.integer({ min: 1, max: 5 }),
            minimumMinor: fc.integer({ min: 0, max: 10 }),
          }),
          async ({ currentMajor, currentMinor, minimumMajor, minimumMinor }) => {
            const currentVersion = `${currentMajor}.${currentMinor}.0`;
            const minimumVersion = `${minimumMajor}.${minimumMinor}.0`;

            const updateRequired = isUpdateRequired(currentVersion, minimumVersion);

            // Update should be required if current < minimum
            if (currentMajor < minimumMajor) {
              return updateRequired === true;
            } else if (currentMajor > minimumMajor) {
              return updateRequired === false;
            } else if (currentMinor < minimumMinor) {
              return updateRequired === true;
            } else {
              return updateRequired === false;
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should never require update when current version equals minimum version', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            major: fc.integer({ min: 0, max: 10 }),
            minor: fc.integer({ min: 0, max: 20 }),
            patch: fc.integer({ min: 0, max: 50 }),
          }),
          async ({ major, minor, patch }) => {
            const version = `${major}.${minor}.${patch}`;

            const updateRequired = isUpdateRequired(version, version);

            // No update should be required when versions are equal
            return updateRequired === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should always require update when current version is significantly older', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            currentMajor: fc.integer({ min: 0, max: 5 }),
            minimumMajor: fc.integer({ min: 6, max: 10 }),
            minor: fc.integer({ min: 0, max: 20 }),
            patch: fc.integer({ min: 0, max: 50 }),
          }),
          async ({ currentMajor, minimumMajor, minor, patch }) => {
            const currentVersion = `${currentMajor}.${minor}.${patch}`;
            const minimumVersion = `${minimumMajor}.${minor}.${patch}`;

            const updateRequired = isUpdateRequired(currentVersion, minimumVersion);

            // Update should always be required when major version is significantly lower
            return updateRequired === true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero versions', () => {
      const comparison = compareVersions('0.0.0', '0.0.0');
      expect(comparison).toBe(VersionComparison.EQUAL);
    });

    it('should handle single digit versions', () => {
      const comparison1 = compareVersions('1', '2');
      expect(comparison1).toBe(VersionComparison.LESS);

      const comparison2 = compareVersions('2', '1');
      expect(comparison2).toBe(VersionComparison.GREATER);
    });

    it('should handle versions with many parts', () => {
      const comparison = compareVersions('1.2.3.4.5', '1.2.3.4.6');
      expect(comparison).toBe(VersionComparison.LESS);
    });

    it('should handle empty version strings gracefully', () => {
      const comparison = compareVersions('', '1.0.0');
      expect(comparison).toBe(VersionComparison.LESS);
    });

    it('should not require update when current is newer than minimum', () => {
      const updateRequired = isUpdateRequired('2.0.0', '1.0.0');
      expect(updateRequired).toBe(false);
    });
  });
});
