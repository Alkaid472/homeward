# Homeward: lost-pet search across shelter agentic websites

**Live:** https://alkaid472.github.io/homeward/ · Open Agentic Web Challenge entry · MIT licence

When a pet goes missing, the owner has to check every shelter's website, every day,
because a found stray is usually held only a few days before it may be offered for
adoption. Each shelter keeps its own list, in its own format, and there is no shared
platform in the middle (nor should there have to be).

Homeward makes that search one conversation, without a central database:

1. **One report.** The owner describes the pet in the form or in chat. Their name and
   phone number stay in the page and are never sent to the AI or to a shelter.
2. **Each shelter answers for itself.** Every shelter publishes its own agent network on
   its own website. After the owner approves a consent card, Homeward loads that
   shelter's network into the owner's browser; the shelter's own code (shared through
   its action bridge) scores the animals in its care and computes each stray-hold
   deadline. The model only explains the code's result.
3. **Deadlines first.** Candidates land on a checklist sorted by the date each stray hold
   ends, with days left.
4. **A poster that never leaks.** A second agent (`poster_writer`) writes the words of a
   LOST poster; the page adds the owner's phone number only after the owner confirms a
   dialog. The model never sees the number.

The town of Brookhaven, both shelters and every animal are **fictional demo data**.

## The three sites (three origins)

| Site | URL | Network URL |
| --- | --- | --- |
| Homeward (caller) | https://alkaid472.github.io/homeward/ | `https://alkaid472.github.io/homeward/homeward_desk` |
| Riverside Animal Shelter (peer) | https://riverside-shelter-demo.surge.sh/ | `https://riverside-shelter-demo.surge.sh/riverside_shelter` |
| Northgate Animal Care (peer) | https://northgate-animal-care.surge.sh/ | `https://northgate-animal-care.surge.sh/northgate_animal_care` |

Each shelter site is a complete open agentic website on its own: its page lists the
animals in care, and its own assistant answers visitors. Any other agentic site can call
the shelters' networks; their two reads (`search_found_animals`, `get_claim_info`) are
shared with every origin (`callerOrigins: ["*"]`) because they return only what the
public page shows. Homeward shares one read too, `get_shelter_directory`, so a vet
clinic's or neighbourhood board's agent can find which shelter networks exist.

## How it uses the MVP spec (Profile 0.3)

| Spec item | Where |
| --- | --- |
| Data-only network, Neuro SAN HOCON → resolved JSON | `homeward_desk.hocon` → `homeward_desk.network.json` (2 agents: `homeward_desk`, `poster_writer`); shelters: `shelters/*/*.hocon` |
| `agent-manifest.json`, `links.json`, CORS | each site root; shelters send `Access-Control-Allow-Origin: *` (surge `CORS` file), GitHub Pages sends it by default |
| Browser runtime | `runtime/` (the agentify-website skill's runtime from cognizant-ai-labs/agentic-web, Apache-2.0) with three small patches marked `Homeward patch`: partner networks run one at a time, a 429, or a 402 that says "Retry after N s", from the router is waited out and retried up to 6 times, and the per-query deadline is 10 minutes instead of 90 s (the free router takes about 45 s per reply and consent cards wait for the visitor) |
| Pluggable inference | default router: Pollinations' free OpenAI-compatible endpoint, no key (`llm_router.publisher_funded`, nothing is billed to anyone); visitor BYOK through the settings panel (OpenRouter by default, any CORS-enabled OpenAI-compatible router) |
| Grounded capability via registered site actions | Homeward: 6 `website_*` actions (read / write / irreversible); shelters: 2 reads, also shared through `bridge/` |
| Load a named network from a second origin after consent | Homeward → Riverside and Northgate, each behind a consent card; `allowed_peers` closed list |
| Peer runs on the caller's router and key | the runtime's peer path; the shelter never receives the key or the chat |
| Private context deny-by-default | owner contact is never in agent-visible state; peers get only the request text |
| Confirmation owned by the runtime | `make_poster` is `irreversible`; `site.js` shows the dialog with the page's own check |
| Fail closed | site rules refuse bad input with a reason (`{ok:false}`); unknown peers are refused by `peer_policy` |

## Run it locally

```sh
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web   # build tools
sh scripts/build_all.sh          # assemble shelters, build all three networks, run tests
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```

`scripts/deploy_shelters.sh` publishes the two shelters to surge.sh (needs `SURGE_LOGIN`
and `SURGE_TOKEN`). GitHub Pages serves Homeward from the repo root.

## Tests

`node --test "tests/*.test.mjs"` runs 17 tests with the real runtime and a scripted
model (no LLM calls): matching and hold-deadline rules, refusal of bad input, that the
assistant can neither write nor read the owner's contact details, checklist ordering and
link pinning, the poster's phone rule, validation of all three published networks, and
three scripted agent runs through `runAgent` (report → checklist; poster declined vs.
confirmed; a shelter's own agent answering from its code), each checked against the free
router's request-size limit.

## Files

- `index.html`, `styles.css`, `js/homeward-page.js` (page object), `js/homeward-core.js` (rules)
- `site-actions.js` (Homeward's actions), `site.js` (mounts the runtime, poster dialog)
- `bridge/bridge-actions.js` (shared `get_shelter_directory` read)
- `shelters/shared/` (shelter rules, page, actions; copied into each shelter by `scripts/assemble_shelters.py`)
- `shelters/riverside/`, `shelters/northgate/` (the two peer sites; `runtime/` is copied in at build time)

## Limits

- Demo data: there is no real shelter feed yet. A real shelter would replace
  `js/shelter-data.js` with its own intake list; nothing else changes.
- The default free model (Pollinations, no key) answers one request every 45 seconds per visitor IP (100 a day) and takes at most 16,000 characters per request. A two-shelter search is about 9 model replies, so it takes roughly 6 to 7 minutes on the free model and a few seconds with your own key (AI model settings). The desk is tuned for few replies: one report call per turn and one checklist call for all candidates. Requests stay small so the networks are kept small (no CRUSE generative UI; tests assert every request stays under 14,000 characters). With heavy use, add your own key.
- The runtime runs `write` actions (report fields, checklist rows) without a dialog; they
  only change what the visitor sees on the page and can undo there.
- Static hosting only: no background alerts when a new animal arrives (tab-scoped, spec §1.1).
- surge.sh does not serve dot-folders, so the shelters' optional `.well-known/` discovery
  files are not published (Homeward's are, on GitHub Pages).

## Licence

Homeward's own code: MIT (see `LICENSE`). `runtime/` and the build scripts it uses come
from https://github.com/cognizant-ai-labs/agentic-web under Apache-2.0 (`runtime/LICENSE.txt`).
