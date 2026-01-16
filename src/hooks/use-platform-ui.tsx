import { useEffect, useState } from 'react';
import { StatusBar, Style as StatusBarStyle } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { App as CapApp } from '@capacitor/app';
import { getPlatformInfo, isIOS, isAndroid } from '@/utils/platform';

/**
 * Safe area insets for iOS devices
 */
export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Platform UI configuration
 */
export interface PlatformUIConfig {
  safeAreaInsets: SafeAreaInsets;
  statusBarHeight: number;
  keyboardHeight: number;
  isKeyboardVisible: boolean;
  platformClasses: string[];
}

/**
 * Status bar style options
 */
export type StatusBarStyleOption = 'light' | 'dark' | 'default';

/**
 * Hook to manage platform-specific UI adaptations
 * Handles safe areas, status bar styling, and keyboard management
 */
export function usePlatformUI() {
  const platformInfo = getPlatformInfo();
  
  const [safeAreaInsets, setSafeAreaInsets] = useState<SafeAreaInsets>({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });
  
  const [statusBarHeight, setStatusBarHeight] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  
  // Initialize safe area insets for iOS
  useEffect(() => {
    if (platformInfo.isIOS) {
      // Get safe area insets from CSS environment variables
      const computeSafeAreaInsets = () => {
        const top = parseInt(
          getComputedStyle(document.documentElement)
            .getPropertyValue('--sat')
            .replace('px', '') || '0'
        );
        const right = parseInt(
          getComputedStyle(document.documentElement)
            .getPropertyValue('--sar')
            .replace('px', '') || '0'
        );
        const bottom = parseInt(
          getComputedStyle(document.documentElement)
            .getPropertyValue('--sab')
            .replace('px', '') || '0'
        );
        const left = parseInt(
          getComputedStyle(document.documentElement)
            .getPropertyValue('--sal')
            .replace('px', '') || '0'
        );
        
        setSafeAreaInsets({ top, right, bottom, left });
        setStatusBarHeight(top);
      };
      
      // Compute initial insets
      computeSafeAreaInsets();
      
      // Recompute on orientation change
      window.addEventListener('resize', computeSafeAreaInsets);
      
      return () => {
        window.removeEventListener('resize', computeSafeAreaInsets);
      };
    }
  }, [platformInfo.isIOS]);
  
  // Set up keyboard listeners
  useEffect(() => {
    if (!platformInfo.isNative) return;
    
    let keyboardWillShowListener: any;
    let keyboardWillHideListener: any;
    
    try {
      keyboardWillShowListener = Keyboard.addListener('keyboardWillShow', (info) => {
        setKeyboardHeight(info.keyboardHeight);
        setIsKeyboardVisible(true);
      });
      
      keyboardWillHideListener = Keyboard.addListener('keyboardWillHide', () => {
        setKeyboardHeight(0);
        setIsKeyboardVisible(false);
      });
    } catch (error) {
      console.warn('Failed to set up keyboard listeners:', error);
    }
    
    return () => {
      try {
        keyboardWillShowListener?.remove();
        keyboardWillHideListener?.remove();
      } catch (error) {
        console.warn('Failed to remove keyboard listeners:', error);
      }
    };
  }, [platformInfo.isNative]);
  
  // Generate platform-specific CSS classes
  const platformClasses = [
    `platform-${platformInfo.platform}`,
    platformInfo.isNative ? 'platform-native' : 'platform-web',
    platformInfo.isIOS ? 'ios' : '',
    platformInfo.isAndroid ? 'android' : '',
  ].filter(Boolean);
  
  const config: PlatformUIConfig = {
    safeAreaInsets,
    statusBarHeight,
    keyboardHeight,
    isKeyboardVisible,
    platformClasses,
  };
  
  return config;
}

/**
 * Hook to manage status bar styling
 */
