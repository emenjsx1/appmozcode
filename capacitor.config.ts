import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'space.mozcodes.app',
  appName: 'MozCodes',
  webDir: 'dist',
  server: {
    // Development server URL (only for development)
    // url: 'http://localhost:8080',
    // cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#ffffff',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'default',
      backgroundColor: '#ffffff',
    },
    Keyboard: {
      resize: 'body',
      style: 'dark',
      resizeOnFullScreen: true,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
  ios: {
    contentInset: 'automatic',
    scheme: 'mozcodes',
  },
  android: {
    buildOptions: {
      // These will be set up later during signing configuration
      // keystorePath: 'release-key.keystore',
      // keystorePassword: process.env.KEYSTORE_PASSWORD,
      // keystoreAlias: 'release-key',
    },
  },
};

export default config;
