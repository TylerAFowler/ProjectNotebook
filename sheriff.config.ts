import type { SheriffConfig } from '@sheriff-arch/sheriff-core';

export const config: SheriffConfig = {
    enableBarrelLess: true,
    modules: {
        'Api/Typescript': 'api',
        'Api/Protocol/<version>': 'api',
        'Api/Protocol/<version>/Messages': 'api',
        'src/Plugin': 'plugin',
        'src/Presentation': 'presentation',
        'src/Client': 'client',
        'src/Services/Notebook': 'notebook',
        'src/Services/<name>': 'service',
        'src/Local/Controller': 'local_controller',
        'src/Local/<part>': 'local_part',
        'src/Local': 'local',
        'src/Utils': 'utils',
    },
    depRules: {
        plugin: ['presentation', 'client', 'utils'],
        presentation: ['client', 'api', 'utils'],
        client: ['notebook', 'service', 'api', 'utils'],
        notebook: ['local', 'api', 'utils'],
        local: ['local_controller'],
        local_controller: ['local_part', 'api', 'utils'],
        local_part: ['local_part', 'utils'],
        api: ['api'],
        service: ['utils'],
        utils: [],
        root: ['local_part', 'utils'],    // drizzle.config.ts and tools/
    }
};