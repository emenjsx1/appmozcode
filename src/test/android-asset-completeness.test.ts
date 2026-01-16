import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

// Feature: mobile-app-deployment, Property 15: Store Asset Completeness

interface AndroidAssetValidation {
  appIcons: {
    densities: string[];
    missingIcons: string[];
    adaptiveIcons: boolean;
  };
  splashScreen: {
    orientations: string[];
    densities: string[];
    missingImages: string[];
    stylesConfigured: boolean;
  };
  colors: {
    colorsXmlExists: boolean;
    requiredColors: string[];
    missingColors: string[];
  };
}

function validateAndroidAssets(): AndroidAssetValidation {
  const resPath = join(process.cwd(), 'android/app/src/main/res');
  
  // Required densities for app icons
  const requiredDensities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
  
  // Required icon files for each density
  const requiredIconFiles = ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'];
  
  // Check app icons
  const missingIcons: string[] = [];
  requiredDensities.forEach(density => {
    requiredIconFiles.forEach(iconFile => {
      const iconPath = join(resPath, `mipmap-${density}`, iconFile);
      if (!existsSync(iconPath)) {
        missingIcons.push(`mipmap-${density}/${iconFile}`);
      }
    });
  });
  
  // Check adaptive icons
  const adaptiveIconPath = join(resPath, 'mipmap-anydpi-v26');
  const adaptiveIcons = existsSync(join(adaptiveIconPath, 'ic_launcher.xml')) && 
                       existsSync(join(adaptiveIconPath, 'ic_launcher_round.xml'));
  
  // Required splash screen orientations and densities
  const splashOrientations = ['land', 'port'];
  const splashDensities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
  
  // Check splash screen images
  const missingSplashImages: string[] = [];
  
  // Check main splash
  if (!existsSync(join(resPath, 'drawable', 'splash.png'))) {
    missingSplashImages.push('drawable/splash.png');
  }
  
  // Check orientation-specific splash images
  splashOrientations.forEach(orientation => {
    splashDensities.forEach(density => {
      const splashPath = join(resPath, `drawable-${orientation}-${density}`, 'splash.png');
      if (!existsSync(splashPath)) {
        missingSplashImages.push(`drawable-${orientation}-${density}/splash.png`);
      }
    });
  });
  
  // Check styles configuration
  const stylesPath = join(resPath, 'values', 'styles.xml');
  let stylesConfigured = false;
  if (existsSync(stylesPath)) {
    const stylesContent = readFileSync(stylesPath, 'utf-8');
    stylesConfigured = stylesContent.includes('AppTheme.NoActionBarLaunch') && 
                      stylesContent.includes('@drawable/splash');
  }
  
  // Check colors.xml
  const colorsPath = join(resPath, 'values', 'colors.xml');
  const colorsXmlExists = existsSync(colorsPath);
  
  const requiredColors = ['colorPrimary', 'colorPrimaryDark', 'colorAccent', 'ic_launcher_background'];
  const missingColors: string[] = [];
  
  if (colorsXmlExists) {
    const colorsContent = readFileSync(colorsPath, 'utf-8');
    requiredColors.forEach(color => {
      if (!colorsContent.includes(`name="${color}"`)) {
        missingColors.push(color);
      }
    });
  } else {
    missingColors.push(...requiredColors);
  }
  
  return {
    appIcons: {
      densities: requiredDensities,
      missingIcons,
      adaptiveIcons,
    },
    splashScreen: {
      orientations: splashOrientations,
      densities: splashDensities,
      missingImages: missingSplashImages,
      stylesConfigured,
    },
    colors: {
      colorsXmlExists,
      requiredColors,
      missingColors,
    },
  };
}

