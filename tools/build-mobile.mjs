import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import shell from 'shelljs';
import Mustache from 'mustache';

import {
  TARGET_PLATFORM,
  APP_DIR,
  APP_WWW_DIR,
  BUILD_DIR,
  BUILD_WWW_DIR,
  OUTPUT_DIR,
  CORDOVA_PACKAGE_JSON,
  CORDOVA_CONFIG_XML,
  CORDOVA_BUILD_SH,
  CORDOVA_BUILD_JSON,
  CORDOVA_LOCAL_PLUGINS,
  CORDOVA_ANDROID_FILES,
  DOCKER_BUILDER,
  CONTAINER_NAME,
  CORDOVA_CONFIG,
  PACKAGETYPE
} from './mobile-config.mjs';

/*
Example Android configuration in atrament.config.json:

  "platform": {
    "android": {
      "id": "demo.ink.atrament",
      "name": "Atrament Web UI demo",
      "description": "Atrament Web UI - shell for Ink games",
      "version": "1.0.0",
      "author": "Serhii Mozhaiskyi",
      "email": "sergei.mozhaisky@gmail.com",
      "website": "https://atrament.ink/"
    }
  }

  Additional keys:
  * "orientation": "landscape" (portrait by default)
  * "debug": true (if set, the app is built with debug support)
  * "icon": Android app screen icon, relative to the game folder
    (uses 'pwa-512x512.png' if not set)
  * "splash-icon": Android splash screen icon, relative to the game folder
    (uses the default app icon if not set)
  * "text-zoom": Android WebView text zoom, in percent (100 by default, the same
    as Chrome) or "auto" to follow the system font size setting

*/

// const UID = process.getuid();
// const GID = process.getgid();

// stop script in case of failures
shell.config.fatal = true;

let CLEARBUILD = "";

function prepareMobileBuild() {
  if (!fs.existsSync(BUILD_DIR)) {
    fs.mkdirSync(BUILD_DIR);
  } else if (fs.existsSync(`${BUILD_DIR}/package.json`)) {
    // check if package name was changed
    const existingConfig = JSON.parse(fs.readFileSync(`${BUILD_DIR}/package.json`, 'utf8'));
    if (existingConfig.name !== CORDOVA_CONFIG.id) {
      CLEARBUILD = 'clear'; // remove cached Android build
    }
  }
  if (!fs.existsSync(BUILD_WWW_DIR)) {
    fs.mkdirSync(BUILD_WWW_DIR);
  }
  console.log('>>> Move app files to build dir');
  shell.mv('-f', `${APP_WWW_DIR}/*`, `${BUILD_WWW_DIR}`);
  console.log('>>> Configuring Cordova project');
  const packageTemplate = fs.readFileSync(CORDOVA_PACKAGE_JSON, 'utf8');
  const packageJson = JSON.parse(Mustache.render(packageTemplate, CORDOVA_CONFIG));
  const existingPackageJson = !CLEARBUILD && fs.existsSync(`${BUILD_DIR}/package.json`)
    ? JSON.parse(fs.readFileSync(`${BUILD_DIR}/package.json`, 'utf8'))
    : {};
  fs.writeFileSync(
    `${BUILD_DIR}/package.json`,
    JSON.stringify({ ...existingPackageJson, ...packageJson }, null, 2)
  );
  const configTemplate = fs.readFileSync(CORDOVA_CONFIG_XML, 'utf8');
  fs.writeFileSync(
    `${BUILD_DIR}/config.xml`,
    Mustache.render(configTemplate, CORDOVA_CONFIG)
  );
  shell.rm('-rf', `${BUILD_DIR}/local_plugins`);
  shell.cp('-R', CORDOVA_LOCAL_PLUGINS, `${BUILD_DIR}/local_plugins`);
  if (TARGET_PLATFORM === 'android') {
    shell.cp('-f', CORDOVA_BUILD_SH, BUILD_DIR);
    shell.cp('-f', CORDOVA_BUILD_JSON, BUILD_DIR);
    shell.rm('-rf', `${BUILD_DIR}/android_res`);
    shell.cp('-R', CORDOVA_ANDROID_FILES, `${BUILD_DIR}/android_res`);
  }
}

