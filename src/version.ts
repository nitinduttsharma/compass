// src/version.ts
// Auto-generated version from git tag
// This file is updated at build time

export const VERSION = import.meta.env.VITE_APP_VERSION || 'dev';
export const BUILD_TIME = import.meta.env.VITE_BUILD_TIME || new Date().toISOString();

export const getVersion = (): string => {
  return VERSION;
};

export const getBuildTime = (): string => {
  return BUILD_TIME;
};

export const getFullVersionString = (): string => {
  return `v${VERSION}`;
};
