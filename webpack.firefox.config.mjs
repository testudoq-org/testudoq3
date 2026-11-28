// webpack.firefox.config.mjs - ES Module configuration for Firefox builds
//
// Fork of webpack.config.mjs that emits classic (non-ESM) IIFE bundles so the
// Firefox background script and content scripts load as classic scripts.
// Firefox MV3 does not support `background.type: module` / service workers as
// ESM, so the background bundle is emitted as `background.js` (classic).
import path from 'path';
import { fileURLToPath } from 'url';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const filename = fileURLToPath(import.meta.url),
	dirname = path.dirname(filename);

// Firefox staging output directory. package.mjs copies pack/ into this dir
// before running this build, then transforms manifest.json inside it.
const stagingDir = path.resolve(dirname, 'dist', 'firefox', '.staging');

// Explicit entry points. Same sources as the Chrome build, but emitted with a
// `.js` extension so the Firefox manifest can reference `background.js` etc.
// webpack resolves `.js` entry keys to the `.mjs` sources via extensionAlias.
const entries = {
	'background.js': path.resolve(dirname, 'src', 'main', 'background.mjs'),
	'inject-value.js': path.resolve(dirname, 'src', 'main', 'inject-value.mjs'),
	'options.js': path.resolve(dirname, 'src', 'main', 'options.mjs'),
	'paste.js': path.resolve(dirname, 'src', 'main', 'paste.mjs')
};

// Export webpack configuration
export default {
	// Set development mode for better debugging
	mode: 'production',
	target: ['web', 'es2020'],
	devtool: 'source-map',
	// Specify explicit entry points
	entry: entries,
	// Define output configuration: classic IIFE bundles (no ESM output module)
	output: {
		// Specify output directory for bundled files
		path: stagingDir,
		// Define filename pattern for output files
		filename: '[name]',
		module: false,
		chunkFormat: false,
		iife: true
	},
	module: {
		rules: [
			{
				test: /\.(m?js)$/,
				exclude: /node_modules/,
				use: {
					loader: 'babel-loader',
					options: {
						presets: [
							['@babel/preset-env', {
								targets: {
									browsers: ['last 2 versions']
								},
								modules: false
							}]
						]
					}
				}
			}
		]
	},
	resolve: {
		extensions: ['.mjs', '.js'],
		extensionAlias: {
			'.js': ['.mjs', '.js']
		}
	},
	plugins: [
		new CopyWebpackPlugin({
			patterns: [
				{
					from: './template',
					to: '.',
					force: true,
					globOptions: {
						ignore: [
							// Exclude the old .js files that we've migrated
							'**/prompt.js',
							'**/options-gremlins-bookmarklet-handler.js',
							'**/gremlins-handler.js',
							'**/popup-init.js',
							'**/popup.js',
							'**/background.mjs'  // Exclude template background.mjs to use built version
						]
					}
				}
			]
		})
	],
	optimization: {
		minimize: false, // Disables all forms of minimization
		splitChunks: false, // Prevents auxiliary chunks service workers cannot fetch
		runtimeChunk: false // Prevents a separate runtime chunk
	},
	experiments: {
		outputModule: false
	}
};