function copyAndroidPackages() {
  const builtPackages = [];
  const packageName = `${CORDOVA_CONFIG.id}-${PACKAGETYPE}`;

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR);
  }
  const APK_FILE = `${BUILD_DIR}/platforms/android/app/build/outputs/apk/${PACKAGETYPE}/app-${PACKAGETYPE}.apk`;
  const APK_OUTPUT = `${OUTPUT_DIR}/${packageName}.apk`;
  if (fs.existsSync(APK_FILE)) {
    console.log(`>>> Copying APK (standalone Android package) to ${OUTPUT_DIR}`);
    shell.cp('-f', APK_FILE, APK_OUTPUT);
    builtPackages.push(APK_OUTPUT);
  }
  const AAB_FILE = `${BUILD_DIR}/platforms/android/app/build/outputs/bundle/${PACKAGETYPE}/app-${PACKAGETYPE}.aab`;
  const AAB_OUTPUT = `${OUTPUT_DIR}/${packageName}.aab`;
  if (fs.existsSync(AAB_FILE)) {
    console.log(`>>> Copying AAB (bundle for Play Store) to ${OUTPUT_DIR}`);
    shell.cp('-f', AAB_FILE, AAB_OUTPUT);
    builtPackages.push(AAB_OUTPUT);
  }
  const MAPPING_FILE = `${BUILD_DIR}/platforms/android/app/build/outputs/mapping/${PACKAGETYPE}/mapping.txt`;
  const MAPPING_OUTPUT = `${OUTPUT_DIR}/${packageName}-mapping.txt`;
  if (fs.existsSync(MAPPING_FILE)) {
    console.log(`>>> Copying R8 mapping file to ${OUTPUT_DIR}`);
    shell.cp('-f', MAPPING_FILE, MAPPING_OUTPUT);
    builtPackages.push(MAPPING_OUTPUT);
  }
  return builtPackages;
}

function cleanup() {
  shell.rm('-rf', APP_DIR);
  shell.rm('-rf', BUILD_WWW_DIR);
}


function fail(stage, message) {
  console.log('');
  console.error(`[!] ERROR: ${stage}`);
  if (message) console.error(`    ${message}`);
  process.exit(1);
}

// Run docker CLI and resolve with its exit code
function docker(args, { quiet = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { stdio: quiet ? 'ignore' : 'inherit' });
    child.on('error', reject);
    child.on('close', resolve);
  });
}

async function checkDocker() {
  let code;
  try {
    code = await docker(['info'], { quiet: true });
  } catch (err) {
    if (err.code === 'ENOENT') {
      fail('Docker is not installed.', 'Install Docker Desktop: https://www.docker.com/products/docker-desktop/');
    }
    fail('Cannot run Docker.', err.message);
  }
  if (code !== 0) {
    fail(
      'Cannot connect to Docker.',
      'Is Docker Desktop running? Start it, wait until it reports "Engine running", then try again.'
    );
  }
}

async function pullBuilder() {
  console.log(`>>> Pulling Docker image ${DOCKER_BUILDER}`);
  const code = await docker(['pull', `${DOCKER_BUILDER}:latest`]);
  if (code !== 0) {
    fail(`Could not pull Docker image ${DOCKER_BUILDER}.`, 'Check your internet connection and try again.');
  }
}

async function runAndroidBuild() {
  console.log('>>> Starting Cordova builder');
  const projectPath = path.resolve(process.cwd(), BUILD_DIR);

  process.on('SIGINT', () => {
    process.stdout.write('Stopping Docker container... ');
    spawnSync('docker', ['stop', CONTAINER_NAME], { stdio: 'ignore' });
    console.log('Done.');
    cleanup();
    process.exit(130);
  });

  const code = await docker([
    'run', '--rm', '--init',
    '--name', CONTAINER_NAME,
    '-v', `${projectPath}:/app`,
    '-e', `ORGNAME=${CORDOVA_CONFIG.author.replaceAll(' ', '_')}`,
    '-e', `PACKAGETYPE=${PACKAGETYPE}`,
    '-e', `CLEARBUILD=${CLEARBUILD}`,
    DOCKER_BUILDER,
    'bash', '-c', '/app/build.sh'
  ]);

  cleanup();
  if (code !== 0) {
    fail('Android build failed.', `Builder exited with code ${code}.`);
  }
  const builtPackages = copyAndroidPackages();
  console.log('>>> Android build successful.');
  builtPackages.forEach(p => console.log(`* ${p}`));
}

// ============================================================================================


// check for missing configuration keys is performed by check-config-mobile.mjs


if (TARGET_PLATFORM === 'ios') {
  console.log('>>> Preparing build.');
  // prepare Cordova project for iOS
  prepareMobileBuild();
  shell.pushd('-q', BUILD_DIR);
  shell.exec('npm install cordova');
  if (!fs.existsSync(`platforms/ios`)) {
    shell.exec('npx cordova platform add ios');
  }
  shell.popd('-q');
  shell.rm('-rf', APP_DIR);
  console.log(`>>> Cordova project for iOS created in ${BUILD_DIR} folder.`);
  console.log('>>> See Cordova documentation on building app for iOS: https://cordova.apache.org/docs/en/latest/guide/platforms/ios/index.html');
  process.exit(0);
}

console.log('>>> Starting Android build.');
await checkDocker();
await pullBuilder();
prepareMobileBuild();
await runAndroidBuild();

