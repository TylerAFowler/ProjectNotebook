import type { SheriffConfig } from '@sheriff-arch/sheriff-core';

export const config: SheriffConfig = {
    enableBarrelLess: true,    // folders without an index.ts (Plugin/, Data/Migration/) count too
    modules: {
        'src/Plugin': 'plugin',
        'src/Presentation': 'presentation',
        'src/Client': 'client',
        'src/Services/Notebook': 'notebook',
        'src/Services/<name>': 'service',
        'src/Data/<part>': 'data',
        'src/Utils': 'utils',
    },
    depRules: {
        plugin: ['presentation', 'client', 'utils'],
        presentation: ['client', 'utils'],
        client: ['notebook', 'service', 'utils'],
        notebook: ['data', 'utils'],
        service: ['utils'],
        data: ['data', 'utils'],
        utils: [],
        root: ['data', 'utils'],    // drizzle.config.ts and tools/
    },
};