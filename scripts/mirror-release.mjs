#!/usr/bin/env node
// Copy the five Save Garage release files for the latest upstream release into
// this repository as a release named mirror-v<version>. The SaveWave store uses
// that release only when the upstream GitHub release is not available.

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const token = (process.env.GITHUB_TOKEN || '').trim();
const mirrorRepo = (process.env.MIRROR_REPO || '').trim();
const upstreamRepo = (process.env.UPSTREAM_REPO || 'NotHGM/save-garage').trim();
const apiVersion = '2022-11-28';

// The same five file kinds that the store offers.
const FILE_PATTERNS = [
  { label: 'Windows desktop app', match: /-windows-x64-setup\.exe$/i },
  { label: 'Windows web-based', match: /-windows-x64\.zip$/i },
  { label: 'macOS desktop app', match: /-macos\.dmg$/i },
  { label: 'macOS web-based', match: /-macos\.zip$/i },
  { label: 'Linux', match: /-linux-x64\.tar\.gz$/i },
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function isRepoName(value) {
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': apiVersion,
      'User-Agent': 'SaveWave-mirror',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 300);
    throw new Error(`${options.method || 'GET'} ${url} failed (${res.status}): ${detail}`);
  }
  if (res.status === 204) return null;
  return res.json().catch(() => null);
}

if (!token) fail('GITHUB_TOKEN is not set.');
if (!isRepoName(mirrorRepo)) fail('MIRROR_REPO must be in the form owner/name.');
if (!isRepoName(upstreamRepo)) fail('UPSTREAM_REPO must be in the form owner/name.');

// 1. Find the latest upstream release and its five files.
const upstream = await api(`https://api.github.com/repos/${upstreamRepo}/releases/latest`).catch((err) =>
  fail(`Could not load the latest upstream release: ${err.message}`)
);
const tag = String(upstream.tag_name || '').trim();
if (!/^v?\d+(\.\d+)+$/.test(tag)) fail(`Unexpected upstream release tag: ${tag}`);
const version = tag.replace(/^v/i, '');
// MIRROR_TAG is only for local tests. In normal use the tag is mirror-v<version>.
const mirrorTag = (process.env.MIRROR_TAG || `mirror-v${version}`).trim();
if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,90}$/.test(mirrorTag)) fail(`Unexpected mirror tag: ${mirrorTag}`);

const safePrefix = `/${upstreamRepo}/releases/download/${tag}/`.toLowerCase();
const assets = Array.isArray(upstream.assets) ? upstream.assets : [];
const files = FILE_PATTERNS.map((kind) => {
  const matches = assets.filter((asset) => kind.match.test(String(asset.name || '')));
  if (matches.length !== 1) {
    fail(`Expected one upstream file for ${kind.label}, found ${matches.length}.`);
  }
  const asset = matches[0];
  const url = String(asset.browser_download_url || '');
  let safe = false;
  try {
    const parsed = new URL(url);
    safe =
      parsed.protocol === 'https:' &&
      parsed.hostname === 'github.com' &&
      parsed.pathname.toLowerCase().startsWith(safePrefix) &&
      !parsed.search &&
      !parsed.hash;
  } catch {
    safe = false;
  }
  if (!safe) fail(`Unsafe download link for ${asset.name}.`);
  const digest = typeof asset.digest === 'string' ? asset.digest.trim().toLowerCase() : '';
  if (!/^sha256:[0-9a-f]{64}$/.test(digest)) fail(`No SHA-256 digest for ${asset.name}.`);
  if (!Number.isFinite(asset.size) || asset.size <= 0) fail(`Bad size for ${asset.name}.`);
  return { name: String(asset.name), url, size: asset.size, sha256: digest.slice(7) };
});
console.log(`Upstream release ${tag} has all five files.`);

// 2. Look for an existing mirror release for this version.
const releases = (await api(`https://api.github.com/repos/${mirrorRepo}/releases?per_page=100`)) || [];
const existing = releases.find((release) => release.tag_name === mirrorTag);

