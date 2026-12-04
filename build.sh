#!/bin/bash
# Concatenates src/*.js into plugin/main.js; copies styles, manifest and schema.json.
set -e
cd "$(dirname "$0")"
mkdir -p plugin
cat src/00-head.js src/10-store.js src/20-tx.js src/30-rules.js src/40-model-tasks.js src/41-model-objects.js src/50-views.js src/60-panel.js src/70-forms.js src/80-plugin.js > plugin/main.js
cp src/styles.css plugin/styles.css
cp src/manifest.json plugin/manifest.json
cp schema.json plugin/schema.json   # generated from the design notes (research/objects/generate.py, kept outside the repo)
node --check plugin/main.js && echo "built: $(wc -l < plugin/main.js) lines"
