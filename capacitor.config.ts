/**
 * Capacitor configuration for wrapping the PWA into native iOS & Android store builds.
 * Requires @capacitor/core, @capacitor/ios, @capacitor/android + store developer accounts
 * (Apple Developer Program & Google Play Console) when publishing to stores.
 */
const config = {
  appId: 'eu.cimas.climbing',
  appName: 'CIMAS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#121926',
    },
    StatusBar: {
      style: 'DARK',
      overlaysWebView: true,
    },
  },
};

export default config;
