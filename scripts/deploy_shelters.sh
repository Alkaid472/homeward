#!/bin/sh
# Publish the two demo shelters, each on its own origin (surge.sh sends CORS from the CORS file).
# Needs SURGE_LOGIN and SURGE_TOKEN. Homeward itself is served by GitHub Pages from the repo root.
set -e
cd "$(dirname "$0")/.."
npx surge shelters/riverside riverside-shelter-demo.surge.sh
npx surge shelters/northgate northgate-animal-care.surge.sh
rm -f shelters/riverside/CNAME shelters/northgate/CNAME
