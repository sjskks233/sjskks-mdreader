import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sjskks.mdreader',
  appName: 'sjskks mdreader',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#fafaf8',
    allowMixedContent: false,
  },
};

export default config;
