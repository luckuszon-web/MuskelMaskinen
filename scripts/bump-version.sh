#!/bin/sh
# Nyt versionsnummer, så appen på telefonen viser "Ny version klar". Kør før hver commit.
set -e
cd "$(git rev-parse --show-toplevel)"
V=$(date -u +%Y%m%d%H%M%S)
printf '{ "version": "%s" }\n' "$V" > version.json
echo "Version $V"
