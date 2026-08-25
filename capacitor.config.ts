import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tomocotv.app',
  appName: 'TomocoTV',
  webDir: 'public',
  server: {
    url: 'https://tomocotv.vercel.app',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0a0d14',
  },
};

export default config;
