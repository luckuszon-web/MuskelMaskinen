#!/bin/sh
# Nyt versionsnummer. Kør før HVER commit, der ændrer appen.
# version.json (på serveren) og js/version.js (i den kørende kode) får samme nummer. Er de forskellige på
# telefonen, kører den en gammel kopi, og appen viser "Ny version klar. Tryk for at opdatere".
set -e
cd "$(git rev-parse --show-toplevel)"
V=$(date -u +%Y%m%d%H%M%S)
printf '{ "version": "%s" }\n' "$V" > version.json
printf "// Skrevet af scripts/bump-version.sh. Ret ikke i hånden.\nexport const VERSION = '%s';\n" "$V" > js/version.js
echo "Version $V"
