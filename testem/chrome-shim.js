/*
 * Test-only shim.
 *
 * The specs exercise modules (e.g. src/lib/logger.mjs) that reference the
 * browser `chrome` global. That global does not exist in a plain test page
 * served by testem, so it is defined here (before the spec bundles load) to
 * keep those modules functional under test. In a real extension `chrome` is
 * provided by the browser.
 */
window.chrome = window.chrome || {};
window.chrome.runtime = window.chrome.runtime || {
	getManifest: function () {
		return {};
	},
	lastError: null
};