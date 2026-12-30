import type { SheriffConfig } from '@sheriff-arch/sheriff-core';

export const config: SheriffConfig = {
    enableBarrelLess: true,    // folders without an index.ts (Plugin/, Data/Migration/) count too
    modules: {
        'src/Contract': 'contract',
        'src/Plugin': 'plugin',
        'src/Presentation': 'presentation',
        'src/Client': 'client',
        'src/Services/Notebook': 'notebook',
        'src/Services/<name>': 'service',
        'src/Local/<part>': 'local_part',
        'src/Local': 'local',
        'src/Utils': 'utils',
    },
    depRules: {
        plugin: ['presentation', 'client', 'utils'],
        presentation: ['client', 'contract', 'utils'],
        client: ['notebook', 'service', 'contract', 'utils'],
        notebook: ['local', 'contract', 'utils'],
        local: ['local_part', 'contract', 'utils'],
        local_part: ['local_part', 'utils'],
        contract: [],
        service: ['utils'],
        utils: [],
        root: ['local_part', 'utils'],    // drizzle.config.ts and tools/
    }
};