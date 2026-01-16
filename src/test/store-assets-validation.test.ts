import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';

/**
 * Store Assets and Metadata Validation Tests
 * 
 * This test suite validates all iOS and Android store assets and metadata
 * to ensure they meet platform requirements before submission.
 * 
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */

describe('Store Assets Validation', () => {
  describe('iOS App Store Assets', () => {
    describe('Screenshots', () => {
      const screenshotSizes = {
        'iPhone 6.7"': { width: 1290, height: 2796 },
        'iPhone 6.5"': { width: 1242, height: 2688 },
        'iPhone 5.5"': { width: 1242, height: 2208 },
        'iPad Pro 12.9"': { width: 2048, height: 2732 },
      };

      it('should have iOS screenshots directory structure', () => {
        // Note: Screenshots are typically uploaded directly to App Store Connect
        // This test validates the documentation exists
        const guideExists = existsSync('ios/App/APP_STORE_ASSETS_GUIDE.md');
        expect(guideExists).toBe(true);
      });

      it('should document all required iOS screenshot sizes', () => {
        const guide = readFileSync('ios/App/APP_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        // Verify all required sizes are documented
        expect(guide).toContain('1290 x 2796'); // iPhone 6.7"
        expect(guide).toContain('1242 x 2688'); // iPhone 6.5"
        expect(guide).toContain('2048 x 2732'); // iPad Pro
        
        // Verify quantity requirements
        expect(guide).toContain('3-10 screenshots');
      });

      it('should specify correct iOS screenshot formats', () => {
        const guide = readFileSync('ios/App/APP_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        expect(guide).toContain('PNG ou JPEG');
        expect(guide).toContain('Portrait');
      });
    });

    describe('App Icon', () => {
      it('should have iOS app icon in correct size', () => {
        const iconPath = 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024x1024@1x.png';
        const iconExists = existsSync(iconPath);
        
        expect(iconExists).toBe(true);
        
        if (iconExists) {
          const stats = statSync(iconPath);
          expect(stats.size).toBeGreaterThan(0);
        }
      });

      it('should document iOS app icon requirements', () => {
        const guide = readFileSync('ios/App/APP_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        expect(guide).toContain('1024 x 1024 pixels');
        expect(guide).toContain('PNG');
        expect(guide).toContain('sem transparência');
      });
    });

    describe('App Metadata', () => {
      it('should have iOS app store texts file', () => {
        const textsExists = existsSync('ios/App/APP_STORE_TEXTS.md');
        expect(textsExists).toBe(true);
      });

      it('should have app name within character limit', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        // Extract app name
        const nameMatch = texts.match(/## 📱 App Name\s*```\s*([^\n]+)/);
        expect(nameMatch).toBeTruthy();
        
        if (nameMatch) {
          const appName = nameMatch[1].trim();
          expect(appName.length).toBeLessThanOrEqual(30);
          expect(appName.length).toBeGreaterThan(0);
        }
      });

      it('should have subtitle within character limit', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const subtitleMatch = texts.match(/## 📝 Subtitle\s*```\s*([^\n]+)/);
        expect(subtitleMatch).toBeTruthy();
        
        if (subtitleMatch) {
          const subtitle = subtitleMatch[1].trim();
          expect(subtitle.length).toBeLessThanOrEqual(30);
          expect(subtitle.length).toBeGreaterThan(0);
        }
      });

      it('should have promotional text within character limit', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const promoMatch = texts.match(/## 🎯 Promotional Text\s*```\s*([^`]+)```/);
        expect(promoMatch).toBeTruthy();
        
        if (promoMatch) {
          const promoText = promoMatch[1].trim();
          expect(promoText.length).toBeLessThanOrEqual(170);
          expect(promoText.length).toBeGreaterThan(0);
        }
      });

      it('should have description within character limit', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const descMatch = texts.match(/## 📖 Description\s*```\s*([^`]+)```/);
        expect(descMatch).toBeTruthy();
        
        if (descMatch) {
          const description = descMatch[1].trim();
          expect(description.length).toBeLessThanOrEqual(4000);
          expect(description.length).toBeGreaterThan(100); // Should be substantial
        }
      });

      it('should have keywords within character limit', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const keywordsMatch = texts.match(/## 🔑 Keywords\s*```\s*([^\n]+)/);
        expect(keywordsMatch).toBeTruthy();
        
        if (keywordsMatch) {
          const keywords = keywordsMatch[1].trim();
          expect(keywords.length).toBeLessThanOrEqual(100);
          expect(keywords.length).toBeGreaterThan(0);
          
          // Keywords should be comma-separated without spaces
          expect(keywords).not.toMatch(/, /);
        }
      });

      it('should have release notes within character limit', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const notesMatch = texts.match(/## 🆕 What's New.*?```\s*([^`]+)```/s);
        expect(notesMatch).toBeTruthy();
        
        if (notesMatch) {
          const notes = notesMatch[1].trim();
          expect(notes.length).toBeLessThanOrEqual(4000);
          expect(notes.length).toBeGreaterThan(0);
        }
      });
    });

    describe('URLs and Links', () => {
      it('should have valid support URL', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const supportMatch = texts.match(/### Support URL.*?```\s*([^\n]+)/s);
        expect(supportMatch).toBeTruthy();
        
        if (supportMatch) {
          const url = supportMatch[1].trim();
          expect(url).toMatch(/^https?:\/\//);
          expect(url).toContain('mozcodes.space');
        }
      });

      it('should have valid privacy policy URL', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const privacyMatch = texts.match(/### Privacy Policy URL.*?```\s*([^\n]+)/s);
        expect(privacyMatch).toBeTruthy();
        
        if (privacyMatch) {
          const url = privacyMatch[1].trim();
          expect(url).toMatch(/^https?:\/\//);
          expect(url).toContain('privacy');
        }
      });

      it('should have marketing URL', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const marketingMatch = texts.match(/### Marketing URL.*?```\s*([^\n]+)/s);
        expect(marketingMatch).toBeTruthy();
        
        if (marketingMatch) {
          const url = marketingMatch[1].trim();
          expect(url).toMatch(/^https?:\/\//);
        }
      });
    });

    describe('App Categories', () => {
      it('should have primary category defined', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const categoryMatch = texts.match(/### Primary Category\s*```\s*([^\n]+)/);
        expect(categoryMatch).toBeTruthy();
        
        if (categoryMatch) {
          const category = categoryMatch[1].trim();
          expect(category.length).toBeGreaterThan(0);
          expect(['Shopping', 'Business', 'Productivity', 'Finance']).toContain(category);
        }
      });

      it('should have secondary category defined', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        const categoryMatch = texts.match(/### Secondary Category\s*```\s*([^\n]+)/);
        expect(categoryMatch).toBeTruthy();
      });
    });

    describe('App Review Information', () => {
      it('should have contact information', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        expect(texts).toContain('### Contact Information');
        expect(texts).toContain('Email: support@mozcodes.space');
      });

      it('should have demo account credentials', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        expect(texts).toContain('### Demo Account');
        expect(texts).toContain('Username:');
        expect(texts).toContain('Password:');
      });

      it('should have review notes', () => {
        const texts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
        
        expect(texts).toContain('### Review Notes');
        const notesMatch = texts.match(/### Review Notes\s*```\s*([^`]+)```/s);
        expect(notesMatch).toBeTruthy();
        
        if (notesMatch) {
          const notes = notesMatch[1].trim();
          expect(notes.length).toBeGreaterThan(50); // Should have substantial notes
        }
      });
    });
  });

  describe('Android Play Store Assets', () => {
    describe('Screenshots', () => {
      it('should have Android screenshots directory structure', () => {
        // Note: Screenshots are typically uploaded directly to Play Console
        // This test validates the documentation exists
        const guideExists = existsSync('android/PLAY_STORE_ASSETS_GUIDE.md');
        expect(guideExists).toBe(true);
      });

      it('should document all required Android screenshot sizes', () => {
        const guide = readFileSync('android/PLAY_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        // Verify phone screenshots are documented
        expect(guide).toContain('Phone Screenshots');
        expect(guide).toContain('Mínimo 2, máximo 8');
        expect(guide).toContain('1080 x 1920 pixels');
      });

      it('should specify correct Android screenshot formats', () => {
        const guide = readFileSync('android/PLAY_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        expect(guide).toContain('PNG ou JPEG');
        expect(guide).toContain('24-bit');
        expect(guide).toContain('Máximo 8 MB');
      });
    });

    describe('Feature Graphic', () => {
      it('should document feature graphic requirements', () => {
        const guide = readFileSync('android/PLAY_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        expect(guide).toContain('Feature Graphic');
        expect(guide).toContain('1024 x 500 pixels');
        expect(guide).toContain('Obrigatório');
      });
    });

    describe('App Icon', () => {
      it('should have Android app icon', () => {
        // Check for various density icons
        const iconPaths = [
          'android/app/src/main/res/mipmap-mdpi/ic_launcher.png',
          'android/app/src/main/res/mipmap-hdpi/ic_launcher.png',
          'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png',
          'android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png',
          'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
        ];
        
        // At least one icon should exist
        const hasIcon = iconPaths.some(path => existsSync(path));
        expect(hasIcon).toBe(true);
      });

      it('should document Android app icon requirements', () => {
        const guide = readFileSync('android/PLAY_STORE_ASSETS_GUIDE.md', 'utf-8');
        
        expect(guide).toContain('512 x 512 pixels');
        expect(guide).toContain('PNG');
        expect(guide).toContain('32-bit');
      });
    });

    describe('App Metadata', () => {
      it('should have Android Play Store texts file', () => {
        const textsExists = existsSync('android/PLAY_STORE_TEXTS.md');
        expect(textsExists).toBe(true);
      });

      it('should have app name within character limit', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const nameMatch = texts.match(/## 📱 App Name\s*```\s*([^\n]+)/);
        expect(nameMatch).toBeTruthy();
        
        if (nameMatch) {
          const appName = nameMatch[1].trim();
          expect(appName.length).toBeLessThanOrEqual(50);
          expect(appName.length).toBeGreaterThan(0);
        }
      });

      it('should have short description within character limit', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const shortMatch = texts.match(/## 📝 Short Description\s*```\s*([^\n]+)/);
        expect(shortMatch).toBeTruthy();
        
        if (shortMatch) {
          const shortDesc = shortMatch[1].trim();
          expect(shortDesc.length).toBeLessThanOrEqual(80);
          expect(shortDesc.length).toBeGreaterThan(0);
        }
      });

      it('should have full description within character limit', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const descMatch = texts.match(/## 📖 Full Description\s*```html\s*([^`]+)```/s);
        expect(descMatch).toBeTruthy();
        
        if (descMatch) {
          const description = descMatch[1].trim();
          expect(description.length).toBeLessThanOrEqual(4000);
          expect(description.length).toBeGreaterThan(100);
        }
      });

      it('should have valid HTML in full description', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const descMatch = texts.match(/## 📖 Full Description\s*```html\s*([^`]+)```/s);
        expect(descMatch).toBeTruthy();
        
        if (descMatch) {
          const description = descMatch[1].trim();
          
          // Check for valid HTML tags
          expect(description).toMatch(/<b>.*<\/b>/);
          
          // Ensure tags are properly closed
          const openBTags = (description.match(/<b>/g) || []).length;
          const closeBTags = (description.match(/<\/b>/g) || []).length;
          expect(openBTags).toBe(closeBTags);
        }
      });

      it('should have release notes within character limit', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        // Android release notes are shorter (500 chars)
        const notesMatch = texts.match(/\*\*Versão Resumida para Release Notes:\*\*\s*```\s*([^`]+)```/s);
        expect(notesMatch).toBeTruthy();
        
        if (notesMatch) {
          const notes = notesMatch[1].trim();
          expect(notes.length).toBeLessThanOrEqual(500);
          expect(notes.length).toBeGreaterThan(0);
        }
      });
    });

    describe('URLs and Links', () => {
      it('should have valid website URL', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const websiteMatch = texts.match(/### Website\s*```\s*([^\n]+)/);
        expect(websiteMatch).toBeTruthy();
        
        if (websiteMatch) {
          const url = websiteMatch[1].trim();
          expect(url).toMatch(/^https?:\/\//);
        }
      });

      it('should have valid email', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const emailMatch = texts.match(/### Email\s*```\s*([^\n]+)/);
        expect(emailMatch).toBeTruthy();
        
        if (emailMatch) {
          const email = emailMatch[1].trim();
          expect(email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
        }
      });

      it('should have valid privacy policy URL', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const privacyMatch = texts.match(/### Privacy Policy\s*```\s*([^\n]+)/);
        expect(privacyMatch).toBeTruthy();
        
        if (privacyMatch) {
          const url = privacyMatch[1].trim();
          expect(url).toMatch(/^https?:\/\//);
          expect(url).toContain('privacy');
        }
      });

      it('should have valid terms of service URL', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const termsMatch = texts.match(/### Terms of Service\s*```\s*([^\n]+)/);
        expect(termsMatch).toBeTruthy();
        
        if (termsMatch) {
          const url = termsMatch[1].trim();
          expect(url).toMatch(/^https?:\/\//);
          expect(url).toContain('terms');
        }
      });
    });

    describe('App Categories', () => {
      it('should have category defined', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const categoryMatch = texts.match(/### Category\s*```\s*([^\n]+)/);
        expect(categoryMatch).toBeTruthy();
        
        if (categoryMatch) {
          const category = categoryMatch[1].trim();
          expect(category.length).toBeGreaterThan(0);
        }
      });

      it('should have tags defined', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        const tagsMatch = texts.match(/### Tags\s*```\s*([^\n]+)/);
        expect(tagsMatch).toBeTruthy();
        
        if (tagsMatch) {
          const tags = tagsMatch[1].trim();
          const tagArray = tags.split(',').map(t => t.trim());
          expect(tagArray.length).toBeLessThanOrEqual(5);
          expect(tagArray.length).toBeGreaterThan(0);
        }
      });
    });

    describe('Content Rating', () => {
      it('should have content rating defined', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        expect(texts).toContain('### Content Rating');
        expect(texts).toContain('Content Rating Questionnaire');
      });

      it('should document content rating answers', () => {
        const texts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
        
        expect(texts).toContain('Violence');
        expect(texts).toContain('Sexual Content');
        expect(texts).toContain('Gambling');
      });
    });
  });

  describe('Cross-Platform Consistency', () => {
    it('should have consistent app names across platforms', () => {
      const iosTexts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
      const androidTexts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
      
      const iosNameMatch = iosTexts.match(/## 📱 App Name\s*```\s*([^\n]+)/);
      const androidNameMatch = androidTexts.match(/## 📱 App Name\s*```\s*([^\n]+)/);
      
      expect(iosNameMatch).toBeTruthy();
      expect(androidNameMatch).toBeTruthy();
      
      if (iosNameMatch && androidNameMatch) {
        const iosName = iosNameMatch[1].trim();
        const androidName = androidNameMatch[1].trim();
        
        // Names should be similar (Android allows more characters)
        expect(androidName).toContain('MozCodes');
        expect(iosName).toContain('MozCodes');
      }
    });

    it('should have consistent privacy policy URLs', () => {
      const iosTexts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
      const androidTexts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
      
      const iosPrivacyMatch = iosTexts.match(/### Privacy Policy URL.*?```\s*([^\n]+)/s);
      const androidPrivacyMatch = androidTexts.match(/### Privacy Policy\s*```\s*([^\n]+)/);
      
      expect(iosPrivacyMatch).toBeTruthy();
      expect(androidPrivacyMatch).toBeTruthy();
      
      if (iosPrivacyMatch && androidPrivacyMatch) {
        const iosUrl = iosPrivacyMatch[1].trim();
        const androidUrl = androidPrivacyMatch[1].trim();
        
        expect(iosUrl).toBe(androidUrl);
      }
    });

    it('should have consistent support contact information', () => {
      const iosTexts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
      const androidTexts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
      
      expect(iosTexts).toContain('support@mozcodes.space');
      expect(androidTexts).toContain('support@mozcodes.space');
    });

    it('should have consistent categories', () => {
      const iosTexts = readFileSync('ios/App/APP_STORE_TEXTS.md', 'utf-8');
      const androidTexts = readFileSync('android/PLAY_STORE_TEXTS.md', 'utf-8');
      
      const iosCategoryMatch = iosTexts.match(/### Primary Category\s*```\s*([^\n]+)/);
      const androidCategoryMatch = androidTexts.match(/### Category\s*```\s*([^\n]+)/);
      
      expect(iosCategoryMatch).toBeTruthy();
      expect(androidCategoryMatch).toBeTruthy();
      
      if (iosCategoryMatch && androidCategoryMatch) {
        const iosCategory = iosCategoryMatch[1].trim();
        const androidCategory = androidCategoryMatch[1].trim();
        
        // Categories should be the same or similar
        expect(iosCategory).toBe(androidCategory);
      }
    });
  });

  describe('Documentation Completeness', () => {
    it('should have iOS assets guide', () => {
      const guideExists = existsSync('ios/App/APP_STORE_ASSETS_GUIDE.md');
      expect(guideExists).toBe(true);
      
      if (guideExists) {
        const guide = readFileSync('ios/App/APP_STORE_ASSETS_GUIDE.md', 'utf-8');
        expect(guide.length).toBeGreaterThan(1000);
      }
    });

    it('should have Android assets guide', () => {
      const guideExists = existsSync('android/PLAY_STORE_ASSETS_GUIDE.md');
      expect(guideExists).toBe(true);
      
      if (guideExists) {
        const guide = readFileSync('android/PLAY_STORE_ASSETS_GUIDE.md', 'utf-8');
        expect(guide.length).toBeGreaterThan(1000);
      }
    });

    it('should have iOS screenshot guide', () => {
      const guideExists = existsSync('ios/App/SCREENSHOT_GUIDE.md');
      expect(guideExists).toBe(true);
    });

    it('should have checklists in guides', () => {
      const iosGuide = readFileSync('ios/App/APP_STORE_ASSETS_GUIDE.md', 'utf-8');
      const androidGuide = readFileSync('android/PLAY_STORE_ASSETS_GUIDE.md', 'utf-8');
      
      expect(iosGuide).toContain('Checklist');
      expect(androidGuide).toContain('Checklist');
    });
  });
});
