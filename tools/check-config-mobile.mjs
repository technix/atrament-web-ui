import {
  CORDOVA_CONFIG,
  TARGET_PLATFORM
} from './mobile-config.mjs';

// check for missing configuration keys
const missing_keys = Object.keys(CORDOVA_CONFIG).filter((k) => !CORDOVA_CONFIG[k]);
if (missing_keys.length > 0) {
  console.log("[!] ERROR: missing configuration options in atrament.config.json");
  missing_keys.forEach(k => console.log(`- platform.${TARGET_PLATFORM}.${k}`));
  process.exit(1);
}

if (CORDOVA_CONFIG.textZoom !== 'auto' && !/^[1-9]\d*$/.test(CORDOVA_CONFIG.textZoom)) {
  console.log(`[!] ERROR: platform.${TARGET_PLATFORM}.text-zoom in atrament.config.json should be "auto" or a positive whole number (percent), got "${CORDOVA_CONFIG.textZoom}"`);
  process.exit(1);
}
