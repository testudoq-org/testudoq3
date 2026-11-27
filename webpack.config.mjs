// webpack.config.mjs - ES Module configuration
import path from 'path';
import { fileURLToPath } from 'url';
import CopyWebpackPlugin from 'copy-webpack-plugin';

const filename = fileURLToPath(import.meta.url),
	dirname = path.dirname(filename);

// Explicit entry points. background.mjs is the MV3 service worker and must be
// bundled as a single self-contained file (Chrome service workers cannot
// resolve relative imports at runtime). The other main files are content/injected
// scripts executed separately and remain independent entries. Lib files are not
// entries: they are dependencies bundled into background.mjs.
const entries = {
	'background.mjs': path.resolve(dirname, 'src', 'main', 'background.mjs'),
	'inject-value.mjs': path.resolve(dirname, 'src', 'main', 'inject-value.mjs'),
	'options.mjs': path.resolve(dirname, 'src', 'main', 'options.mjs'),
	'paste.mjs': path.resolve(dirname, 'src', 'main', 'paste.mjs')
};

// Export webpack configuration
export default {
	// Set development mode for better debugging
	mode: 'production',
	target: ['web', 'es2020'],
	devtool: 'source-map',
	// Specify explicit entry points
	entry: entries,
	// Define output configuration
	output: {
		// Specify output directory for bundled files
		path: path.resolve(dirname, 'pack'),
		// Define filename pattern for output files
		filename: '[name]',
		module: true,
		chunkFormat: 'module',
		iife: false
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
		outputModule: true
	}
};
