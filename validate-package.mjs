// validate-package.mjs - Validate the browser ZIP packages produced by package.mjs
//
// Asserts:
//   - dist/chrome/testudoq-<version>-chrome.zip and
//     dist/firefox/testudoq-<version>-firefox.zip exist
//   - each ZIP contains manifest.json at the archive root
//   - Chrome manifest keeps background.service_worker + type: module
//   - Firefox manifest uses background.scripts, has browser_specific_settings.gecko.id,
//     no service_worker, and no "type": "module" on content_scripts
//
// Usage: node validate-package.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const filename = fileURLToPath(import.meta.url),
	dirname = path.dirname(filename),

	packManifestPath = path.resolve(dirname, 'pack', 'manifest.json'),
	distDir = path.resolve(dirname, 'dist');

let failures = 0;

function fail(message) {
	console.error(`   ❌ ${message}`);
	failures += 1;
}

function ok(message) {
	console.log(`   ✅ ${message}`);
}

// --- Read version from the single source of truth --------------------------

if (!fs.existsSync(packManifestPath)) {
	console.error(`❌ pack/manifest.json not found: run "npm run build-extension" first`);
	process.exit(1);
}

const packManifest = JSON.parse(fs.readFileSync(packManifestPath, 'utf8'));
const version = packManifest.version;
if (!version) {
	console.error('❌ pack/manifest.json has no "version" field');
	process.exit(1);
}

const chromeZip = path.resolve(distDir, 'chrome', `testudoq-${version}-chrome.zip`);
const firefoxZip = path.resolve(distDir, 'firefox', `testudoq-${version}-firefox.zip`);

// --- ZIP reading helper ----------------------------------------------------

async function readZipManifest(zipPath, label) {
	if (!fs.existsSync(zipPath)) {
		fail(`${label}: ZIP not found at ${zipPath}`);
		return null;
	}
	const zip = await JSZip.loadAsync(fs.readFileSync(zipPath));
	const manifestFile = zip.files['manifest.json'];
	if (!manifestFile) {
		fail(`${label}: manifest.json not at the archive root`);
		return null;
	}
	return JSON.parse(await manifestFile.async('text'));
}

// --- Chrome validation -----------------------------------------------------

(async () => {
	console.log('\n🔍 Validating Chrome package...');
	const chromeManifest = await readZipManifest(chromeZip, 'Chrome');
	if (chromeManifest) {
		ok('manifest.json present at archive root');
		if (
			chromeManifest.background &&
			chromeManifest.background.service_worker === 'background.mjs' &&
			chromeManifest.background.type === 'module'
		) {
			ok('background.service_worker = background.mjs + type: module');
		} else {
			fail('background not configured as Chrome MV3 service worker module');
		}
	}

	// --- Firefox validation ------------------------------------------------

	console.log('\n🔍 Validating Firefox package...');
	const firefoxManifest = await readZipManifest(firefoxZip, 'Firefox');
	if (firefoxManifest) {
		ok('manifest.json present at archive root');

		if (
			firefoxManifest.background &&
			Array.isArray(firefoxManifest.background.scripts) &&
			firefoxManifest.background.scripts.includes('background.js')
		) {
			ok('background.scripts contains background.js');
		} else {
			fail('background.scripts missing or does not include background.js');
		}

		if (firefoxManifest.background && firefoxManifest.background.service_worker) {
			fail('background.service_worker must be absent for Firefox');
		} else {
			ok('background.service_worker absent');
		}

		if (
			firefoxManifest.browser_specific_settings &&
			firefoxManifest.browser_specific_settings.gecko &&
			firefoxManifest.browser_specific_settings.gecko.id
		) {
			ok('browser_specific_settings.gecko.id present');
		} else {
			fail('browser_specific_settings.gecko.id missing');
		}

		const typed = (firefoxManifest.content_scripts || []).some(
			cs => cs.type === 'module'
		);
		if (typed) {
			fail('content_scripts still declare type: module');
		} else {
			ok('content_scripts have no type: module');
		}
	}

	// --- Summary -----------------------------------------------------------

	console.log('\n🏁 Package validation completed');
	if (failures > 0) {
		console.error(`\n❌ ${failures} check(s) failed`);
		process.exit(1);
	} else {
		console.log('\n✅ All package checks passed');
	}
})();
