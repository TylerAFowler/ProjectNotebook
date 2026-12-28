import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';
import sheriff from '@sheriff-arch/eslint-plugin-sheriff';

export default defineConfig(
	globalIgnores([
		'node_modules', 
		'main.js', 
		'examples',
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
					allowDefaultProject: ['manifest.json'],
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.json'],
			},
		},
	},
	...obsidianmd.configs.recommended,
	{
		files: ['src/**/*.{ts,tsx}'],
		plugins: { sheriff: { rules: sheriff.rules } },
		rules: {
			'sheriff/dependency-rule': 'error',
			'sheriff/encapsulation': 'error',
		},
	},
	{ 
		files: ['src/**/*.{ts,tsx}'], 
		ignores: ['src/Plugin/**'], 
		rules: { 
			'no-restricted-imports': ['error', { name: 'obsidian', message: 'Only Plugin/ may use Obsidian.' }] } 
		},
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