// Lint with Obsidian's recommended configuration (eslint-plugin-obsidianmd 0.6.0): npm run lint
import { defineConfig, globalIgnores } from 'eslint/config';
import obsidianmd from 'eslint-plugin-obsidianmd';

export default defineConfig([
  // build output, the example vaults' copies of it, Node scripts that are not plugin code
  globalIgnores(['node_modules', 'main.js', 'examples', 'build.mjs', 'tools', 'tests', 'research']),
  ...obsidianmd.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ['eslint.config.*'],
        },
      },
    },
  },
]);