function hasAllFiles(release) {
  const list = Array.isArray(release.assets) ? release.assets : [];
  return files.every((file) =>
    list.some((asset) => asset.name === file.name && asset.state === 'uploaded' && asset.size === file.size)
  );
}

if (existing && !existing.draft) {
  if (hasAllFiles(existing)) {
    console.log(`Mirror already has version ${version} (${mirrorTag}) with all five files. Nothing to do.`);
    process.exit(0);
  }
  fail(`Published release ${mirrorTag} exists but its files do not match the upstream release. Check it by hand.`);
}

let release = existing;
if (!release) {
  release = await api(`https://api.github.com/repos/${mirrorRepo}/releases`, {
    method: 'POST',
    body: JSON.stringify({
      tag_name: mirrorTag,
      name: `Save Garage ${version} file mirror`,
      body:
        `Stored copy of the five Save Garage ${version} release files from ${upstreamRepo}. ` +
        'The SaveWave store links these copies only when the upstream GitHub release is not available. ' +
        'File names and SHA-256 fingerprints are unchanged.',
      draft: true,
      prerelease: false,
    }),
  });
  console.log(`Started draft release ${mirrorTag} (${release.id}).`);
} else {
  console.log(`Finishing earlier draft release ${mirrorTag} (${release.id}).`);
}

// 3. Download each file, check its size and fingerprint, then add it to the draft.
for (const file of files) {
  const currentAssets = Array.isArray(release.assets) ? release.assets : [];
  const already = currentAssets.find(
    (asset) => asset.name === file.name && asset.state === 'uploaded' && asset.size === file.size
  );
  if (already) {
    console.log(`Already uploaded: ${file.name}`);
    continue;
  }
  const stale = currentAssets.find((asset) => asset.name === file.name);
  if (stale) {
    await api(`https://api.github.com/repos/${mirrorRepo}/releases/assets/${stale.id}`, { method: 'DELETE' });
  }

  console.log(`Downloading ${file.name} (${(file.size / 1048576).toFixed(1)} MB)...`);
  const res = await fetch(file.url, { headers: { 'User-Agent': 'SaveWave-mirror' } });
  if (!res.ok) fail(`Download failed for ${file.name}: HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length !== file.size) fail(`Size mismatch for ${file.name}: got ${buffer.length}, want ${file.size}.`);
  const got = crypto.createHash('sha256').update(buffer).digest('hex');
  if (got !== file.sha256) fail(`SHA-256 mismatch for ${file.name}. Stop and check upstream.`);

  console.log(`Uploading ${file.name}...`);
  const upload = await fetch(
    `https://uploads.github.com/repos/${mirrorRepo}/releases/${release.id}/assets?name=${encodeURIComponent(file.name)}`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/octet-stream',
        'Content-Length': String(buffer.length),
        'X-GitHub-Api-Version': apiVersion,
        'User-Agent': 'SaveWave-mirror',
      },
      body: buffer,
    }
  );
  if (!upload.ok) {
    const detail = (await upload.text().catch(() => '')).slice(0, 300);
    fail(`Upload failed for ${file.name}: HTTP ${upload.status} ${detail}`);
  }
  const uploaded = await upload.json().catch(() => ({}));
  console.log(`Uploaded: ${uploaded.name || file.name} (${uploaded.state || 'uploaded'})`);
}

// 4. Check all five files are in the draft, then publish it.
const finished = await api(`https://api.github.com/repos/${mirrorRepo}/releases/${release.id}`);
if (!hasAllFiles(finished)) fail('Some files are missing from the draft release. Run again to finish it.');
if (finished.draft) {
  await api(`https://api.github.com/repos/${mirrorRepo}/releases/${release.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ draft: false }),
  });
}
console.log(`Mirror release ${mirrorTag} is ready in ${mirrorRepo} with all five files.`);
