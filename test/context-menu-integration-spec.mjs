/*global describe, it, expect, beforeEach, jasmine, expectAsync*/
import ContextMenu from '../src/lib/context-menu.mjs';
import { FakeBrowserAPI } from './utils/fake-chrome-api.mjs';

describe('ContextMenu integration (gremlins attack)', function () {
	const GREMLINS_ATTACK_ID = 'testudo-gremlins-attack',
		GREMLINS_TITLE = 'Gremlins attack',
		ALL_CONTEXTS = ['page', 'selection', 'link', 'editable'],
		ROOT_MENU_ID = 'root-1';

	let browserInterface, menuBuilder, processMenuObject, standardConfig, contextMenu;

	/**
	 * Finds the recorded menuItem() call for the gremlins attack item.
	 * @returns {Array} the arguments passed to menuItem for the gremlins item
	 */
	function gremlinsMenuItemCall() {
		return menuBuilder.menuItem.calls.allArgs()
			.find(args => args[0] === GREMLINS_TITLE);
	}

	beforeEach(function () {
		browserInterface = new FakeBrowserAPI();
		browserInterface.storage.local.get.and.returnValue(Promise.resolve({}));
		browserInterface.storage.local.set.and.returnValue(Promise.resolve());
		browserInterface.getOptionsAsync.and.returnValue(Promise.resolve({}));

		menuBuilder = {
			removeAll: jasmine.createSpy('removeAll').and.returnValue(Promise.resolve()),
			rootMenu: jasmine.createSpy('rootMenu').and.returnValue(ROOT_MENU_ID),
			subMenu: jasmine.createSpy('subMenu'),
			separator: jasmine.createSpy('separator'),
			menuItem: jasmine.createSpy('menuItem'),
			choice: jasmine.createSpy('choice'),
			selectChoice: jasmine.createSpy('selectChoice')
		};

		processMenuObject = jasmine.createSpy('processMenuObject')
			.and.returnValue(Promise.resolve());

		standardConfig = { menus: [] };

		contextMenu = new ContextMenu(
			standardConfig,
			browserInterface,
			menuBuilder,
			processMenuObject
		);
	});

	describe('rebuildMenu', function () {
		it('clears existing menus and creates a root menu', async function () {
			await contextMenu.init();
			expect(menuBuilder.removeAll).toHaveBeenCalled();
			expect(menuBuilder.rootMenu).toHaveBeenCalledWith('Testudoq');
		});

		it('builds the standard menu from config via processMenuObject', async function () {
			await contextMenu.init();
			expect(processMenuObject).toHaveBeenCalledWith(
				standardConfig,
				menuBuilder,
				ROOT_MENU_ID,
				jasmine.any(Function)
			);
		});

		it('adds the gremlins attack menu item with the correct id and contexts', async function () {
			await contextMenu.init();
			const call = gremlinsMenuItemCall();
			expect(call).toBeDefined(`Gremlins menu item not created. menuItem calls: ${JSON.stringify(menuBuilder.menuItem.calls.allArgs())}`);
			expect(call[1]).toBe(ROOT_MENU_ID);
			expect(typeof call[2]).toBe('function');
			expect(call[3]).toEqual(jasmine.objectContaining({
				id: GREMLINS_ATTACK_ID,
				contexts: ALL_CONTEXTS
			}));
		});

		it('adds the static footer items (separator, customize, help)', async function () {
			await contextMenu.init();
			expect(menuBuilder.separator).toHaveBeenCalled();
			const titles = menuBuilder.menuItem.calls.allArgs().map(args => args[0]);
			expect(titles).toContain('Customize menus');
			expect(titles).toContain('Help/Support');
		});

		it('adds the gremlins item regardless of the persisted handler type', async function () {
			browserInterface.storage.local.get.and.returnValue(Promise.resolve({
				context_menu_state: { handlerType: 'copy' }
			}));
			await contextMenu.init();
			expect(gremlinsMenuItemCall()).toBeDefined();
		});
	});

	describe('gremlins click handler', function () {
		it('starts the attack through the handler and resolves on success', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.resolve({ success: true }));
			await contextMenu.init();
			const call = gremlinsMenuItemCall(),
				clickHandler = call[2],
				value = call[3];

			await clickHandler(5, value);

			// A successful start must not surface an error message.
			expect(browserInterface.showMessage).not.toHaveBeenCalled();
		});

		it('shows an error message when the attack fails to start', async function () {
			browserInterface.sendMessage.and.returnValue(Promise.reject(new Error('boom')));
			await contextMenu.init();
			const call = gremlinsMenuItemCall(),
				clickHandler = call[2],
				value = call[3];

			// The handler surfaces a user-facing message and re-throws the original error.
			await expectAsync(clickHandler(5, value))
				.toBeRejectedWithError('Tab 5 is not accessible: boom');
			expect(browserInterface.showMessage)
				.toHaveBeenCalledWith('Gremlins attack failed: Tab 5 is not accessible: boom');
		});
	});
});
