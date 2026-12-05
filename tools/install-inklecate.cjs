const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const yauzl = require('yauzl');

const user = 'inkle';
const repo = 'ink';
const outputdir = path.resolve('./tools/inklecate');

const platforms = {
  win32: 'windows',
  linux: 'linux',
  darwin: 'mac'
}

async function fetchLatestAsset(platform) {
  const headers = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'atrament-web-ui' };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  // "latest" excludes drafts and prereleases
  const response = await fetch(`https://api.github.com/repos/${user}/${repo}/releases/latest`, { headers });
  if (!response.ok) {
    throw new Error(`Failed to get latest release: ${response.status} ${response.statusText}`);
  }
  const release = await response.json();
  const asset = release.assets.find((a) => a.name.includes(platform));
  if (!asset) {
    throw new Error(`No asset for platform "${platform}" in release ${release.tag_name}`);
  }
  return asset;
}

async function downloadFile(url, destination) {
  const response = await fetch(url, { headers: { 'User-Agent': 'atrament-web-ui' } });
  if (!response.ok) {
    throw new Error(`Failed to download ${url}: ${response.status} ${response.statusText}`);
  }
  await fs.promises.writeFile(destination, Buffer.from(await response.arrayBuffer()));
}

function extractZip(zipPath, destination) {
  return new Promise((resolve, reject) => {
    yauzl.open(zipPath, { lazyEntries: true }, (err, zipfile) => {
      if (err) {
        return reject(err);
      }
      const fail = (e) => {
        zipfile.close();
        reject(e);
      };
      zipfile.on('error', fail);
      zipfile.on('end', resolve);
      zipfile.on('entry', async (entry) => {
        try {
          const target = path.resolve(destination, entry.fileName);
          // protect against "zip slip"
          if (target !== destination && !target.startsWith(destination + path.sep)) {
            throw new Error(`Illegal path in archive: ${entry.fileName}`);
          }
          if (entry.fileName.endsWith('/')) {
            await fs.promises.mkdir(target, { recursive: true });
          } else {
            await fs.promises.mkdir(path.dirname(target), { recursive: true });
            const stream = await new Promise((res, rej) => {
              zipfile.openReadStream(entry, (e, s) => (e ? rej(e) : res(s)));
            });
            await pipeline(stream, fs.createWriteStream(target));
          }
          zipfile.readEntry();
        } catch (e) {
          fail(e);
        }
      });
      zipfile.readEntry();
    });
  });
}

async function downloadInklecate(platform) {
  const asset = await fetchLatestAsset(platform);
  await fs.promises.mkdir(outputdir, { recursive: true });
  const zipPath = path.join(outputdir, asset.name);
  try {
    await downloadFile(asset.browser_download_url, zipPath);
    await extractZip(zipPath, outputdir);
  } finally {
    await fs.promises.rm(zipPath, { force: true });
  }
  if (platform !== 'windows') {
    await fs.promises.chmod(path.join(outputdir, 'inklecate'), '755');
  }
}

async function main() {
  const env = os.platform();
  const platform = platforms[env];
  if (platform) {
    try {
      await downloadInklecate(platform);
    } catch (e) {
      console.error(e);
    }
  } else {
    console.warn(`Inklecate is not available for platform: ${env}. Atrament UI will use JS compiler instead.`);
  }
}

main();
