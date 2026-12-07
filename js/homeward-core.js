// Homeward's rules, with no DOM: the lost-pet report, the shelter checklist and the poster.
// The page (homeward-page.js), its site actions and the Node tests all use this code.

export const SPECIES = ["dog", "cat", "rabbit", "bird", "other"];
export const SIZES = ["small", "medium", "large"];
export const SEXES = ["male", "female", "unknown"];
export const DISTRICTS = ["Old Town", "Riverside", "Harbour", "Hillcrest", "Northgate", "Millbrook"];

/** The shelters Homeward knows, each an open agentic website on its own origin. */
export const SHELTER_DIRECTORY = [
  {
    name: "Riverside Animal Shelter",
    network: "https://riverside-shelter-demo.surge.sh/riverside_shelter",
    site: "https://riverside-shelter-demo.surge.sh/",
    serves: ["Riverside", "Old Town", "Harbour"],
    note: "Fictional demo shelter.",
  },
  {
    name: "Northgate Animal Care",
    network: "https://northgate-animal-care.surge.sh/northgate_animal_care",
    site: "https://northgate-animal-care.surge.sh/",
    serves: ["Northgate", "Hillcrest", "Millbrook"],
    note: "Fictional demo shelter.",
  },
];

/** The fields of a report the assistant may read and change. Contact details are not here. */
export const PUBLIC_FIELDS = ["petName", "species", "breed", "colours", "size", "sex", "microchipped", "area", "lostOn", "marks"];

const DAY = 24 * 60 * 60 * 1000;

/** An empty report. */
export function emptyReport() {
  return {
    petName: "", species: "", breed: "", colours: "", size: "", sex: "", microchipped: null,
    area: "", lostOn: "", marks: "", ownerName: "", ownerPhone: "",
  };
}

/**
 * Check a date written YYYY-MM-DD.
 *
 * :param value: The text.
 * :return: True for a real calendar date.
 */
export function isDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/**
 * Whole days from one date to another (both YYYY-MM-DD).
 *
 * :param from: Start date.
 * :param to: End date.
 * :return: The number of days, negative when `to` is earlier.
 */
export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
}

/**
 * Check a partial change to the report and return the changed report.
 *
 * :param report: The current report.
 * :param changes: Fields to set (only PUBLIC_FIELDS, or ownerName/ownerPhone from the page form).
 * :param today: Today's date, YYYY-MM-DD.
 * :param allowContact: True only for the page's own form, never for the assistant.
 * :return: {ok: true, report} or {ok: false, reason, field}.
 */
export function applyChanges(report, changes, today, allowContact = false) {
  const next = { ...report };
  for (const [field, raw] of Object.entries(changes || {})) {
    const contact = field === "ownerName" || field === "ownerPhone";
    if (contact && !allowContact) {
      return { ok: false, reason: "Contact details can only be typed into the page's own form, never through the assistant.", field };
    }
    if (!contact && !PUBLIC_FIELDS.includes(field)) {
      return { ok: false, reason: `Unknown field ${field}.`, field };
    }
    if (field === "microchipped") {
      if (raw !== null && typeof raw !== "boolean") return { ok: false, reason: "microchipped must be true or false.", field };
      next[field] = raw;
      continue;
    }
    const value = String(raw ?? "").trim();
    if (value.length > 160) return { ok: false, reason: `${field} is too long (160 characters at most).`, field };
    if (field === "species" && value && !SPECIES.includes(value)) return { ok: false, reason: `Species must be one of: ${SPECIES.join(", ")}.`, field };
    if (field === "size" && value && !SIZES.includes(value)) return { ok: false, reason: `Size must be one of: ${SIZES.join(", ")}.`, field };
    if (field === "sex" && value && !SEXES.includes(value)) return { ok: false, reason: `Sex must be one of: ${SEXES.join(", ")}.`, field };
    if (field === "area" && value && !DISTRICTS.includes(value)) return { ok: false, reason: `Area must be one of: ${DISTRICTS.join(", ")}.`, field };
    if (field === "lostOn" && value) {
      if (!isDay(value)) return { ok: false, reason: "lostOn must be a date written YYYY-MM-DD.", field };
      if (today && daysBetween(value, today) < 0) return { ok: false, reason: "lostOn cannot be in the future.", field };
    }
    if (field === "ownerPhone" && value && !/^[+\d][\d\s()-]{5,24}$/.test(value)) {
      return { ok: false, reason: "That does not look like a phone number.", field };
    }
    next[field] = value;
  }
  return { ok: true, report: next };
}

