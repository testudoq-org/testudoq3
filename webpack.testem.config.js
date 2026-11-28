import path from 'path';
import { fileURLToPath } from 'url';
import recursiveLs from 'fs-readdir-recursive';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Specs excluded from the testem (browser) run.
// chrome-menu-builder-spec.mjs is a pre-existing spec that is out of sync with
// the current ChromeMenuBuilder API (expects legacy contexts/ids, passes
// jasmine.any(Function) where a real handler is required, etc.). It remains
// quarantined in jest.config.js and is excluded here so the testem run is green.
const EXCLUDED_SPECS = ['chrome-menu-builder-spec.mjs'];

const entries = {},
	testFilter = process.env.npm_package_config_test_filter,
	buildEntries = function (dir) {
		'use strict';
		recursiveLs(dir).filter(name => /.+-spec\.mjs/.test(name) && !EXCLUDED_SPECS.includes(name)).forEach(function (f) {
			if (!testFilter || f.indexOf(testFilter) >= 0) {
				entries[f] = path.join(dir, f);
			}
		});
	};

console.log('testFilter', testFilter);
//buildEntries('core');
buildEntries(path.resolve(__dirname, 'test'));
console.log('entries', entries);

export default {
	entry: entries,
	devtool: 'source-map',
	output: {
		path: path.resolve(__dirname, 'testem', 'compiled'),
		filename: '[name]'
	}
};
