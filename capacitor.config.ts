const config = {
  appId: 'com.timberbastion.fortress',
  appName: 'Timber Bastion',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  ios: {
    contentInset: 'always',
    preferredContentMode: 'mobile',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#132217',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#132217',
      showSpinner: false,
    },
    AdMob: {
      initializeForTesting: false,
    },
  },
};

export default config;
