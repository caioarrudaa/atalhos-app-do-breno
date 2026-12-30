#!/bin/sh
# Builds the zip for the Chrome Web Store: only the files the extension runs.
# Usage: sh scripts/package.sh   ->   dist/atalhos-app-do-breno-<version>.zip
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' manifest.json)
out="dist/atalhos-app-do-breno-$version.zip"
mkdir -p dist
rm -f "$out"
files="manifest.json tag-ids.js save-and-add.js installments.js bundles.js side-panel.js toast-close.js columns.js simulations.js currency.js notifications.js background.js notify-permission.html notify-permission.js tag-analysis.js whats-new.js tag-analysis"
[ -d icons ] && files="$files icons"
zip -r -q "$out" $files -x '*.DS_Store'
echo "$out"
