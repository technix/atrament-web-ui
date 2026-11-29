import fs from 'node:fs';
import path from 'node:path';
import shell from 'shelljs';
import yazl from 'yazl';
import { buildMacOSApp, isMacOSExecutable } from './build-macos-app.mjs';

const TOOLS_DIR = 'tools/neutralino';
const BUILD_DIR = 'build/.tmp_standalone';
const OUTPUT_DIR = 'build/standalone';

const DEFAULT_MACOS_ICON = 'pwa-512x512.png';

// stop script in case of failures
shell.config.fatal = true;

const cfg = JSON.parse(fs.readFileSync('atrament.config.json', 'utf8'));

const neutralinoConfig = {
  $schema: "https://raw.githubusercontent.com/neutralinojs/neutralinojs/main/schemas/neutralino.config.schema.json",
  applicationId: cfg.short_name || "atrament.neutralino.ui",
  version: cfg.version || "1.0.0",
  defaultMode: "window",
  port: 0,
  documentRoot: "/resources/",
  url: "/",
  enableServer: true,
  enableNativeAPI: true,
  tokenSecurity: "one-time",
  logging: {
    enabled: false
  },
  nativeAllowList: [
    "app.*",
    "storage.*",
    "window.*"
  ],
  modes: {
    window: {
      title: cfg.name || "Atrament UI",
      width: 600,
      height: 800,
      minWidth: 400,
      minHeight: 600,
      center: true,
      fullScreen: false,
      alwaysOnTop: false,
      icon: "/resources/pwa-512x512.png",
      enableInspector: false,
      borderless: false,
      maximize: true,
      hidden: false,
      resizable: true,
      exitProcessOnClose: true
    },
    browser: {
      nativeBlockList: [
        "filesystem.*"
      ]
    }
  },
  cli: {
    binaryName: cfg.name ?  cfg.name.replace(/ /g, '_') : "Atrament_UI",
    resourcesPath: "/resources/",
    extensionsPath: "/extensions/",
    clientLibrary: "/resources/neutralino.js"
  }
};

const binaryName = neutralinoConfig.cli.binaryName;
const macosConfig = cfg.platform?.macos || {};
// characters which are not allowed in file names
const macosAppName = (macosConfig.name || neutralinoConfig.modes.window.title)
  .replace(/[/\\:*?"<>|]/g, '_');

function listFiles(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).replace(/\\/g, '/'));
}

// Creates ZIP archive with explicit Unix file modes, so executables
// stay executable even if the archive is created on Windows.
function makeZip(baseDir, files, zipFile, isExecutable) {
  return new Promise((resolve, reject) => {
    const zipfile = new yazl.ZipFile();
    files.forEach((file) => {
      zipfile.addFile(path.join(baseDir, file), file, {
        mode: isExecutable(file) ? 0o100755 : 0o100644
      });
    });
    zipfile.outputStream
      .pipe(fs.createWriteStream(zipFile))
      .on('close', resolve)
      .on('error', reject);
    zipfile.end();
  });
}

async function makeArchives() {
  const files = listFiles(OUTPUT_DIR);
  const resources = files.filter((f) => f.startsWith(`${binaryName}/`) && f.endsWith('.neu'));
  const isUnixBinary = (f) => /-(linux|mac)_[^/]+$/.test(f) || isMacOSExecutable(f);
  const archives = {
    linux: [...files.filter((f) => /-linux_[^/]+$/.test(f)), ...resources],
    mac: [...files.filter((f) => /-mac_[^/]+$/.test(f)), ...resources],
    'mac-app': files.filter((f) => f.startsWith(`${macosAppName}.app/`)),
    windows: [...files.filter((f) => /-win_[^/]+$/.test(f)), ...resources]
  };
  for (const [platform, platformFiles] of Object.entries(archives)) {
    await makeZip(
      OUTPUT_DIR,
      platformFiles,
      path.join(OUTPUT_DIR, `${binaryName}-${platform}.zip`),
      isUnixBinary
    );
  }
}


// 1. Create config file

if (!fs.existsSync(TOOLS_DIR)) {
  console.log(`>>> Create tools directory ${TOOLS_DIR}`);
  fs.mkdirSync(TOOLS_DIR);
}
console.log('>>> Generate neutralino.config.json');
fs.writeFileSync(
  `${TOOLS_DIR}/neutralino.config.json`,
  JSON.stringify(neutralinoConfig, undefined, "  ")
);


// 2. Download Neutralino binaries, if needed

if (!fs.existsSync(`${TOOLS_DIR}/bin`)) {
  console.log('>>> Download Neutralino binaries');
  shell.pushd('-q', TOOLS_DIR);
  shell.exec('npx neu update');
  shell.popd('-q');

  if (!fs.existsSync(`${TOOLS_DIR}/bin`)) {
    console.error("Failed to install Neutralino");
    process.exit(1);
  }
}

// 3. Copy Neutralino files to build dir

console.log('>>> Copy Neutralino binaries to build dir');
shell.cp('-rf', `${TOOLS_DIR}/*`, BUILD_DIR);

// 4. Neutralino build
console.log('>>> Building Neutralino app');
shell.pushd('-q', BUILD_DIR);
shell.exec('neu build');
shell.popd('-q');
if (fs.existsSync(OUTPUT_DIR)) {
  shell.rm('-rf', OUTPUT_DIR);
}
shell.mkdir('-p', OUTPUT_DIR);
shell.mv(`${BUILD_DIR}/dist/*`, OUTPUT_DIR);

// 5. MacOS application bundle
console.log('>>> Building MacOS application bundle');
await buildMacOSApp({
  distDir: path.join(OUTPUT_DIR, binaryName),
  binaryName,
  outputDir: OUTPUT_DIR,
  name: macosAppName,
  id: macosConfig.id || neutralinoConfig.applicationId,
  version: macosConfig.version || neutralinoConfig.version,
  minimumOS: macosConfig['minimum-os'],
  icon: path.join(BUILD_DIR, 'resources', macosConfig.icon || DEFAULT_MACOS_ICON)
});
shell.rm('-rf', BUILD_DIR);

console.log('>>> Creating archives');
await makeArchives();

console.log('>>> Standalone build complete.');
