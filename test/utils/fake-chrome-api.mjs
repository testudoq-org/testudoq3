/**
 * Fake Chrome API for testing.
 * Provides a minimal implementation of the Chrome extension API.
 * Spies are real Jasmine spies (jasmine.createSpy) so that Jasmine
 * matchers such as toHaveBeenCalledWith and calls.argsFor/count/mostRecent
 * work as expected in both testem (browser) and the Node Jasmine harness.
 */

/* global jasmine */
function createSpy(initialImpl) {
	return jasmine.createSpy('api', initialImpl);
}

function createEvent() {
	return {
		addListener: createSpy(() => {}),
		removeListener: createSpy(() => {})
	};
}

export class FakeBrowserAPI {
	constructor() {
		this.executeScript = createSpy(() => Promise.resolve([{ result: true }]));
		this.sendMessage = createSpy(() => Promise.resolve({ success: true }));
		this.getActiveTabId = createSpy(() => Promise.resolve(1));
		this.showMessage = createSpy(() => {});
		this.openSettings = createSpy(() => {});
		this.openUrl = createSpy(() => {});
		this.addStorageListener = createSpy(() => {});
		this.getOptionsAsync = createSpy(() => Promise.resolve({}));

		// Keep other APIs for potential future use
		this.runtime = {
			onMessage: createEvent()
		};

		this.contextMenus = {
			create: createSpy(() => {}),
			removeAll: createSpy(() => Promise.resolve(undefined)),
			onClicked: createEvent(),
			update: createSpy(() => Promise.resolve(undefined)),
			getAll: createSpy(() => Promise.resolve([]))
		};

		this.tabs = {
			query: createSpy(() => Promise.resolve([{ id: 1 }]))
		};

		this.storage = {
			local: {
				get: createSpy(() => Promise.resolve({})),
				set: createSpy(() => Promise.resolve(undefined)),
				remove: createSpy(() => Promise.resolve(undefined)),
				clear: createSpy(() => Promise.resolve(undefined))
			},
			sync: {
				get: createSpy(() => Promise.resolve({})),
				set: createSpy(() => Promise.resolve(undefined))
			},
			onChanged: createEvent()
		};

		this.permissions = {
			request: createSpy(() => Promise.resolve(true)),
			remove: createSpy(() => Promise.resolve(true)),
			contains: createSpy(() => Promise.resolve(true))
		};
	}
}
