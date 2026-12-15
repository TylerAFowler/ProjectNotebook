import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

export default defineConfig(
	globalIgnores([
		'node_modules', 
		'main.js', 
		'examples', 
		'build.mjs', 
		'tools/demo.js', 
		'tools/mkdemo.mjs', 
		'tests', 
		'research',
		'esbuild.config.mjs', 
		'test_vault', 
		'old_src',
		'version-bump.mjs',
		'versions.json',
		'tsconfig.json',
		'CopyThese'
	]),
	{
		languageOptions: {
			globals: {
				...globals.browser,
			},
			parserOptions: {
				projectService: {
					allowDefaultProject: ['eslint.config.mts', 'manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	{
		// node:test's runner waits for the promises that `test` and `describe` return.
		files: ['**/*.test.ts'],
		rules: {
			'@typescript-eslint/no-floating-promises': ['error', {
				allowForKnownSafeCalls: [{ from: 'package', package: 'node:test', name: ['test', 'describe'] }],
			}],
		},
	},
);