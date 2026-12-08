// Homeward and the two shelter sites, tested with the real browser runtime and a scripted
// model. No LLM provider is called. Run from the repo root:
//   node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { ScriptedModel } from "./scripted_model.mjs";
import { HomewardPage } from "../js/homeward-page.js";
import { addCandidate, applyChanges, checkPoster, emptyReport, publicReport } from "../js/homeward-core.js";
import { searchFoundAnimals, claimInfo, colourWords } from "../shelters/shared/shelter-core.js";
import { SHELTER as RIVERSIDE } from "../shelters/riverside/js/shelter-data.js";
import { SHELTER as NORTHGATE } from "../shelters/northgate/js/shelter-data.js";

const TODAY = "2026-12-08";
const BASE = "https://alkaid472.github.io";
const LOST_DOG = {
  species: "dog", colours: "golden with a white chest", size: "medium", sex: "male",
  breed: "Labrador", area: "Old Town", lostSince: "2026-12-06", microchipped: true,
};

async function json(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
}

// ---------- shelter rules ----------

test("colour words map everyday spellings to one colour", () => {
  assert.deepEqual(colourWords("Golden with a WHITE chest"), ["tan", "white"]);
  assert.deepEqual(colourWords("gray tabby"), ["grey", "tabby"]);
});

test("Riverside's code finds the Labrador mix as a strong match", () => {
  const result = searchFoundAnimals(RIVERSIDE, LOST_DOG, TODAY);
  assert.equal(result.ok, true);
  assert.equal(result.candidates[0].id, "RAS-2041");
  assert.equal(result.candidates[0].match, "strong");
  assert.equal(result.candidates[0].intakeDate, "2026-12-07");
  assert.equal(result.candidates[0].strayHoldEnds, "2026-12-12");
  // A cat, a rabbit and a black shepherd are not offered.
  assert.ok(result.candidates.every((c) => c.id !== "RAS-2039" && c.id !== "RAS-2042"));
  assert.ok(!result.candidates.some((c) => c.id === "RAS-2038"));
});

test("Northgate's golden dog is only a possible match and says what differs", () => {
  const result = searchFoundAnimals(NORTHGATE, LOST_DOG, TODAY);
  const golden = result.candidates.find((c) => c.id === "NAC-771");
  assert.equal(golden.match, "possible");
  assert.match(golden.differences.join(" "), /no microchip found/);
  assert.equal(golden.strayHoldEnds, "2026-12-13");
});

test("an animal that arrived before the pet was lost is never a candidate", () => {
  const result = searchFoundAnimals(RIVERSIDE, { ...LOST_DOG, colours: "white brown spotted", size: "small", sex: "female", breed: "terrier" }, TODAY);
  assert.ok(!result.candidates.some((c) => c.id === "RAS-2035"), "RAS-2035 came in on 2026-12-02");
});

test("bad input is refused with a reason, not guessed", () => {
  assert.equal(searchFoundAnimals(RIVERSIDE, { species: "dragon" }, TODAY).ok, false);
  assert.equal(searchFoundAnimals(RIVERSIDE, { species: "dog", area: "Paris" }, TODAY).field, "area");
  assert.equal(searchFoundAnimals(RIVERSIDE, { species: "dog", lostSince: "2026-02-30" }, TODAY).field, "lostSince");
});

test("claim info states the hold rule from the shelter's own data", () => {
  assert.match(claimInfo(RIVERSIDE).strayHoldRule, /5 days/);
  assert.match(claimInfo(NORTHGATE).strayHoldRule, /7 days/);
});

// ---------- Homeward rules ----------

test("the assistant cannot write or read the owner's contact details", () => {
  const report = emptyReport();
  assert.equal(applyChanges(report, { ownerPhone: "0912 345 678" }, TODAY, false).ok, false);
  const viaForm = applyChanges(report, { ownerPhone: "0912 345 678", species: "dog" }, TODAY, true);
  assert.equal(viaForm.ok, true);
  const seen = publicReport(viaForm.report);
  assert.equal(seen.contactSaved, true);
  assert.ok(!JSON.stringify(seen).includes("0912"));
});

