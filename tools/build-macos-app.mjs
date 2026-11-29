// Builds a MacOS application bundle (.app) from Neutralino build output.
// Pure Node.js: works on Windows, Linux, and MacOS.
//
// Bundle layout:
//   <name>.app/Contents/
//     Info.plist
//     MacOS/bootstrap        - launcher script (CFBundleExecutable)
//     MacOS/main             - Neutralino binary (universal: x64 + arm64)
//     Resources/resources.neu
//     Resources/icon.icns
//
// NOTE: file permissions (executable bit) are NOT preserved on Windows file
// systems, so the bundle must be distributed as a ZIP archive created with
// explicit Unix modes - see `isMacOSExecutable`.

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DEFAULT_MINIMUM_OS = '10.13';

// Launcher: Neutralino looks for resources.neu in the app path,
// which defaults to the binary folder. Point it to Contents/Resources.
// Storage is kept in the user data folder: the app bundle can be read-only
// (e.g. when MacOS runs a downloaded app from a randomized location).
const BOOTSTRAP_SCRIPT = `#!/bin/sh
MACOS_DIR="$(cd "$(dirname "$0")" && pwd)"
CONTENTS_DIR="$(dirname "$MACOS_DIR")"
exec "$MACOS_DIR/main" --path="$CONTENTS_DIR/Resources" --storage-location=system "$@"
`;

// PNG-based ICNS entries: [type, size in pixels]
const ICNS_ENTRIES = [
  ['ic11', 32], // 16x16@2x
  ['ic12', 64], // 32x32@2x
  ['ic07', 128],
  ['ic13', 256], // 128x128@2x
  ['ic08', 256],
  ['ic14', 512], // 256x256@2x
  ['ic09', 512],
  ['ic10', 1024] // 512x512@2x
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// CFBundleShortVersionString must be up to three dot-separated integers
function sanitizeVersion(version) {
  const parts = String(version || '').match(/^\d+(\.\d+){0,2}/);
  return parts ? parts[0] : '1.0.0';
}

// CFBundleIdentifier allows only alphanumerics, hyphens, and periods
function sanitizeBundleId(id) {
  return String(id).replace(/[^A-Za-z0-9.-]/g, '-');
}

function makeInfoPlist({ name, executable, id, version, minimumOS }) {
  const values = {
    CFBundleDevelopmentRegion: 'en',
    CFBundleDisplayName: name,
    CFBundleExecutable: executable,
    CFBundleIconFile: 'icon.icns',
    CFBundleIdentifier: id,
    CFBundleInfoDictionaryVersion: '6.0',
    CFBundleName: name,
    CFBundlePackageType: 'APPL',
    CFBundleShortVersionString: version,
    CFBundleVersion: version,
    LSApplicationCategoryType: 'public.app-category.games',
    LSMinimumSystemVersion: minimumOS
  };
  const strings = Object.entries(values)
    .map(([k, v]) => `  <key>${k}</key>\n  <string>${escapeXml(v)}</string>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${strings}
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>NSAppTransportSecurity</key>
  <dict>
    <key>NSAllowsLocalNetworking</key>
    <true/>
  </dict>
</dict>
</plist>
`;
}

// ICNS file: 'icns' header + chunks of [type, length, PNG data]
async function makeIcns(sourceImage) {
  const { width } = await sharp(sourceImage).metadata();
  const chunks = [];
  for (const [type, size] of ICNS_ENTRIES) {
    // add the largest icon only if the source image is large enough
    if (size === 1024 && width < 1024) {
      continue;
    }
    const png = await sharp(sourceImage)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    const header = Buffer.alloc(8);
    header.write(type, 0, 'ascii');
    header.writeUInt32BE(png.length + 8, 4);
    chunks.push(header, png);
  }
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(8);
  header.write('icns', 0, 'ascii');
  header.writeUInt32BE(body.length + 8, 4);
  return Buffer.concat([header, body]);
}

// Files inside the bundle which must have the executable bit set
export function isMacOSExecutable(relativePath) {
  return /\.app\/Contents\/MacOS\/[^/]+$/.test(relativePath.replace(/\\/g, '/'));
}

/**
 * Builds the .app bundle.
 * @param {object} options
 * @param {string} options.distDir - Neutralino dist folder (with binaries and resources.neu)
 * @param {string} options.binaryName - Neutralino `cli.binaryName`
 * @param {string} options.outputDir - folder to put the .app into
 * @param {string} options.name - application name
 * @param {string} options.id - bundle identifier
 * @param {string} options.version - application version
 * @param {string} [options.minimumOS] - minimal MacOS version
 * @param {string} [options.icon] - path to the source PNG icon
 * @returns {Promise<string>} path to the created .app folder
 */
export async function buildMacOSApp(options) {
  const { distDir, binaryName, outputDir, icon } = options;
  const name = options.name;
  const appDir = path.join(outputDir, `${name}.app`);
  const contentsDir = path.join(appDir, 'Contents');
  const macosDir = path.join(contentsDir, 'MacOS');
  const resourcesDir = path.join(contentsDir, 'Resources');

  const binary = path.join(distDir, `${binaryName}-mac_universal`);
  const resources = path.join(distDir, 'resources.neu');
  for (const file of [binary, resources]) {
    if (!fs.existsSync(file)) {
      throw new Error(`MacOS app: file not found: ${file}`);
    }
  }

  fs.rmSync(appDir, { recursive: true, force: true });
  fs.mkdirSync(macosDir, { recursive: true });
  fs.mkdirSync(resourcesDir, { recursive: true });

  fs.copyFileSync(binary, path.join(macosDir, 'main'));
  fs.writeFileSync(path.join(macosDir, 'bootstrap'), BOOTSTRAP_SCRIPT);
  fs.copyFileSync(resources, path.join(resourcesDir, 'resources.neu'));
  const extensions = path.join(distDir, 'extensions');
  if (fs.existsSync(extensions)) {
    fs.cpSync(extensions, path.join(resourcesDir, 'extensions'), { recursive: true });
  }
  // effective on MacOS and Linux only; ZIP archive sets modes explicitly
  fs.chmodSync(path.join(macosDir, 'main'), 0o755);
  fs.chmodSync(path.join(macosDir, 'bootstrap'), 0o755);

  fs.writeFileSync(path.join(contentsDir, 'Info.plist'), makeInfoPlist({
    name,
    executable: 'bootstrap',
    id: sanitizeBundleId(options.id),
    version: sanitizeVersion(options.version),
    minimumOS: options.minimumOS || DEFAULT_MINIMUM_OS
  }));
  fs.writeFileSync(path.join(contentsDir, 'PkgInfo'), 'APPL????');

  if (icon && fs.existsSync(icon)) {
    fs.writeFileSync(path.join(resourcesDir, 'icon.icns'), await makeIcns(icon));
  } else {
    console.warn(`>>> MacOS app: icon not found (${icon}), using default icon`);
  }

  return appDir;
}
