import fs from 'node:fs';

export const TARGET_PLATFORM = process.argv[2] || 'android';

export const DEFAULT_ICON = 'pwa-512x512.png';
export const DEFAULT_ORIENTATION = 'portrait';
export const DEFAULT_TEXT_ZOOM = 100;

export const APP_DIR = 'build/.tmp_standalone';
export const APP_WWW_DIR = `${APP_DIR}/resources`;
export const BUILD_DIR = TARGET_PLATFORM === 'android' ? 'build/.cache_android_build' : 'build/ios';
export const BUILD_WWW_DIR = `${BUILD_DIR}/www`;
export const OUTPUT_DIR = 'build/android';

export const TOOLS_DIR = 'tools/cordova';

export const CORDOVA_PACKAGE_JSON = `${TOOLS_DIR}/package.json.template`;
export const CORDOVA_CONFIG_XML = `${TOOLS_DIR}/config.xml.template`;
export const CORDOVA_BUILD_SH = `${TOOLS_DIR}/build.sh`;
export const CORDOVA_BUILD_JSON = `${TOOLS_DIR}/build.json`;
export const CORDOVA_LOCAL_PLUGINS = `${TOOLS_DIR}/local_plugins`;
export const CORDOVA_ANDROID_FILES = `${TOOLS_DIR}/android_res`;

export const DOCKER_BUILDER = 'frenzytechnix/atrament-android-builder';
export const CONTAINER_NAME = `atrament-android-build-${process.pid}`;

// read Atrament config
const cfg = JSON.parse(fs.readFileSync('atrament.config.json', 'utf8'));

const mobileConfig = cfg.platform?.[TARGET_PLATFORM];

export const CORDOVA_CONFIG = {
  id: mobileConfig?.id,
  name: mobileConfig?.name,
  version: mobileConfig?.version,
  description: mobileConfig?.description,
  author: mobileConfig?.author,
  email: mobileConfig?.email,
  website: mobileConfig?.website,
  icon: `www/${mobileConfig?.icon || DEFAULT_ICON}`,
  splashicon: `www/${mobileConfig?.['splash-icon'] || mobileConfig?.icon || DEFAULT_ICON}`,
  orientation: mobileConfig?.orientation || DEFAULT_ORIENTATION,
  textZoom: String(mobileConfig?.['text-zoom'] ?? DEFAULT_TEXT_ZOOM)
};

export const PACKAGETYPE = mobileConfig?.debug ? 'debug' : 'release';
