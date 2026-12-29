#!/bin/sh
# Builds the Firefox version from the same code as the Chrome one. Only the
# manifest differs, and it is derived from manifest.json here, so there is one
# source and one version number.
# Usage: sh scripts/package-firefox.sh
#   -> dist/firefox/                                    folder, to load in about:debugging
#   -> dist/atalhos-app-do-breno-firefox-<version>.zip  to upload to addons.mozilla.org
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' manifest.json)
dir="dist/firefox"
out="dist/atalhos-app-do-breno-firefox-$version.zip"
rm -rf "$dir" "$out"
mkdir -p "$dir"
# The same files as the Chrome zip: the list lives in package.sh only.
files=$(sed -n 's/^files="manifest.json \(.*\)"$/\1/p' scripts/package.sh)
cp -R $files icons "$dir/"
find "$dir" -name .DS_Store -delete
node -e '
const fs = require("fs");
const m = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
delete m.minimum_chrome_version;
// Firefox runs the background as an event page, not a service worker
m.background = { scripts: [m.background.service_worker] };
m.browser_specific_settings = {
  gecko: {
    // Permanent once published: Firefox ties saved combinações to it.
    id: "atalhosappdobreno@caioarruda.com",
    // "world": "MAIN" needs 128, data_collection_permissions needs 140.
    strict_min_version: "140.0",
    data_collection_permissions: { required: ["none"] },
  },
};
fs.writeFileSync(process.argv[1], JSON.stringify(m, null, 2) + "\n");
' "$dir/manifest.json"
(cd "$dir" && zip -r -q "../../$out" .)
echo "$out"
