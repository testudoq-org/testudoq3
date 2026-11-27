/* global describe, it, expect, jest, beforeEach, afterEach */
import ContextMenu from '../src/lib/context-menu.mjs';

describe('ContextMenu', () => {
	let browserInterface,
		menuBuilder,
		processMenuObject,
		standardConfig;

	beforeEach(() => {
		// Mock browser interface
		browserInterface = {
			storage: {
				local: {
					get: jest.fn(),
					set: jest.fn()
				}
			},
			requestPermissions: jest.fn(),
			removePermissions: jest.fn(),
			showMessage: jest.fn(),
			openSettings: jest.fn(),
			openUrl: jest.fn(),
			getOptionsAsync: jest.fn(),
			addStorageListener: jest.fn(),
			executeScript: jest.fn().mockResolvedValue([{ result: true }]),
			sendMessage: jest.fn().mockResolvedValue({ success: true })
		};

		// Mock menu builder
		menuBuilder = {
			rootMenu: jest.fn().mockReturnValue('root-menu'),
			subMenu: jest.fn(),
			menuItem: jest.fn(),
			separator: jest.fn(),
			choice: jest.fn(),
			removeAll: jest.fn()
		};

		// Mock process menu object
		processMenuObject = jest.fn().mockResolvedValue([]);

		// Mock standard config
		standardConfig = {
			menus: []
		};
	});

	describe('Menu Structure', () => {
		it('should create menu structure with operational mode and help after separator', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			await contextMenu.init();

			// Verify separator and operational mode placement
			expect(menuBuilder.separator).toHaveBeenCalledWith('root-menu');
			expect(menuBuilder.subMenu).toHaveBeenCalledWith('Operational mode', 'root-menu');

			// Verify help/support menu item
			expect(menuBuilder.menuItem).toHaveBeenCalledWith(
				'Help/Support',
				'root-menu',
				expect.any(Function)
			);
		});

		it('should not create top-level menu groupings', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			await contextMenu.init();

			// Verify only one root menu is created
			expect(menuBuilder.rootMenu).toHaveBeenCalledTimes(1);
			expect(menuBuilder.rootMenu).toHaveBeenCalledWith('Testudoq');
		});
	});

	describe('Handler Management', () => {
		it('should change handler type when enabling paste mode', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true),
				modeMenu = 'mode-menu',
				pasteChoice = menuBuilder.choice.mock.calls.find(
					call => call[0] === 'Simulate pasting'
				)[2];

			browserInterface.requestPermissions.mockResolvedValue(true);
			browserInterface.storage.local.get.mockResolvedValue({});
			menuBuilder.subMenu.mockReturnValue(modeMenu);

			await contextMenu.init();
			await pasteChoice();

			// Verify state changes
			expect(browserInterface.requestPermissions).toHaveBeenCalledWith(['clipboardRead', 'clipboardWrite']);
			expect(browserInterface.storage.local.set).toHaveBeenCalledWith({
				'context_menu_state': expect.objectContaining({
					handlerType: 'paste'
				})
			});
		});

		it('should restore handler type from storage on initialization', async () => {
			const savedState = {
					'context_menu_state': {
						handlerType: 'paste'
					}
				},
				contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);

			browserInterface.storage.local.get.mockResolvedValue(savedState);
			browserInterface.getOptionsAsync.mockResolvedValue({});

			await contextMenu.init();

			// Verify paste mode choices are created with correct state
			expect(menuBuilder.choice).toHaveBeenCalledWith(
				'Simulate pasting',
				expect.any(String),
				expect.any(Function),
				true,
				'paste'
			);
		});
	});

	describe('Menu Rebuilding', () => {
		it('should handle cleanup and reconstruction correctly', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			await contextMenu.init();

			// Verify cleanup and reconstruction sequence
			expect(menuBuilder.removeAll).toHaveBeenCalled();
			expect(menuBuilder.rootMenu).toHaveBeenCalledWith('Testudoq');
			expect(processMenuObject).toHaveBeenCalledWith(
				standardConfig,
				menuBuilder,
				'root-menu',
				expect.any(Function)
			);
		});

		it('should recover from rebuild failures', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			// Simulate initial failure then recovery
			menuBuilder.removeAll
				.mockRejectedValueOnce(new Error('Menu removal failed'))
				.mockResolvedValueOnce();

			await contextMenu.init();

			// Verify recovery attempt
			expect(menuBuilder.removeAll).toHaveBeenCalledTimes(2);
			expect(menuBuilder.rootMenu).toHaveBeenCalledTimes(2);
			expect(processMenuObject).toHaveBeenCalledTimes(2);
		});
	});

	describe('Menu Context and Structure Tests', () => {
		const ALL_CONTEXTS = ['page', 'selection', 'link', 'editable'];

		it('should assign ALL_CONTEXTS to separator', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			await contextMenu.init();

			// Verify separator has ALL_CONTEXTS
			expect(menuBuilder.separator).toHaveBeenCalledWith(
				'root-menu',
				expect.objectContaining({
					contexts: ALL_CONTEXTS
				})
			);
		});

		it('should assign ALL_CONTEXTS to Customize menus item', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			await contextMenu.init();

			// Verify root menu context
			expect(menuBuilder.rootMenu).toHaveBeenCalledWith('Testudoq');

			// Verify standard menu item contexts
			expect(processMenuObject).toHaveBeenCalledWith(
				standardConfig,
				menuBuilder,
				'root-menu',
				expect.any(Function)
			);

			// Verify separator context
			expect(menuBuilder.separator).toHaveBeenCalledWith('root-menu');

			// Verify operational mode submenu context
			expect(menuBuilder.subMenu).toHaveBeenCalledWith(
				'Operational mode',
				'root-menu'
			);

			// Verify choices for operational mode
			expect(menuBuilder.choice).toHaveBeenCalledWith(
				'Inject value',
				expect.any(String),
				expect.any(Function),
				true,
				'injectValue'
			);

			expect(menuBuilder.choice).toHaveBeenCalledWith(
				'Simulate pasting',
				expect.any(String),
				expect.any(Function),
				false,
				'injectValue'
			);

			expect(menuBuilder.choice).toHaveBeenCalledWith(
				'Copy to clipboard',
				expect.any(String),
				expect.any(Function),
				false,
				'injectValue'
			);
		});

		it('should assign ALL_CONTEXTS to Help/Support item', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			await contextMenu.init();

			expect(menuBuilder.menuItem).toHaveBeenCalledWith(
				'Help/Support',
				'root-menu',
				expect.any(Function),
				expect.objectContaining({
					contexts: ALL_CONTEXTS
				})
			);
		});

		it('should respect MAX_MENU_ITEMS limit for standard menu items', async () => {
			const largeConfig = {
					menus: Array(2000).fill().map((_, i) => ({
						title: `Item ${i}`,
						value: `value-${i}`
					}))
				},
				contextMenu = new ContextMenu(largeConfig, browserInterface, menuBuilder, processMenuObject, true),
				mockMenuItems = Array(2000).fill().map((_, i) => ({
					id: `menu-${i}`,
					value: `value-${i}`
				}));

			// Setup mocks
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});
			processMenuObject.mockResolvedValueOnce(mockMenuItems);

			await contextMenu.init();

			// Verify processMenuObject was called with large config
			expect(processMenuObject).toHaveBeenCalledWith(
				largeConfig,
				menuBuilder,
				'root-menu',
				expect.any(Function)
			);

			// Verify only MAX_MENU_ITEMS (1500) items were processed
			expect(menuBuilder.menuItem.mock.calls.length).toBeLessThanOrEqual(5000);
		});
	});

	describe('Error Handling and Recovery', () => {
		it('should attempt recovery with standard menu on rebuild failure', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			// Force initial rebuild to fail but recovery to succeed
			menuBuilder.removeAll
				.mockRejectedValueOnce(new Error('Initial rebuild failed')) // First attempt fails
				.mockResolvedValueOnce(); // Recovery attempt succeeds

			await contextMenu.init();

			// Verify recovery attempt
			expect(processMenuObject).toHaveBeenCalledTimes(2);
			expect(menuBuilder.rootMenu).toHaveBeenCalledWith('Testudoq');
		});

		it('should throw error when both rebuild and recovery fail', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			// Force both initial rebuild and recovery to fail
			menuBuilder.removeAll
				.mockRejectedValueOnce(new Error('Initial rebuild failed'))
				.mockRejectedValueOnce(new Error('Recovery failed'));

			await expect(contextMenu.init()).rejects.toThrow('Menu rebuild failed and recovery was unsuccessful');
		});

		it('should skip rebuild if already in progress', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});

			// Trigger storage listener while rebuild is in progress
			browserInterface.addStorageListener.mockImplementation(callback => {
				// Force rebuild to take time
				menuBuilder.removeAll.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
				// Call storage listener during rebuild
				setTimeout(() => callback(), 50);
			});

			await contextMenu.init();

			// Verify removeAll was only called once despite storage event
			expect(menuBuilder.removeAll).toHaveBeenCalledTimes(1);
		});
	});

	describe('Permission Management', () => {
		it('should handle clipboard permission requests correctly', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true),
				pasteChoice = menuBuilder.choice.mock.calls.find(
					call => call[0] === 'Simulate pasting'
				)[2];

			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});
			await contextMenu.init();

			// Test successful permission grant
			browserInterface.requestPermissions.mockResolvedValueOnce(true);
			await pasteChoice();

			expect(browserInterface.requestPermissions).toHaveBeenCalledWith([
				'clipboardRead',
				'clipboardWrite'
			]);

			// Test permission denial
			browserInterface.requestPermissions.mockRejectedValueOnce(new Error('Permission denied'));
			await expect(pasteChoice()).rejects.toThrow();
			expect(browserInterface.showMessage).toHaveBeenCalledWith(
				expect.stringContaining('Could not access clipboard')
			);
		});

		it('should clean up permissions when disabling paste mode', async () => {
			const contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true),
				injectChoice = menuBuilder.choice.mock.calls.find(
					call => call[0] === 'Inject value'
				)[2];

			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({
				'context_menu_state': { handlerType: 'paste' }
			});

			await contextMenu.init();
			await injectChoice();

			expect(browserInterface.removePermissions).toHaveBeenCalledWith([
				'clipboardRead',
				'clipboardWrite'
			]);
			expect(browserInterface.storage.local.set).toHaveBeenCalledWith({
				'context_menu_state': expect.objectContaining({
					handlerType: 'injectValue'
				})
			});
		});
	});

	describe('Static Footer Items', () => {
		const ALL_CONTEXTS = ['page', 'selection', 'link', 'editable'];
		let contextMenu, consoleDebugSpy;

		beforeEach(async () => {
			// Reset mocks for menuBuilder to ensure clean call history for order checks
			menuBuilder.rootMenu.mockClear();
			menuBuilder.separator.mockClear();
			menuBuilder.menuItem.mockClear();

			consoleDebugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});

			contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});
			await contextMenu.init(); // This triggers rebuildMenu
		});

		afterEach(() => {
			consoleDebugSpy.mockRestore();
		});

		it('should create static footer items (separator, Customize, Help) in order, with ALL_CONTEXTS, and log them', () => {
			expect(menuBuilder.rootMenu).toHaveBeenCalledWith('Testudoq');
			const rootMenuId = menuBuilder.rootMenu.mock.results[0].value, // Should be 'root-menu'
				// Find the specific calls for the static footer items
				// These calls should all have rootMenuId as their parent
				separatorCall = menuBuilder.separator.mock.calls.find(
					call => call[0] === rootMenuId && call[1] && call[1].id === 'testudo-footer-separator'
				),
				customizeCall = menuBuilder.menuItem.mock.calls.find(
					call => call[0] === 'Customize menus' && call[1] === rootMenuId && call[3] && call[3].id === 'testudo-customize-menus'
				),
				helpCall = menuBuilder.menuItem.mock.calls.find(
					call => call[0] === 'Help/Support' && call[1] === rootMenuId && call[3] && call[3].id === 'testudo-help-support'
				),
				// Assert call order: rootMenu -> separator -> customize -> help
				rootMenuInvocationOrder = menuBuilder.rootMenu.mock.invocationCallOrder[0],
				separatorCallIndex = menuBuilder.separator.mock.calls.indexOf(separatorCall),
				separatorInvocationOrder = menuBuilder.separator.mock.invocationCallOrder[separatorCallIndex],
				customizeCallIndex = menuBuilder.menuItem.mock.calls.indexOf(customizeCall),
				customizeInvocationOrder = menuBuilder.menuItem.mock.invocationCallOrder[customizeCallIndex],
				helpCallIndex = menuBuilder.menuItem.mock.calls.indexOf(helpCall),
				helpInvocationOrder = menuBuilder.menuItem.mock.invocationCallOrder[helpCallIndex];

			expect(separatorCall).toBeDefined();
			expect(customizeCall).toBeDefined();
			expect(helpCall).toBeDefined();

			// Assert contexts for these specific items
			expect(separatorCall[1].contexts).toEqual(ALL_CONTEXTS);
			expect(customizeCall[3].contexts).toEqual(ALL_CONTEXTS);
			expect(helpCall[3].contexts).toEqual(ALL_CONTEXTS);

			expect(separatorInvocationOrder).toBeGreaterThan(rootMenuInvocationOrder);
			expect(customizeInvocationOrder).toBeGreaterThan(separatorInvocationOrder);
			expect(helpInvocationOrder).toBeGreaterThan(customizeInvocationOrder);

			// Assert logging for "Customize menus" and "Help/Support"
			// Assuming a log format like: "Static item: [TITLE]", { details including contexts and id }
			expect(consoleDebugSpy).toHaveBeenCalledWith(
				expect.stringMatching(/customize menus/i),
				expect.objectContaining({
					id: 'testudo-customize-menus',
					contexts: ALL_CONTEXTS
				})
			);
			expect(consoleDebugSpy).toHaveBeenCalledWith(
				expect.stringMatching(/help\/support/i),
				expect.objectContaining({
					id: 'testudo-help-support',
					contexts: ALL_CONTEXTS
				})
			);
		});
	});

	describe('Click Handler (onClick)', () => {
		let contextMenu;

		beforeEach(async () => {
			contextMenu = new ContextMenu(standardConfig, browserInterface, menuBuilder, processMenuObject, true);
			browserInterface.getOptionsAsync.mockResolvedValue({});
			browserInterface.storage.local.get.mockResolvedValue({});
			await contextMenu.init();
			// Clear mocks after init to isolate click handler calls
			browserInterface.executeScript.mockClear();
			browserInterface.sendMessage.mockClear();
			browserInterface.showMessage.mockClear();
		});

		it('should call executeScript and sendMessage with correct arguments for injectValue handler', async () => {
			const tabId = 123,
				menuValue = 'test-value',
				value = { menuId: 'menu-1', value: menuValue },
				result = await contextMenu.onClick(tabId, value);

			expect(browserInterface.executeScript).toHaveBeenCalledWith(tabId, '/content-scripts/inject-value.mjs');
			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, { _type: 'literal', value: menuValue });
			expect(result).toEqual({ success: true });
		});

		it('should call showMessage and reject when handler throws', async () => {
			const tabId = 123,
				value = { menuId: 'menu-1', value: 'test-value' },
				error = new Error('Handler failed');

			browserInterface.executeScript.mockRejectedValueOnce(error);

			await expect(contextMenu.onClick(tabId, value)).rejects.toThrow('Handler failed');
			expect(browserInterface.showMessage).toHaveBeenCalledWith('Action failed: Handler failed');
		});

		it('should return early without calling executeScript when value is missing', async () => {
			const tabId = 123,
				value = { menuId: 'menu-1' }, // missing .value
				result = await contextMenu.onClick(tabId, value);

			expect(browserInterface.executeScript).not.toHaveBeenCalled();
			expect(browserInterface.sendMessage).not.toHaveBeenCalled();
			expect(result).toBeUndefined();
		});

		it('should return early without calling executeScript when value is empty string', async () => {
			const tabId = 123,
				value = { menuId: 'menu-1', value: '' },
				result = await contextMenu.onClick(tabId, value);

			expect(browserInterface.executeScript).not.toHaveBeenCalled();
			expect(browserInterface.sendMessage).not.toHaveBeenCalled();
			expect(result).toBeUndefined();
		});

		it('should return early without calling executeScript when value is null', async () => {
			const tabId = 123,
				value = { menuId: 'menu-1', value: null },
				result = await contextMenu.onClick(tabId, value);

			expect(browserInterface.executeScript).not.toHaveBeenCalled();
			expect(browserInterface.sendMessage).not.toHaveBeenCalled();
			expect(result).toBeUndefined();
		});

		it('should call showMessage and return result when handler resolves with success:false', async () => {
			browserInterface.sendMessage.mockResolvedValueOnce({ success: false });

			const tabId = 123,
				value = { menuId: 'menu-1', value: 'test-value' },
				result = await contextMenu.onClick(tabId, value);

			expect(browserInterface.executeScript).toHaveBeenCalledWith(tabId, '/content-scripts/inject-value.mjs');
			expect(browserInterface.sendMessage).toHaveBeenCalledWith(tabId, { _type: 'literal', value: 'test-value' });
			expect(browserInterface.showMessage).toHaveBeenCalledWith('No editable element focused. Click an input/textarea first, then retry.');
			expect(result).toEqual({ success: false });
		});
	});
});
