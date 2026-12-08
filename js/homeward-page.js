// Homeward's page object and rendering. The page's own form and buttons and the
// assistant's site actions call the same methods, so both follow one set of rules.
import {
  DISTRICTS, SEXES, SHELTER_DIRECTORY, SIZES, SPECIES,
  addCandidate, applyChanges, checkPoster, emptyReport, publicReport,
} from "./homeward-core.js";

const STORE_KEY = "homeward.v1";

/** Today's date in the visitor's own time zone, as YYYY-MM-DD. */
export function localToday() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The lost-pet desk: one report, a checklist of shelter candidates, and a poster. */
export class HomewardPage {
  /**
   * :param options: storage (a localStorage-like object or null) and today (fixed date for tests).
   */
  constructor({ storage = null, today = null } = {}) {
    this.storage = storage;
    this.fixedToday = today;
    this.listeners = [];
    this.report = emptyReport();
    this.checklist = [];
    this.poster = null;
    this.load();
  }

  today() {
    return this.fixedToday || localToday();
  }

  load() {
    try {
      const saved = JSON.parse(this.storage?.getItem(STORE_KEY) || "null");
      if (saved) {
        this.report = { ...emptyReport(), ...saved.report };
        this.checklist = Array.isArray(saved.checklist) ? saved.checklist : [];
        this.poster = saved.poster || null;
      }
    } catch {
      // A broken saved copy starts a fresh report.
    }
  }

