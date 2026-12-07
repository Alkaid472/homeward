#!/bin/sh
# Rebuild all three sites' published files and run the checks.
# SKILL_DIR: the agentify-website skill from https://github.com/cognizant-ai-labs/agentic-web
set -e
SKILL_DIR=${SKILL_DIR:-../agentic-web/skills/agentify-website}
cd "$(dirname "$0")/.."
python3 scripts/assemble_shelters.py
node "$SKILL_DIR/scripts/build_network.mjs" shelters/riverside/riverside_shelter.hocon --manifest shelters/riverside/agent-manifest.json
node "$SKILL_DIR/scripts/build_network.mjs" shelters/northgate/northgate_animal_care.hocon --manifest shelters/northgate/agent-manifest.json
node "$SKILL_DIR/scripts/build_network.mjs" homeward_desk.hocon --manifest agent-manifest.json
node --test "tests/*.test.mjs"