/**
 * The report as the assistant may see it: no owner name or phone.
 *
 * :param report: The full report.
 * :return: Public fields plus whether contact details are saved.
 */
export function publicReport(report) {
  const out = {};
  for (const field of PUBLIC_FIELDS) out[field] = report[field];
  out.contactSaved = Boolean(report.ownerPhone);
  const missing = ["species", "colours", "size", "area", "lostOn"].filter((field) => !report[field]);
  out.missingForSearch = missing;
  return out;
}

/**
 * Add a shelter candidate to the checklist, or update the row with the same shelter and ID.
 *
 * :param list: The current checklist.
 * :param row: shelter, animalId, match, strayHoldEnds, page, why.
 * :param today: Today's date, YYYY-MM-DD.
 * :return: {ok: true, checklist} or {ok: false, reason, field}.
 */
export function addCandidate(list, row, today) {
  const shelter = SHELTER_DIRECTORY.find((entry) => entry.name === row.shelter);
  if (!shelter) {
    return { ok: false, reason: `Unknown shelter. Use one of: ${SHELTER_DIRECTORY.map((entry) => entry.name).join(", ")}.`, field: "shelter" };
  }
  if (!/^[A-Z]{2,4}-\d{2,5}$/.test(String(row.animalId || ""))) {
    return { ok: false, reason: "animalId must be the shelter's ID, such as RAS-2041.", field: "animalId" };
  }
  if (!isDay(row.strayHoldEnds)) {
    return { ok: false, reason: "strayHoldEnds must be the date from the shelter's answer, YYYY-MM-DD.", field: "strayHoldEnds" };
  }
  let page = String(row.page || "");
  try {
    if (new URL(page).origin !== new URL(shelter.site).origin) page = shelter.site;
  } catch {
    page = shelter.site;
  }
  const entry = {
    shelter: shelter.name,
    animalId: row.animalId,
    match: row.match === "strong" ? "strong" : "possible",
    strayHoldEnds: row.strayHoldEnds,
    daysLeft: today ? Math.max(daysBetween(today, row.strayHoldEnds), 0) : null,
    page,
    why: String(row.why || "").slice(0, 200),
    status: "to visit",
  };
  const rest = list.filter((item) => !(item.shelter === entry.shelter && item.animalId === entry.animalId));
  const checklist = [...rest, entry].sort((a, b) => a.strayHoldEnds.localeCompare(b.strayHoldEnds));
  return { ok: true, checklist };
}

/**
 * Check poster text before the page adds the owner's phone number to it.
 *
 * :param report: The full report.
 * :param args: headline and text written by the assistant.
 * :return: {ok: true, poster} or {ok: false, reason, field}.
 */
export function checkPoster(report, args) {
  const headline = String(args?.headline || "").trim();
  const text = String(args?.text || "").trim();
  if (!report.ownerPhone) {
    return { ok: false, reason: "Add your phone number in the page's report form first. The assistant never sees it; the page adds it to the poster.", field: "ownerPhone" };
  }
  if (!headline || headline.length > 60) return { ok: false, reason: "The headline must be 1-60 characters.", field: "headline" };
  if (!text || text.length > 420) return { ok: false, reason: "The poster text must be 1-420 characters.", field: "text" };
  // The only phone number on the poster is the one the owner typed into the form.
  if (/\d[\d\s()-]{6,}\d/.test(`${headline} ${text}`.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ""))) {
    return { ok: false, reason: "Leave phone numbers out of the text; the page adds the owner's number itself.", field: "text" };
  }
  return {
    ok: true,
    poster: {
      headline,
      text,
      contact: `Call ${report.ownerName ? `${report.ownerName} on ` : ""}${report.ownerPhone}`,
    },
  };
}