  save() {
    try {
      this.storage?.setItem(STORE_KEY, JSON.stringify({ report: this.report, checklist: this.checklist, poster: this.poster }));
    } catch {
      // Private browsing may refuse storage; the page still works for this visit.
    }
    for (const listener of this.listeners) listener();
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  /** What the assistant may read: the report without contact details, the checklist, the shelters. */
  getState() {
    const today = this.today();
    return {
      today,
      report: publicReport(this.report),
      checklist: this.checklist.map((row) => ({ ...row, daysLeft: Math.max(Math.round((Date.parse(`${row.strayHoldEnds}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000), 0) })),
      poster: this.poster ? { headline: this.poster.headline, text: this.poster.text, made: true } : { made: false },
    };
  }

  /**
   * Change the report. The assistant never passes contact fields; the page form may.
   *
   * :param changes: Fields to set.
   * :param fromForm: True only for the page's own form.
   * :return: {ok: true, report} or {ok: false, reason, field}.
   */
  updateReport(changes, fromForm = false) {
    const result = applyChanges(this.report, changes, this.today(), fromForm);
    if (!result.ok) return result;
    this.report = result.report;
    this.save();
    const state = this.getState();
    return { ok: true, saved: Object.keys(changes || {}), missingForSearch: state.report.missingForSearch, today: state.today, report: state.report, checklist: state.checklist };
  }

  addCandidate(row) {
    const result = addCandidate(this.checklist, row, this.today());
    if (!result.ok) return result;
    this.checklist = result.checklist;
    this.save();
    return { ok: true, added: row.animalId, rowsOnChecklist: this.checklist.length };
  }

  /** Add several candidates at once; each row passes the same rules as addCandidate. */
  addCandidates(rows) {
    const added = [];
    const refused = [];
    for (const row of rows || []) {
      const result = this.addCandidate(row);
      if (result.ok) added.push(row.animalId);
      else refused.push({ animalId: row?.animalId, reason: result.reason });
    }
    if (!added.length) return { ok: false, reason: refused[0]?.reason || "No candidates given.", refused };
    return { ok: true, added, refused, rowsOnChecklist: this.checklist.length };
  }

  removeCandidate(shelter, animalId) {
    const before = this.checklist.length;
    this.checklist = this.checklist.filter((row) => !(row.shelter === shelter && row.animalId === animalId));
    if (this.checklist.length === before) {
      return { ok: false, reason: `No checklist row for ${animalId} at ${shelter}.`, field: "animalId" };
    }
    this.save();
    return { ok: true, checklist: this.getState().checklist };
  }

  /** The poster's read-only check, used by the confirmation dialog and by makePoster. */
  checkPoster(args) {
    const check = checkPoster(this.report, args);
    // A repeated call must not ask the visitor twice for a poster that is already up.
    if (check.ok && this.poster && this.poster.headline === check.poster.headline && this.poster.text === check.poster.text) {
      return { ok: false, reason: "This poster is already on the page; nothing more to do.", field: "headline" };
    }
    return check;
  }

  makePoster(args) {
    const check = this.checkPoster(args);
    if (!check.ok) return check;
    this.poster = { ...check.poster, madeOn: this.today() };
    this.save();
    return { ok: true, made: true, headline: this.poster.headline, note: "The poster is on the page, with the owner's phone number added by the page. Print it from there." };
  }

  clearAll() {
    this.report = emptyReport();
    this.checklist = [];
    this.poster = null;
    this.save();
  }
}

const storage = typeof localStorage !== "undefined" ? localStorage : null;
export const App = { page: new HomewardPage({ storage }) };

/** Fill a <select> with options. */
function fillSelect(doc, select, values) {
  if (!select || select.options.length > 1) return;
  for (const value of values) {
    const option = doc.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
}

/** Show the report, checklist and poster on the page. */
export function render(doc) {
  const page = App.page;
  const form = doc.querySelector("#report-form");
  if (form) {
    for (const [name, value] of Object.entries(page.report)) {
      const field = form.elements.namedItem(name);
      if (!field || doc.activeElement === field) continue;
      if (name === "microchipped") field.value = value === true ? "yes" : value === false ? "no" : "";
      else field.value = value ?? "";
    }
  }
  const list = doc.querySelector("#checklist");
  if (list) {
    const rows = page.getState().checklist;
    list.replaceChildren();
    if (!rows.length) {
      const empty = doc.createElement("p");
      empty.className = "empty";
      empty.textContent = "No candidates yet. Ask the assistant to check the shelters.";
      list.append(empty);
    }
    for (const row of rows) {
      const item = doc.createElement("article");
      item.className = `candidate ${row.match}`;
      const title = doc.createElement("h3");
      const link = doc.createElement("a");
      link.href = row.page;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = `${row.animalId} at ${row.shelter}`;
      title.append(link);
      const meta = doc.createElement("p");
      meta.className = "urgency";
      meta.textContent = `${row.match} match · stray hold ends ${row.strayHoldEnds} · ${row.daysLeft} day${row.daysLeft === 1 ? "" : "s"} left`;
      const why = doc.createElement("p");
      why.textContent = row.why;
      const remove = doc.createElement("button");
      remove.type = "button";
      remove.className = "ghost";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => page.removeCandidate(row.shelter, row.animalId));
      item.append(title, meta, why, remove);
      list.append(item);
    }
  }
  const poster = doc.querySelector("#poster");
  if (poster) {
    poster.hidden = !page.poster;
    if (page.poster) {
      doc.querySelector("#poster-headline").textContent = page.poster.headline;
      doc.querySelector("#poster-text").textContent = page.poster.text;
      doc.querySelector("#poster-contact").textContent = page.poster.contact;
    }
  }
  const shelters = doc.querySelector("#shelter-list");
  if (shelters && !shelters.children.length) {
    for (const shelter of SHELTER_DIRECTORY) {
      const li = doc.createElement("li");
      const link = doc.createElement("a");
      link.href = shelter.site;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = shelter.name;
      const code = doc.createElement("code");
      code.textContent = shelter.network;
      li.append(link, ` (serves ${shelter.serves.join(", ")}). Agent network: `, code);
      shelters.append(li);
    }
  }
}

/** Wire the page's own form and buttons. */
export function wire(doc) {
  const form = doc.querySelector("#report-form");
  if (form) {
    fillSelect(doc, form.elements.namedItem("species"), SPECIES);
    fillSelect(doc, form.elements.namedItem("size"), SIZES);
    fillSelect(doc, form.elements.namedItem("sex"), SEXES);
    fillSelect(doc, form.elements.namedItem("area"), DISTRICTS);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const changes = {};
      for (const [name, value] of data.entries()) {
        changes[name] = name === "microchipped" ? (value === "yes" ? true : value === "no" ? false : null) : value;
      }
      const result = App.page.updateReport(changes, true);
      const status = doc.querySelector("#report-status");
      if (status) status.textContent = result.ok ? "Saved in this browser only." : result.reason;
    });
  }
  doc.querySelector("#print-poster")?.addEventListener("click", () => window.print());
  doc.querySelector("#clear-all")?.addEventListener("click", () => {
    if (window.confirm("Delete the report, checklist and poster from this browser?")) App.page.clearAll();
  });
  App.page.onChange(() => render(doc));
  render(doc);
}

if (typeof document !== "undefined" && document.querySelector("#report-form")) {
  wire(document);
}