export function useStatusBar(style?: StatusBarStyleOption) {
  const platformInfo = getPlatformInfo();
  
  useEffect(() => {
    if (!platformInfo.isNative) return;
    
    const setStatusBarStyle = async () => {
      try {
        let statusBarStyle: StatusBarStyle;
        
        switch (style) {
          case 'light':
            statusBarStyle = StatusBarStyle.Light;
            break;
          case 'dark':
            statusBarStyle = StatusBarStyle.Dark;
            break;
          default:
            statusBarStyle = StatusBarStyle.Default;
        }
        
        await StatusBar.setStyle({ style: statusBarStyle });
        
        // Set background color for Android
        if (platformInfo.isAndroid) {
          await StatusBar.setBackgroundColor({ 
            color: style === 'dark' ? '#000000' : '#ffffff' 
          });
        }
      } catch (error) {
        console.warn('Failed to set status bar style:', error);
      }
    };
    
    setStatusBarStyle();
  }, [style, platformInfo.isNative, platformInfo.isAndroid]);
}

/**
 * Hook to handle Android back button
 */
export function useAndroidBackButton(handler: () => boolean | void) {
  const platformInfo = getPlatformInfo();
  
  useEffect(() => {
    if (!platformInfo.isAndroid) return;
    
    const backButtonListener = CapApp.addListener('backButton', (event) => {
      // Call the handler and check if it handled the event
      const handled = handler();
      
      // If not handled and we're at the root, exit the app
      if (!handled && !event.canGoBack) {
        CapApp.exitApp();
      }
    });
    
    return () => {
      backButtonListener.remove();
    };
  }, [handler, platformInfo.isAndroid]);
}

/**
 * Hook to apply safe area insets as CSS variables
 */
export function useSafeArea() {
  const { safeAreaInsets } = usePlatformUI();
  
  useEffect(() => {
    // Apply safe area insets as CSS custom properties
    document.documentElement.style.setProperty('--safe-area-top', `${safeAreaInsets.top}px`);
    document.documentElement.style.setProperty('--safe-area-right', `${safeAreaInsets.right}px`);
    document.documentElement.style.setProperty('--safe-area-bottom', `${safeAreaInsets.bottom}px`);
    document.documentElement.style.setProperty('--safe-area-left', `${safeAreaInsets.left}px`);
  }, [safeAreaInsets]);
  
  return safeAreaInsets;
}

/**
 * Hook to manage keyboard behavior
 */
export function useKeyboard() {
  const { keyboardHeight, isKeyboardVisible } = usePlatformUI();
  const platformInfo = getPlatformInfo();
  
  const hideKeyboard = async () => {
    if (!platformInfo.isNative) return;
    
    try {
      await Keyboard.hide();
    } catch (error) {
      console.warn('Failed to hide keyboard:', error);
    }
  };
  
  const showKeyboard = async () => {
    if (!platformInfo.isNative) return;
    
    try {
      await Keyboard.show();
    } catch (error) {
      console.warn('Failed to show keyboard:', error);
    }
  };
  
  return {
    keyboardHeight,
    isKeyboardVisible,
    hideKeyboard,
    showKeyboard,
  };
}

/**
 * Get platform-specific styles for safe area padding
 */
export function getSafeAreaStyles(options?: {
  top?: boolean;
  right?: boolean;
  bottom?: boolean;
  left?: boolean;
}): React.CSSProperties {
  const { top = true, right = true, bottom = true, left = true } = options || {};
  
  if (!isIOS()) {
    return {};
  }
  
  return {
    paddingTop: top ? 'var(--safe-area-top, 0px)' : undefined,
    paddingRight: right ? 'var(--safe-area-right, 0px)' : undefined,
    paddingBottom: bottom ? 'var(--safe-area-bottom, 0px)' : undefined,
    paddingLeft: left ? 'var(--safe-area-left, 0px)' : undefined,
  };
}

/**
 * Get platform-specific header height including safe area
 */
export function getHeaderHeight(): number {
  const platformInfo = getPlatformInfo();
  
  if (platformInfo.isIOS) {
    // iOS: 44px header + safe area top
    const safeAreaTop = parseInt(
      getComputedStyle(document.documentElement)
        .getPropertyValue('--safe-area-top')
        .replace('px', '') || '0'
    );
    return 44 + safeAreaTop;
  }
  
  if (platformInfo.isAndroid) {
    // Android: 56px header (Material Design standard)
    return 56;
  }
  
  // Web: 64px header
  return 64;
}

/**
 * Apply platform-specific theme to status bar based on current theme
 */
export function useStatusBarTheme(isDarkMode: boolean) {
  useStatusBar(isDarkMode ? 'light' : 'dark');
}