test("a future loss date and unknown fields are refused", () => {
  assert.equal(applyChanges(emptyReport(), { lostOn: "2026-12-09" }, TODAY).ok, false);
  assert.equal(applyChanges(emptyReport(), { homeAddress: "x" }, TODAY).ok, false);
});

test("the checklist puts the earliest stray-hold deadline first and pins links to the shelter", () => {
  let list = addCandidate([], { shelter: "Northgate Animal Care", animalId: "NAC-771", match: "possible", strayHoldEnds: "2026-12-13", page: "https://evil.example/" }, TODAY).checklist;
  list = addCandidate(list, { shelter: "Riverside Animal Shelter", animalId: "RAS-2041", match: "strong", strayHoldEnds: "2026-12-12" }, TODAY).checklist;
  assert.deepEqual(list.map((r) => r.animalId), ["RAS-2041", "NAC-771"]);
  assert.equal(list[1].page, "https://northgate-animal-care.surge.sh/");
  assert.equal(list[0].daysLeft, 4);
  assert.equal(addCandidate(list, { shelter: "Unknown", animalId: "X-1", strayHoldEnds: TODAY }, TODAY).ok, false);
});

test("the poster gets the phone number from the page, never from the model", () => {
  const report = { ...emptyReport(), ownerName: "Ana", ownerPhone: "0912 345 678" };
  assert.equal(checkPoster(emptyReport(), { headline: "LOST DOG", text: "x" }).ok, false);
  assert.equal(checkPoster(report, { headline: "LOST DOG", text: "Call 0987 654 321" }).ok, false);
  const ok = checkPoster(report, { headline: "LOST DOG: BISCUIT", text: "Golden Labrador mix, white chest. Last seen Old Town 2026-12-06." });
  assert.equal(ok.ok, true);
  assert.equal(ok.poster.contact, "Call Ana on 0912 345 678");
});

// ---------- published files and the runtime ----------

for (const [path, name] of [
  ["../homeward_desk.network.json", "homeward_desk"],
  ["../shelters/riverside/riverside_shelter.network.json", "riverside_shelter"],
  ["../shelters/northgate/northgate_animal_care.network.json", "northgate_animal_care"],
]) {
  test(`${name}: the published network passes the runtime's validator`, async () => {
    const network = new AgentNetwork(await json(path), name);
    assert.deepEqual(validateNetwork(network).errors, []);
  });
}

test("Homeward's manifest names the shelters as the only peers, and a two-agent network", async () => {
  const manifest = await json("../agent-manifest.json");
  assert.deepEqual(manifest.allowed_peers, ["https://riverside-shelter-demo.surge.sh", "https://northgate-animal-care.surge.sh"]);
  assert.equal(manifest.peer_policy.mode, "closed");
  const network = await json("../homeward_desk.network.json");
  assert.deepEqual(network.tools.map((t) => t.name), ["homeward_desk", "poster_writer"]);
  // Published instructions never carry contact data or keys.
  assert.ok(!/sk-|Bearer|0912/.test(JSON.stringify(network)));
});

async function homewardRegistry(page) {
  const registry = new ActionRegistry();
  const { App } = await import("../js/homeward-page.js");
  App.page = page;
  const { registerActions } = await import("../site-actions.js");
  await registerActions({ register: registry.register.bind(registry, { base: BASE, network: "homeward_desk" }) });
  return registry;
}

async function homewardContext(model, page, confirm) {
  const config = await json("../homeward_desk.network.json");
  const network = new AgentNetwork(config, "homeward_desk");
  return {
    network,
    manifest: await json("../agent-manifest.json"),
    actions: await homewardRegistry(page),
    baseOrigin: BASE,
    displayOrigin: new URL(BASE).host,
    trace: new TraceBus(),
    isTop: true,
    frontMan: network.findFrontMan(),
    history: [],
    llm: model,
    confirmWebsiteActions: confirm,
  };
}

