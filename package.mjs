// package.mjs - Unified browser packager for Testudoq
//
// Produces browser-specific ZIP packages from the common `pack/` build:
//   node package.mjs [chrome|firefox|all]   (default: all)
//
// Output (dist/ is gitignored):
//   dist/chrome/testudoq-<version>-chrome.zip     # zip of pack/ contents
//   dist/firefox/testudoq-<version>-firefox.zip   # zip of Firefox staging dir
//
// <version> is read from pack/manifest.json (single source of truth).
//
// Firefox pipeline: copy pack/ -> dist/firefox/.staging/, run the Firefox
// webpack config (classic IIFE bundles) into the staging dir, transform
// manifest.json for Firefox MV3, zip the staging dir, then remove staging.
// pack/ is never mutated.

import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import webpack from 'webpack';
import firefoxConfig from './webpack.firefox.config.mjs';

const filename = fileURLToPath(import.meta.url),
	dirname = path.dirname(filename),

	packDir = path.resolve(dirname, 'pack'),
	manifestPath = path.join(packDir, 'manifest.json'),

	distDir = path.resolve(dirname, 'dist'),
	distChrome = path.resolve(distDir, 'chrome'),
	distFirefox = path.resolve(distDir, 'firefox'),

	// Firefox staging directory (same path as the Firefox webpack output).
	stagingDir = firefoxConfig.output.path,

	EPOCH = new Date(0);

const validModes = ['chrome', 'firefox', 'all'];
const mode = (process.argv[2] || 'all').toLowerCase();

if (!validModes.includes(mode)) {
	console.error(`❌ Invalid mode: ${process.argv[2]}. Use: ${validModes.join(' | ')}`);
	process.exit(1);
}

console.log(`📦 Packaging Testudoq (mode: ${mode})`);

// --- Preconditions ---------------------------------------------------------

if (!fs.existsSync(packDir) || !fs.existsSync(manifestPath)) {
	console.error(`❌ pack/ is missing or incomplete (${manifestPath} not found).`);
	console.error('   Run "npm run build-extension" first to produce the common build.');
	process.exit(1);
}

let manifest;
try {
	manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch (err) {
	console.error(`❌ Failed to parse pack/manifest.json:`, err);
	process.exit(1);
}

const version = manifest.version;
if (!version) {
	console.error('❌ pack/manifest.json has no "version" field.');
	process.exit(1);
}

console.log(`   version: ${version}`);

// --- Helpers ---------------------------------------------------------------

/**
 * Recursively copy a directory.
 */
async function copyDir(src, dest) {
	await fsp.mkdir(dest, { recursive: true });
	const entries = await fsp.readdir(src, { withFileTypes: true });
	for (const entry of entries) {
		const srcPath = path.join(src, entry.name);
		const destPath = path.join(dest, entry.name);
		if (entry.isDirectory()) {
			await copyDir(srcPath, destPath);
		} else {
			await fsp.copyFile(srcPath, destPath);
		}
	}
}

/**
 * Collect every file and directory under `dir` as { type, rel, abs }.
 */
function collectEntries(dir) {
	const entries = [];

	function walk(currentDir, relPrefix) {
		const list = fs.readdirSync(currentDir, { withFileTypes: true });
		for (const entry of list) {
			const abs = path.join(currentDir, entry.name);
			const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
			if (entry.isDirectory()) {
				entries.push({ type: 'dir', rel, abs });
				walk(abs, rel);
			} else {
				entries.push({ type: 'file', rel, abs });
			}
		}
	}

	walk(dir, '');
	return entries;
}

/**
 * Write a deterministic ZIP of `dir` to `zipPath`.
 * Entries are sorted by relative path and stamped with a fixed timestamp so
 * repeated builds produce byte-identical archives.
 */
async function zipDir(dir, zipPath) {
	const zip = new JSZip();
	const entries = collectEntries(dir);
	entries.sort((a, b) => a.rel.localeCompare(b.rel));

	for (const entry of entries) {
		if (entry.type === 'dir') {
			zip.file(`${entry.rel}/`, null, { date: EPOCH });
		} else {
			const content = await fsp.readFile(entry.abs);
			zip.file(entry.rel, content, { date: EPOCH });
		}
	}

	const buffer = await zip.generateAsync({
		type: 'nodebuffer',
		compression: 'DEFLATE'
	});

	await fsp.mkdir(path.dirname(zipPath), { recursive: true });
	await fsp.writeFile(zipPath, buffer);
}

/**
 * Run a webpack config and resolve/reject on completion.
 */
function runWebpack(config) {
	return new Promise((resolve, reject) => {
		webpack(config, (err, stats) => {
			if (err) {
				reject(err);
				return;
			}
			const info = stats.toString({ chunks: false, colors: false });
			if (stats.hasErrors()) {
				reject(new Error(`Webpack errors:\n${info}`));
				return;
			}
			if (stats.hasWarnings()) {
				console.log(`   ⚠️  Webpack warnings:\n${info}`);
			}
			resolve();
		});
	});
}

/**
 * Transform the Chrome manifest in `pack/` into a Firefox-compatible manifest.
 * Order:
 *   1. background -> { scripts: ["background.js"] }
 *   2. add browser_specific_settings.gecko
 *   3. content_security_policy -> plain extension_pages string
 *   4. drop "type": "module" from every content_scripts entry
 */
function transformFirefoxManifest(manifestPath) {
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

	if (manifest.background) {
		manifest.background = { scripts: ['background.js'] };
	}

	manifest.browser_specific_settings = {
		gecko: {
			id: 'testudoq@testudo.co.nz',
			strict_min_version: '109.0'
		}
	};

	manifest.content_security_policy = "script-src 'self'; object-src 'self';";

	for (const contentScript of manifest.content_scripts || []) {
		delete contentScript.type;
	}

	fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
}

// --- Modes -----------------------------------------------------------------

async function buildChrome() {
	console.log('\n🧩 Building Chrome package...');
	await fsp.mkdir(distChrome, { recursive: true });
	const chromeZip = path.resolve(distChrome, `testudoq-${version}-chrome.zip`);
	await zipDir(packDir, chromeZip);
	console.log(`   ✅ ${chromeZip}`);
}

async function buildFirefox() {
	console.log('\n🦊 Building Firefox package...');

	// Start from a clean staging copy of pack/ (never mutate pack/).
	if (fs.existsSync(stagingDir)) {
		await fsp.rm(stagingDir, { recursive: true, force: true });
	}
	await copyDir(packDir, stagingDir);

	// Firefox webpack build: classic IIFE bundles into the staging dir.
	await runWebpack(firefoxConfig);

	// Firefox manifest transform.
	const stagingManifest = path.join(stagingDir, 'manifest.json');
	transformFirefoxManifest(stagingManifest);

	await fsp.mkdir(distFirefox, { recursive: true });
	const firefoxZip = path.resolve(distFirefox, `testudoq-${version}-firefox.zip`);
	await zipDir(stagingDir, firefoxZip);

	// Remove staging: pack/ remains the authoritative artifact.
	await fsp.rm(stagingDir, { recursive: true, force: true });

	console.log(`   ✅ ${firefoxZip}`);
}

async function main() {
	if (mode === 'chrome' || mode === 'all') {
		await buildChrome();
	}
	if (mode === 'firefox' || mode === 'all') {
		await buildFirefox();
	}
	console.log(`\n🏁 Packaging complete (mode: ${mode})`);
}

main().catch(err => {
	console.error('❌ Packaging failed:', err);
	process.exit(1);
});
