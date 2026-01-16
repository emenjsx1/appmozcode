import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { App as CapApp } from '@capacitor/app';
import {
  usePlatformUI,
  useStatusBar,
  useAndroidBackButton,
  useSafeArea,
  useKeyboard,
  getSafeAreaStyles,
  getHeaderHeight,
} from '@/hooks/use-platform-ui';

// Mock Capacitor plugins
vi.mock('@capacitor/status-bar', () => ({
  StatusBar: {
    setStyle: vi.fn(),
    setBackgroundColor: vi.fn(),
  },
  Style: {
    Light: 'LIGHT',
    Dark: 'DARK',
    Default: 'DEFAULT',
  },
}));

vi.mock('@capacitor/keyboard', () => ({
  Keyboard: {
    addListener: vi.fn(() => ({
      remove: vi.fn(),
    })),
    hide: vi.fn(),
    show: vi.fn(),
  },
}));

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn(),
    exitApp: vi.fn(),
  },
}));

describe('Platform UI Adaptations - Unit Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('usePlatformUI hook', () => {
    it('should return platform-specific classes for iOS', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => usePlatformUI());

      expect(result.current.platformClasses).toContain('platform-ios');
      expect(result.current.platformClasses).toContain('platform-native');
      expect(result.current.platformClasses).toContain('ios');
    });

    it('should return platform-specific classes for Android', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => usePlatformUI());

      expect(result.current.platformClasses).toContain('platform-android');
      expect(result.current.platformClasses).toContain('platform-native');
      expect(result.current.platformClasses).toContain('android');
    });

    it('should return platform-specific classes for web', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

      const { result } = renderHook(() => usePlatformUI());

      expect(result.current.platformClasses).toContain('platform-web');
      expect(result.current.platformClasses).not.toContain('platform-native');
    });

    it('should initialize with zero safe area insets', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => usePlatformUI());

      expect(result.current.safeAreaInsets).toEqual({
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      });
    });

    it('should initialize with keyboard not visible', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => usePlatformUI());

      expect(result.current.isKeyboardVisible).toBe(false);
      expect(result.current.keyboardHeight).toBe(0);
    });
  });

  describe('useStatusBar hook', () => {
    it('should set light status bar style on iOS', async () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      renderHook(() => useStatusBar('light'));

      await waitFor(() => {
        expect(StatusBar.setStyle).toHaveBeenCalledWith({ style: 'LIGHT' });
      });
    });

    it('should set dark status bar style on Android with background color', async () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      renderHook(() => useStatusBar('dark'));

      await waitFor(() => {
        expect(StatusBar.setStyle).toHaveBeenCalledWith({ style: 'DARK' });
        expect(StatusBar.setBackgroundColor).toHaveBeenCalledWith({ color: '#000000' });
      });
    });

    it('should set default status bar style', async () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      renderHook(() => useStatusBar('default'));

      await waitFor(() => {
        expect(StatusBar.setStyle).toHaveBeenCalledWith({ style: 'DEFAULT' });
      });
    });

    it('should not set status bar style on web', async () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

      renderHook(() => useStatusBar('light'));

      // Wait a bit to ensure no calls are made
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(StatusBar.setStyle).not.toHaveBeenCalled();
    });
  });

  describe('useAndroidBackButton hook', () => {
    it('should register back button listener on Android', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const mockHandler = vi.fn(() => true);
      const mockRemove = vi.fn();

      (CapApp.addListener as any).mockReturnValue({ remove: mockRemove });

      const { unmount } = renderHook(() => useAndroidBackButton(mockHandler));

      expect(CapApp.addListener).toHaveBeenCalledWith('backButton', expect.any(Function));

      unmount();
      expect(mockRemove).toHaveBeenCalled();
    });

    it('should not register back button listener on iOS', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const mockHandler = vi.fn(() => true);

      renderHook(() => useAndroidBackButton(mockHandler));

      expect(CapApp.addListener).not.toHaveBeenCalled();
    });

    it('should call handler when back button is pressed', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const mockHandler = vi.fn(() => true);
      let backButtonCallback: any;

      (CapApp.addListener as any).mockImplementation((event: string, callback: any) => {
        if (event === 'backButton') {
          backButtonCallback = callback;
        }
        return { remove: vi.fn() };
      });

      renderHook(() => useAndroidBackButton(mockHandler));

      // Simulate back button press
      act(() => {
        backButtonCallback({ canGoBack: true });
      });

      expect(mockHandler).toHaveBeenCalled();
    });

    it('should exit app when handler returns false and at root', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const mockHandler = vi.fn(() => false);
      let backButtonCallback: any;

      (CapApp.addListener as any).mockImplementation((event: string, callback: any) => {
        if (event === 'backButton') {
          backButtonCallback = callback;
        }
        return { remove: vi.fn() };
      });

      renderHook(() => useAndroidBackButton(mockHandler));

      // Simulate back button press at root
      act(() => {
        backButtonCallback({ canGoBack: false });
      });

      expect(mockHandler).toHaveBeenCalled();
      expect(CapApp.exitApp).toHaveBeenCalled();
    });
  });

  describe('useSafeArea hook', () => {
    it('should apply safe area insets as CSS variables', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      renderHook(() => useSafeArea());

      // Check that CSS variables are set
      expect(document.documentElement.style.getPropertyValue('--safe-area-top')).toBe('0px');
      expect(document.documentElement.style.getPropertyValue('--safe-area-right')).toBe('0px');
      expect(document.documentElement.style.getPropertyValue('--safe-area-bottom')).toBe('0px');
      expect(document.documentElement.style.getPropertyValue('--safe-area-left')).toBe('0px');
    });
  });

  describe('useKeyboard hook', () => {
    it('should provide keyboard control functions', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => useKeyboard());

      expect(result.current.hideKeyboard).toBeDefined();
      expect(result.current.showKeyboard).toBeDefined();
      expect(result.current.isKeyboardVisible).toBe(false);
      expect(result.current.keyboardHeight).toBe(0);
    });

    it('should call Keyboard.hide when hideKeyboard is called', async () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => useKeyboard());

      await act(async () => {
        await result.current.hideKeyboard();
      });

      expect(Keyboard.hide).toHaveBeenCalled();
    });

    it('should call Keyboard.show when showKeyboard is called', async () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const { result } = renderHook(() => useKeyboard());

      await act(async () => {
        await result.current.showKeyboard();
      });

      expect(Keyboard.show).toHaveBeenCalled();
    });
  });

  describe('getSafeAreaStyles function', () => {
    it('should return empty object for non-iOS platforms', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');

      const styles = getSafeAreaStyles();

      expect(styles).toEqual({});
    });

    it('should return safe area styles for iOS', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');

      const styles = getSafeAreaStyles();

      expect(styles).toHaveProperty('paddingTop');
      expect(styles).toHaveProperty('paddingRight');
      expect(styles).toHaveProperty('paddingBottom');
      expect(styles).toHaveProperty('paddingLeft');
    });

    it('should respect options for selective safe area application', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');

      const styles = getSafeAreaStyles({ top: true, bottom: false, left: false, right: false });

      expect(styles.paddingTop).toBeDefined();
      expect(styles.paddingBottom).toBeUndefined();
      expect(styles.paddingLeft).toBeUndefined();
      expect(styles.paddingRight).toBeUndefined();
    });
  });

  describe('getHeaderHeight function', () => {
    it('should return 44px for iOS (without safe area)', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      // Mock getComputedStyle to return 0 for safe area
      const originalGetComputedStyle = window.getComputedStyle;
      window.getComputedStyle = vi.fn().mockReturnValue({
        getPropertyValue: vi.fn().mockReturnValue('0px'),
      });

      const height = getHeaderHeight();

      expect(height).toBe(44);

      window.getComputedStyle = originalGetComputedStyle;
    });

    it('should return 56px for Android', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);

      const height = getHeaderHeight();

      expect(height).toBe(56);
    });

    it('should return 64px for web', () => {
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('web');
      vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);

      const height = getHeaderHeight();

      expect(height).toBe(64);
    });
  });
});
