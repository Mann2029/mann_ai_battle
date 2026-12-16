const env = import.meta.env;

export const appConfig = {
  appName: env.VITE_APP_NAME || 'CampusOne AI',
  apiBaseUrl: (env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/+$/, ''),
  defaultLanguage: env.VITE_DEFAULT_LANGUAGE || 'en',
  enableMocks: !env.PROD && env.VITE_ENABLE_MOCKS === 'true',
  enableCampusMap: env.VITE_ENABLE_CAMPUS_MAP === 'true',
} as const;

export const isDemoMode = appConfig.enableMocks;
