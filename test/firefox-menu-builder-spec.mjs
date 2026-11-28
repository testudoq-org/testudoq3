/*global describe, it, expect, beforeEach, jasmine*/
import { FakeBrowserAPI } from './utils/fake-chrome-api.mjs';
import FirefoxMenuBuilder from '../src/lib/firefox-menu-builder.mjs';

describe('FirefoxMenuBuilder', function () {
	let underTest, browser, index = 0, clickHandler;
	const DEFAULT_CONTEXTS = ['page', 'selection', 'link', 'editable'],
		lastMenu = function () {
			return browser.menus.create.calls.argsFor(0)[0];
		};

	beforeEach(function () {
		index = 0;
		browser = new FakeBrowserAPI();
		// FirefoxMenuBuilder uses the browser.menus namespace. Reuse the
		// contextMenus spies from FakeBrowserAPI for the menus namespace.
		browser.menus = browser.contextMenus;
		browser.menus.create.and.callFake(() => index++);
		// Firefox removeAll uses a callback style; invoke it so promises resolve.
		browser.menus.removeAll.and.callFake(cb => cb && cb());
		underTest = new FirefoxMenuBuilder(browser);
		clickHandler = browser.menus.onClicked.addListener.calls.mostRecent().args[0];
	});

	describe('rootMenu', function () {
		it('creates a root menu item visible in all contexts', function () {
			underTest.rootMenu('test me');
			expect(browser.menus.create.calls.count()).toBe(1);
			const result = lastMenu();
			expect(result.contexts).toEqual(DEFAULT_CONTEXTS);
			expect(result.title).toBe('test me');
			expect(result.parentId).toBeFalsy();
		});

		it('generates unique IDs for each root menu', function () {
			const id1 = underTest.rootMenu('menu1'),
				id2 = underTest.rootMenu('menu1');
			expect(id1).not.toEqual(id2);
		});
	});

	describe('subMenu', function () {
		it('creates a sub-menu with a parent visible in all contexts', function () {
			underTest.subMenu('test me', 'root');
			expect(browser.menus.create.calls.count()).toBe(1);
			const result = lastMenu();
			expect(result.contexts).toEqual(DEFAULT_CONTEXTS);
			expect(result.title).toBe('test me');
			expect(result.parentId).toBe('root');
		});

		it('generates unique IDs for submenus', function () {
			const id1 = underTest.subMenu('sub1', 'root'),
				id2 = underTest.subMenu('sub1', 'root');
			expect(id1).not.toEqual(id2);
		});
	});

	describe('separator', function () {
		it('creates a separator under a parent with default contexts', function () {
			underTest.separator('root');
			expect(browser.menus.create.calls.count()).toBe(1);
			const result = lastMenu();
			expect(result.contexts).toEqual(DEFAULT_CONTEXTS);
			expect(result.parentId).toBe('root');
			expect(result.type).toBe('separator');
		});

		it('creates a separator with custom contexts when options.contexts is provided', function () {
			const customContexts = ['link', 'editable'],
				result = (underTest.separator('root', { contexts: customContexts }), lastMenu());
			expect(browser.menus.create.calls.count()).toBe(1);
			expect(result.contexts).toEqual(customContexts);
			expect(result.parentId).toBe('root');
			expect(result.type).toBe('separator');
		});

		it('creates a separator with default contexts when options is empty', function () {
			underTest.separator('root', {});
			expect(browser.menus.create.calls.count()).toBe(1);
			const result = lastMenu();
			expect(result.contexts).toEqual(DEFAULT_CONTEXTS);
			expect(result.type).toBe('separator');
		});

		it('generates unique IDs for separators', function () {
			const id1 = underTest.separator('root'),
				id2 = underTest.separator('root');
			expect(id1).not.toEqual(id2);
		});
	});

	describe('menuItem', function () {
		it('creates a menu item with default contexts when value has none', function () {
			underTest.menuItem('test me', 'root', () => {}, 'some value');
			expect(browser.menus.create.calls.count()).toBe(1);
			const result = lastMenu();
			expect(result.contexts).toEqual(DEFAULT_CONTEXTS);
			expect(result.title).toBe('test me');
			expect(result.parentId).toBe('root');
		});

		it('uses contexts from the value object when provided', function () {
			const customContexts = ['selection'],
				result = (underTest.menuItem('test me', 'root', () => {}, { contexts: customContexts }), lastMenu());
			expect(result.contexts).toEqual(customContexts);
		});

		it('passes the tab id and value to the click handler', function () {
			const onClick = jasmine.createSpy('click'),
				menuId = underTest.menuItem('test me', 'root', onClick, 'some value');
			clickHandler({ menuItemId: menuId }, { id: 5 });
			expect(onClick).toHaveBeenCalledWith(5, 'some value');
		});

		it('executes the click handler even without a value', function () {
			const onClick = jasmine.createSpy('click'),
				menuId = underTest.menuItem('test me', 'root', onClick);
			clickHandler({ menuItemId: menuId }, { id: 5 });
			expect(onClick).toHaveBeenCalledWith(5, undefined);
		});
	});

	describe('choice', function () {
		it('creates a radio button menu item', function () {
			underTest.choice('option1', 'root', () => {}, true);
			expect(browser.menus.create.calls.count()).toBe(1);
			const menu = lastMenu();
			expect(menu.type).toBe('radio');
			expect(menu.checked).toBe(true);
			expect(menu.title).toBe('option1');
			expect(menu.parentId).toBe('root');
			expect(menu.contexts).toEqual(DEFAULT_CONTEXTS);
		});

		it('stores and invokes the click handler', function () {
			const onClick = jasmine.createSpy('click'),
				menuId = underTest.choice('option1', 'root', onClick, true);
			clickHandler({ menuItemId: menuId }, { id: 5 });
			expect(onClick).toHaveBeenCalled();
		});
	});

	describe('removeAll', function () {
		it('removes all menu items', async function () {
			await underTest.removeAll();
			expect(browser.menus.removeAll).toHaveBeenCalled();
		});
	});

	describe('selectChoice', function () {
		it('updates radio button checked state', async function () {
			const menuId = 'choice1';
			await underTest.selectChoice(menuId);
			expect(browser.menus.update).toHaveBeenCalledWith(menuId, { checked: true });
		});
	});

	describe('Context-specific standard menu items', function () {
		const contextsToTest = ['page', 'selection', 'link', 'editable'],
			CUSTOMIZE_MENUS_TITLE = 'Customize menus',
			HELP_SUPPORT_TITLE = 'Help/Support',
			SEPARATOR_TYPE = 'separator';

		contextsToTest.forEach(currentContext => {
			describe(`for '${currentContext}' context`, function () {
				let createdItems, mockParentId;

				beforeEach(async function () {
					browser.menus.create.calls.reset();
					mockParentId = `test-parent-for-${currentContext}-${Date.now()}`;

					await underTest.separator(mockParentId, { contexts: [currentContext] });

					await underTest.menuItem(
						CUSTOMIZE_MENUS_TITLE,
						mockParentId,
						jasmine.any(Function),
						{ testValue: 'customize', contexts: [currentContext] }
					);

					await underTest.menuItem(
						HELP_SUPPORT_TITLE,
						mockParentId,
						jasmine.any(Function),
						{ testValue: 'help', contexts: [currentContext] }
					);

					createdItems = browser.menus.create.calls.allArgs().map(args => args[0]);
				});

				it('should create a separator item with the correct type and context', function () {
					const separator = createdItems.find(item => item.type === SEPARATOR_TYPE);
					expect(separator).toBeDefined(`Separator not found for context '${currentContext}'. Created items: ${JSON.stringify(createdItems)}`);
					if (separator) {
						expect(separator.contexts).toEqual([currentContext]);
						expect(separator.parentId).toBe(mockParentId);
					}
				});

				it('should create a "Customize menus" item with the correct title and context', function () {
					const customizeItem = createdItems.find(item => item.title === CUSTOMIZE_MENUS_TITLE);
					expect(customizeItem).toBeDefined(`"${CUSTOMIZE_MENUS_TITLE}" item not found for context '${currentContext}'. Created items: ${JSON.stringify(createdItems)}`);
					if (customizeItem) {
						expect(customizeItem.title).toBe(CUSTOMIZE_MENUS_TITLE);
						expect(customizeItem.contexts).toEqual([currentContext]);
						expect(customizeItem.parentId).toBe(mockParentId);
					}
				});

				it('should create a "Help/Support" item with the correct title and context', function () {
					const helpItem = createdItems.find(item => item.title === HELP_SUPPORT_TITLE);
					expect(helpItem).toBeDefined(`"${HELP_SUPPORT_TITLE}" item not found for context '${currentContext}'. Created items: ${JSON.stringify(createdItems)}`);
					if (helpItem) {
						expect(helpItem.title).toBe(HELP_SUPPORT_TITLE);
						expect(helpItem.contexts).toEqual([currentContext]);
						expect(helpItem.parentId).toBe(mockParentId);
					}
				});
			});
		});
	});
});