function isValidDensity(density: string): boolean {
  const validDensities = ['ldpi', 'mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
  return validDensities.includes(density);
}

function isValidOrientation(orientation: string): boolean {
  const validOrientations = ['land', 'port'];
  return validOrientations.includes(orientation);
}

function isValidColorName(colorName: string): boolean {
  // Valid color name should start with letter and contain only alphanumeric and underscore
  const colorNameRegex = /^[a-zA-Z][a-zA-Z0-9_]*$/;
  return colorNameRegex.test(colorName);
}

describe('Android Asset Completeness', () => {
  describe('Unit Tests', () => {
    it('should have all required app icons for all densities', () => {
      const assets = validateAndroidAssets();
      expect(assets.appIcons.missingIcons).toHaveLength(0);
    });

    it('should have adaptive icons configured', () => {
      const assets = validateAndroidAssets();
      expect(assets.appIcons.adaptiveIcons).toBe(true);
    });

    it('should have all required splash screen images', () => {
      const assets = validateAndroidAssets();
      expect(assets.splashScreen.missingImages).toHaveLength(0);
    });

    it('should have splash screen configured in styles.xml', () => {
      const assets = validateAndroidAssets();
      expect(assets.splashScreen.stylesConfigured).toBe(true);
    });

    it('should have colors.xml file', () => {
      const assets = validateAndroidAssets();
      expect(assets.colors.colorsXmlExists).toBe(true);
    });

    it('should have all required colors defined', () => {
      const assets = validateAndroidAssets();
      expect(assets.colors.missingColors).toHaveLength(0);
    });

    it('should support all required densities', () => {
      const assets = validateAndroidAssets();
      expect(assets.appIcons.densities).toContain('mdpi');
      expect(assets.appIcons.densities).toContain('hdpi');
      expect(assets.appIcons.densities).toContain('xhdpi');
      expect(assets.appIcons.densities).toContain('xxhdpi');
      expect(assets.appIcons.densities).toContain('xxxhdpi');
    });

    it('should support both orientations for splash screen', () => {
      const assets = validateAndroidAssets();
      expect(assets.splashScreen.orientations).toContain('land');
      expect(assets.splashScreen.orientations).toContain('port');
    });
  });

  describe('Property-Based Tests', () => {
    // Feature: mobile-app-deployment, Property 15: Store Asset Completeness
    it('should validate that all required store assets exist and meet platform requirements', () => {
      fc.assert(
        fc.property(
          fc.constant(null), // We're testing the actual assets, not generated data
          () => {
            const assets = validateAndroidAssets();
            
            // For any Android app, all required assets must be present
            const allAssetsPresent = 
              assets.appIcons.missingIcons.length === 0 &&
              assets.appIcons.adaptiveIcons &&
              assets.splashScreen.missingImages.length === 0 &&
              assets.splashScreen.stylesConfigured &&
              assets.colors.colorsXmlExists &&
              assets.colors.missingColors.length === 0;
            
            return allAssetsPresent;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate density naming conventions', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 10 }),
          (density) => {
            const isValid = isValidDensity(density);
            
            // For any density string, validation should pass only for known Android densities
            const validDensities = ['ldpi', 'mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
            const expectedValid = validDensities.includes(density);
            
            return isValid === expectedValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate orientation naming conventions', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 10 }),
          (orientation) => {
            const isValid = isValidOrientation(orientation);
            
            // For any orientation string, validation should pass only for 'land' or 'port'
            const expectedValid = orientation === 'land' || orientation === 'port';
            
            return isValid === expectedValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate color name conventions', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 20 }),
          (colorName) => {
            const isValid = isValidColorName(colorName);
            
            // For any color name, validation should pass only if it follows Android naming rules
            const colorNameRegex = /^[a-zA-Z][a-zA-Z0-9_]*$/;
            const expectedValid = colorNameRegex.test(colorName);
            
            return isValid === expectedValid;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate icon density requirements', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string(), { minLength: 0, maxLength: 10 }),
          (densityList) => {
            const assets = validateAndroidAssets();
            
            // For any Android app, we should support at least 5 densities
            const supportedDensitiesCount = assets.appIcons.densities.length;
            
            return supportedDensitiesCount >= 5;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate splash screen orientation coverage', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string(), { minLength: 0, maxLength: 5 }),
          (orientationList) => {
            const assets = validateAndroidAssets();
            
            // For any Android app, we should support both landscape and portrait
            const supportedOrientations = assets.splashScreen.orientations;
            
            return supportedOrientations.includes('land') && supportedOrientations.includes('port');
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});