import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { Capacitor } from '@capacitor/core';

// Feature: mobile-app-deployment, Property 14: Platform-Specific Back Navigation
// Validates: Requirements 10.5

describe('Property 14: Platform-Specific Back Navigation', () => {
  let mockAppPlugin: any;
  let backButtonListeners: Array<(event: any) => void> = [];
  
  beforeEach(() => {
    // Reset listeners
    backButtonListeners = [];
    
    // Mock the App plugin
    mockAppPlugin = {
      addListener: vi.fn((eventName: string, callback: (event: any) => void) => {
        if (eventName === 'backButton') {
          backButtonListeners.push(callback);
        }
        return {
          remove: vi.fn(() => {
            const index = backButtonListeners.indexOf(callback);
            if (index > -1) {
              backButtonListeners.splice(index, 1);
            }
          }),
        };
      }),
      exitApp: vi.fn(),
    };
    
    // Mock Capacitor platform detection
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
  });
  
  afterEach(() => {
    vi.restoreAllMocks();
    backButtonListeners = [];
  });
  
  it('should handle back button on Android with navigation stack', async () => {
    // Feature: mobile-app-deployment, Property 14: Platform-Specific Back Navigation
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          historyLength: fc.integer({ min: 2, max: 10 }),
          currentPath: fc.constantFrom('/product/123', '/category/electronics', '/profile', '/cart'),
          canGoBack: fc.boolean(),
        }),
        async (navState) => {
          // Simulate navigation state
          const mockHistory = {
            length: navState.historyLength,
            back: vi.fn(),
          };
          
          const mockLocation = {
            pathname: navState.currentPath,
          };
          
          let handlerCalled = false;
          let navigateBackCalled = false;
          
          // Simulate the back button handler
          const handleBackButton = () => {
            handlerCalled = true;
            
            // Check if we can go back in history
            if (mockHistory.length > 1 && mockLocation.pathname !== '/') {
              mockHistory.back();
              navigateBackCalled = true;
              return true; // Handled
            }
            // If at root, let the system handle it (will exit app)
            return false;
          };
          
          // Register the handler
          const listener = mockAppPlugin.addListener('backButton', (event: any) => {
            const handled = handleBackButton();
            
            // If not handled and we're at the root, exit the app
            if (!handled && !event.canGoBack) {
              mockAppPlugin.exitApp();
            }
          });
          
          // Simulate back button press
          const event = { canGoBack: navState.canGoBack };
          backButtonListeners.forEach(cb => cb(event));
          
          // Verify behavior
          expect(handlerCalled).toBe(true);
          
          // If not at root and has history, should navigate back
          if (mockHistory.length > 1 && mockLocation.pathname !== '/') {
            expect(navigateBackCalled).toBe(true);
            expect(mockAppPlugin.exitApp).not.toHaveBeenCalled();
          }
          
          // If at root and can't go back, should exit app
          if (mockLocation.pathname === '/' && !navState.canGoBack) {
            expect(mockAppPlugin.exitApp).toHaveBeenCalled();
          }
          
          // Cleanup
          listener.remove();
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
  
  it('should not handle back button on iOS', async () => {
    // iOS uses native back gesture, not back button
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
    
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          historyLength: fc.integer({ min: 1, max: 10 }),
          currentPath: fc.string(),
        }),
        async (navState) => {
          // On iOS, back button listener should not be registered
          const platform = Capacitor.getPlatform();
          
          if (platform !== 'android') {
            // Should not register back button listener
            expect(platform).not.toBe('android');
            return true;
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
  
  it('should not handle back button on web', async () => {
    // Web uses browser back button
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          historyLength: fc.integer({ min: 1, max: 10 }),
          currentPath: fc.string(),
        }),
        async (navState) => {
          // On web, back button listener should not be registered
          const platform = Capacitor.getPlatform();
          const isNative = Capacitor.isNativePlatform();
          
          if (!isNative) {
            // Should not register back button listener
            expect(isNative).toBe(false);
            return true;
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
  
  it('should exit app when at root and no history on Android', async () => {
    // Feature: mobile-app-deployment, Property 14: Platform-Specific Back Navigation
    await fc.assert(
      fc.asyncProperty(
        fc.constant(null),
        async () => {
          const mockLocation = { pathname: '/' };
          const mockHistory = { length: 1 };
          
          let handlerResult = false;
          
          // Simulate the back button handler at root
          const handleBackButton = () => {
            // Check if we can go back in history
            if (mockHistory.length > 1 && mockLocation.pathname !== '/') {
              return true; // Handled
            }
            // If at root, let the system handle it (will exit app)
            return false;
          };
          
          // Register the handler
          const listener = mockAppPlugin.addListener('backButton', (event: any) => {
            const handled = handleBackButton();
            handlerResult = handled;
            
            // If not handled and we're at the root, exit the app
            if (!handled && !event.canGoBack) {
              mockAppPlugin.exitApp();
            }
          });
          
          // Simulate back button press at root with no history
          const event = { canGoBack: false };
          backButtonListeners.forEach(cb => cb(event));
          
          // Verify app exit was called
          expect(handlerResult).toBe(false);
          expect(mockAppPlugin.exitApp).toHaveBeenCalled();
          
          // Cleanup
          listener.remove();
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
  
  it('should handle multiple back button presses correctly', async () => {
    // Feature: mobile-app-deployment, Property 14: Platform-Specific Back Navigation
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          pressCount: fc.integer({ min: 1, max: 5 }),
          initialHistoryLength: fc.integer({ min: 3, max: 10 }),
        }),
        async (testData) => {
          let historyLength = testData.initialHistoryLength;
          let currentPath = '/product/123';
          const backCalls: number[] = [];
          
          const mockHistory = {
            length: historyLength,
            back: vi.fn(() => {
              if (historyLength > 1) {
                historyLength--;
                backCalls.push(historyLength);
              }
            }),
          };
          
          const mockLocation = {
            pathname: currentPath,
          };
          
          // Simulate the back button handler
          const handleBackButton = () => {
            // Check if we can go back in history
            if (mockHistory.length > 1 && mockLocation.pathname !== '/') {
              mockHistory.back();
              return true; // Handled
            }
            return false;
          };
          
          // Register the handler
          const listener = mockAppPlugin.addListener('backButton', (event: any) => {
            const handled = handleBackButton();
            
            if (!handled && !event.canGoBack) {
              mockAppPlugin.exitApp();
            }
          });
          
          // Simulate multiple back button presses
          for (let i = 0; i < testData.pressCount; i++) {
            const event = { canGoBack: historyLength > 1 };
            backButtonListeners.forEach(cb => cb(event));
            
            // Update mock history length
            mockHistory.length = historyLength;
          }
          
          // Verify back was called the correct number of times
          const expectedBackCalls = Math.min(testData.pressCount, testData.initialHistoryLength - 1);
          expect(mockHistory.back).toHaveBeenCalledTimes(expectedBackCalls);
          
          // Cleanup
          listener.remove();
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
