import obsidianmd from 'eslint-plugin-obsidianmd';
import globals from 'globals';
import { globalIgnores, defineConfig } from 'eslint/config';

export default defineConfig(
	globalIgnores([
		'node_modules', 
		'main.js', 
		'examples', 
		'build.mjs', 
		'tools', 
		'tests', 
		'research',
		'esbuild.config.mjs', 
		'test_vault', 
		'old_src',
		'version-bump.mjs',
		'versions.json',
		'tsconfig.json'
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
);