/*global describe, it, expect, beforeEach, jasmine, expectAsync*/
import GremlinsAttackHandler from '../src/lib/gremlins-attack-handler.mjs';
import { FakeBrowserAPI } from './utils/fake-chrome-api.mjs';

describe('GremlinsAttackHandler', function () {
	let handler, browserInterface, tabId;

	beforeEach(function () {
		browserInterface = new FakeBrowserAPI();
		tabId = 123;
		handler = GremlinsAttackHandler;
		// Default mock for sendMessage to avoid unhandled rejections
		browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));
	});

	describe('getValidOptions', function () {
		it('returns valid strategies', function () {
			const options = handler.getValidOptions();
			expect(options.strategies).toEqual(['distribution', 'allTogether', 'bySpecies']);
		});

		it('returns valid species', function () {
			const options = handler.getValidOptions();
			expect(options.species).toEqual(['clicker', 'toucher', 'formFiller', 'scroller', 'typer']);
		});

		it('returns valid mogwais', function () {
			const options = handler.getValidOptions();
			expect(options.mogwais).toEqual(['alert', 'fps', 'gizmo']);
		});

		it('returns duration limits', function () {
			const options = handler.getValidOptions();
			expect(options.durationLimits).toEqual({ min: 1, max: 300 });
		});
	});

	describe('start', function () {
		it('throws error when browserInterface is missing', async function () {
			await expectAsync(handler.start(null, tabId))
				.toBeRejectedWithError('browserInterface is required');
		});

		it('throws error when tab is not accessible', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.reject(new Error('Tab not found')));
			await expectAsync(handler.start(browserInterface, tabId))
				.toBeRejectedWithError('Tab 123 is not accessible: Tab not found');
		});

		it('gets active tab when tabId not provided', async function () {
			browserInterface.getActiveTabId.and.returnValue(Promise.resolve(456));
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await handler.start(browserInterface, null, {});

			expect(browserInterface.getActiveTabId).toHaveBeenCalled();
		});

		it('validates config and rejects invalid duration', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await expectAsync(handler.start(browserInterface, tabId, { attackDuration: 0 }))
				.toBeRejectedWithError(/Attack duration must be between 1 and 300 seconds/);
		});

		it('validates config and rejects invalid species', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await expectAsync(handler.start(browserInterface, tabId, { species: ['invalid'] }))
				.toBeRejectedWithError(/Invalid species: invalid/);
		});

		it('validates config and rejects invalid mogwais', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await expectAsync(handler.start(browserInterface, tabId, { mogwais: ['invalid'] }))
				.toBeRejectedWithError(/Invalid mogwais: invalid/);
		});

		it('validates config and rejects invalid strategy', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await expectAsync(handler.start(browserInterface, tabId, { strategy: 'invalid' }))
				.toBeRejectedWithError(/Invalid strategy: invalid\. Must be one of: distribution, allTogether, bySpecies/);
		});

		it('sends startGremlins message with validated config', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await handler.start(browserInterface, tabId, { attackDuration: 30 });

			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, {
				command: 'startGremlins',
				config: jasmine.objectContaining({
					attackDuration: 30,
					species: ['clicker', 'toucher', 'formFiller', 'scroller', 'typer'],
					mogwais: ['alert', 'fps', 'gizmo'],
					strategy: 'distribution'
				})
			});
		});

		it('rejects when attack already in progress', async function () {
			browserInterface.sendMessage
				.and.callFake((tab, msg) => {
					if (msg.command === 'getGremlinsState') {
						return Promise.resolve({ attacking: true });
					}
					return Promise.resolve({ success: true });
				});

			await expectAsync(handler.start(browserInterface, tabId, {}))
				.toBeRejectedWithError('An attack is already in progress on this tab');
		});
	});

	describe('stop', function () {
		it('throws error when browserInterface is missing', async function () {
			await expectAsync(handler.stop(null, tabId))
				.toBeRejectedWithError('Invalid parameters: browserInterface and tabId are required');
		});

		it('throws error when tabId is missing', async function () {
			await expectAsync(handler.stop(browserInterface, null))
				.toBeRejectedWithError('Invalid parameters: browserInterface and tabId are required');
		});

		it('returns notRunning when no attack in progress', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ attacking: false }));

			const result = await handler.stop(browserInterface, tabId);

			expect(result).toEqual({ status: 'notRunning' });
		});

		it('sends stopGremlins message when attack in progress', async function () {
			browserInterface.sendMessage
				.and.callFake((tab, msg) => {
					if (msg.command === 'getGremlinsState') {
						return Promise.resolve({ attacking: true });
					}
					if (msg.command === 'stopGremlins') {
						return Promise.resolve({ success: true });
					}
					return Promise.resolve({});
				});

			const result = await handler.stop(browserInterface, tabId);

			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, { command: 'stopGremlins' });
			expect(result).toEqual({ success: true, status: 'stopped' });
		});
	});

	describe('config validation', function () {
		it('uses default config when no options provided', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await handler.start(browserInterface, tabId, {});

			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, {
				command: 'startGremlins',
				config: jasmine.objectContaining({
					attackDuration: 15,
					species: ['clicker', 'toucher', 'formFiller', 'scroller', 'typer'],
					mogwais: ['alert', 'fps', 'gizmo'],
					strategy: 'distribution'
				})
			});
		});

		it('merges provided config with defaults', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await handler.start(browserInterface, tabId, { attackDuration: 60, strategy: 'allTogether' });

			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, {
				command: 'startGremlins',
				config: jasmine.objectContaining({
					attackDuration: 60,
					strategy: 'allTogether',
					species: ['clicker', 'toucher', 'formFiller', 'scroller', 'typer'],
					mogwais: ['alert', 'fps', 'gizmo']
				})
			});
		});

		it('accepts valid custom species array', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await handler.start(browserInterface, tabId, { species: ['clicker', 'typer'] });

			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, {
				command: 'startGremlins',
				config: jasmine.objectContaining({
					species: ['clicker', 'typer']
				})
			});
		});

		it('accepts valid custom mogwais array', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await handler.start(browserInterface, tabId, { mogwais: ['fps'] });

			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, {
				command: 'startGremlins',
				config: jasmine.objectContaining({
					mogwais: ['fps']
				})
			});
		});

		it('rejects empty species array', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));

			await expectAsync(handler.start(browserInterface, tabId, { species: [] }))
				.toBeRejectedWithError(/At least one species must be selected/);
		});
	});
});
