import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.homegolflab.app',
  appName: 'HomeGolf LAB',
  webDir: 'dist',
  // App de pago único, sin anuncios: AdMob queda fuera de las apps nativas (sin su ID en Info.plist, la app se cerraría al abrir).
  includePlugins: ['@capacitor/filesystem'],
  server: { androidScheme: 'https' },
};

export default config;