test("scripted run: report update and checklist write go through the page's own rules", async () => {
  const page = new HomewardPage({ today: TODAY });
  page.updateReport({ ownerPhone: "0912 345 678" }, true);
  const model = new ScriptedModel([
    { tool: "website_get_lost_pet_report", arguments: {} },
    { tool: "website_update_lost_pet_report", arguments: { petName: "Biscuit", species: "dog", colours: "golden with a white chest", size: "medium", sex: "male", area: "Old Town", lostOn: "2026-12-06", microchipped: true } },
    { tool: "website_add_to_checklist", arguments: { candidates: [{ shelter: "Riverside Animal Shelter", animalId: "RAS-2041", match: "strong", strayHoldEnds: "2026-12-12", why: "tan, white chest, male, Old Town" }] } },
    { text: "Saved. RAS-2041 at Riverside may be Biscuit; its stray hold ends 2026-12-12." },
  ]);
  const ctx = await homewardContext(model, page, async () => true);
  const result = await runAgent(ctx, ctx.frontMan, "I lost my dog Biscuit", null, []);
  assert.match(JSON.stringify(result), /RAS-2041/);
  assert.equal(page.report.petName, "Biscuit");
  assert.equal(page.checklist[0].animalId, "RAS-2041");
  // The model saw the report but never the phone number.
  assert.ok(!JSON.stringify(model.calls).includes("0912"));
  // Every model request fits the free default router's 16,000-character limit.
  for (const call of model.calls) {
    assert.ok(JSON.stringify(call).length < 14000, `request is ${JSON.stringify(call).length} characters`);
  }
  // The shelters are offered as partner tools, next to the local poster writer.
  const names = model.toolNames(0);
  for (const tool of ["poster_writer", "riverside_shelter", "northgate_animal_care", "website_make_poster"]) {
    assert.ok(names.includes(tool), `${tool} offered`);
  }
});

test("scripted run: declining the poster dialog changes nothing", async () => {
  const page = new HomewardPage({ today: TODAY });
  page.updateReport({ ownerPhone: "0912 345 678" }, true);
  const model = new ScriptedModel([
    { tool: "website_make_poster", arguments: { headline: "LOST DOG", text: "Golden dog, Old Town." } },
    { text: "You chose not to make the poster." },
  ]);
  const ctx = await homewardContext(model, page, async () => false);
  await runAgent(ctx, ctx.frontMan, "Make a poster", null, []);
  assert.equal(page.poster, null);
  const confirmedModel = new ScriptedModel([
    { tool: "website_make_poster", arguments: { headline: "LOST DOG", text: "Golden dog, Old Town." } },
    { text: "Done." },
  ]);
  const ctx2 = await homewardContext(confirmedModel, page, async () => true);
  await runAgent(ctx2, ctx2.frontMan, "Make a poster", null, []);
  assert.equal(page.poster.contact, "Call 0912 345 678");
  // The same poster again is refused before any dialog opens.
  assert.equal(page.checkPoster({ headline: "LOST DOG", text: "Golden dog, Old Town." }).ok, false);
  assert.ok(!JSON.stringify(confirmedModel.calls).includes("0912"));
});

test("scripted run: a shelter's own agent answers from its code, within the request limit", async () => {
  const config = await json("../shelters/riverside/riverside_shelter.network.json");
  const network = new AgentNetwork(config, "riverside_shelter");
  const registry = new ActionRegistry();
  const { registerActions } = await import("../shelters/riverside/site-actions.js");
  const scope = { base: "https://riverside-shelter-demo.surge.sh", network: "riverside_shelter" };
  await registerActions({ register: registry.register.bind(registry, scope) });
  const model = new ScriptedModel([
    { tool: "website_search_found_animals", arguments: LOST_DOG },
    { text: "RAS-2041 may be your dog." },
  ]);
  const ctx = {
    network, manifest: await json("../shelters/riverside/agent-manifest.json"), actions: registry,
    baseOrigin: scope.base, displayOrigin: "riverside-shelter-demo.surge.sh", trace: new TraceBus(),
    isTop: true, frontMan: network.findFrontMan(), history: [], llm: model, confirmWebsiteActions: async () => true,
  };
  await runAgent(ctx, ctx.frontMan, "Lost dog: medium golden male Labrador, Old Town, lost 2026-12-06. Any matches?", null, []);
  const results = model.toolResults(1);
  assert.match(JSON.stringify(results), /RAS-2041/);
  for (const call of model.calls) {
    assert.ok(JSON.stringify(call).length < 14000, `request is ${JSON.stringify(call).length} characters`);
  }
});
