// Shelter rules shared by the demo shelter sites: matching a lost-pet description against
// the animals in care, and working out each stray-hold deadline. Pure functions, no DOM,
// so the page, its site actions, its action bridge and the Node tests all run the same code.
//
// The town (Brookhaven), the shelters and every animal are fictional demo data.

/** Districts of the fictional town and which ones border each other. */
export const DISTRICTS = {
  "Old Town": ["Riverside", "Hillcrest", "Harbour"],
  "Riverside": ["Old Town", "Millbrook", "Harbour"],
  "Harbour": ["Old Town", "Riverside"],
  "Hillcrest": ["Old Town", "Northgate"],
  "Northgate": ["Hillcrest", "Millbrook"],
  "Millbrook": ["Riverside", "Northgate"],
};

export const SPECIES = ["dog", "cat", "rabbit", "bird", "other"];
export const SIZES = ["small", "medium", "large"];
export const SEXES = ["male", "female", "unknown"];

/** Colour and pattern words, with the spellings people use for the same thing. */
const COLOUR_WORDS = {
  black: ["black", "dark"],
  white: ["white"],
  brown: ["brown", "chocolate", "liver"],
  tan: ["tan", "fawn", "beige", "sandy", "golden", "gold", "yellow", "red"],
  ginger: ["ginger", "orange", "marmalade"],
  grey: ["grey", "gray", "blue", "silver"],
  cream: ["cream", "buff"],
  tabby: ["tabby", "striped", "stripes", "mackerel"],
  tortoiseshell: ["tortoiseshell", "tortie", "calico"],
  brindle: ["brindle"],
  spotted: ["spotted", "spots", "merle", "dalmatian"],
  tricolour: ["tricolour", "tricolor", "tri"],
};

const DAY = 24 * 60 * 60 * 1000;

/**
 * Turn a free-text colour description into canonical colour words.
 *
 * :param text: Words such as "golden with a white chest".
 * :return: A sorted list of canonical colours, such as ["tan", "white"].
 */
export function colourWords(text) {
  const words = String(text || "").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const found = new Set();
  for (const [canonical, spellings] of Object.entries(COLOUR_WORDS)) {
    if (words.some((word) => spellings.includes(word))) {
      found.add(canonical);
    }
  }
  return [...found].sort();
}

/**
 * Parse a YYYY-MM-DD date as a UTC midnight timestamp.
 *
 * :param value: The date text.
 * :return: Milliseconds, or NaN when the text is not a real date.
 */
export function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {
    return NaN;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value ? NaN : time;
}

/**
 * Format a UTC timestamp as YYYY-MM-DD.
 *
 * :param time: Milliseconds.
 * :return: The date text.
 */
export function formatDay(time) {
  return new Date(time).toISOString().slice(0, 10);
}

/**
 * Today's date as YYYY-MM-DD in UTC, or a fixed date passed in by tests.
 *
 * :param today: Optional fixed date text.
 * :return: The date text.
 */
export function todayText(today) {
  return today || formatDay(Date.now());
}

/**
 * The animals in care with real dates: intake date, end of the stray hold, days left.
 * Demo data stores intake as "days before today" so the demo never goes stale.
 *
 * :param shelter: The shelter's data module export.
 * :param today: Optional fixed date text for tests.
 * :return: A list of animals as plain data.
 */
export function animalsInCare(shelter, today) {
  const now = parseDay(todayText(today));
  return shelter.animals.map((animal) => {
    const intake = now - animal.intakeDaysAgo * DAY;
    const holdEnds = intake + shelter.holdDays * DAY;
    const daysLeft = Math.round((holdEnds - now) / DAY);
    const { intakeDaysAgo, ...rest } = animal;
    return {
      ...rest,
      intakeDate: formatDay(intake),
      strayHoldEnds: formatDay(holdEnds),
      strayHoldDaysLeft: Math.max(daysLeft, 0),
      status: daysLeft > 0 ? "stray hold: waiting for an owner" : "hold ended: may be offered for adoption",
      page: `${shelter.siteUrl}#${animal.id}`,
    };
  });
}

/**
 * Check a search request and turn it into clean criteria.
 *
 * :param input: species, colours, size, sex, breed, area, lostSince, microchipped.
 * :return: {ok: true, criteria} or {ok: false, reason, field}.
 */
export function cleanCriteria(input) {
  const args = input || {};
  const species = String(args.species || "").toLowerCase();
  if (!SPECIES.includes(species)) {
    return { ok: false, reason: `Species must be one of: ${SPECIES.join(", ")}.`, field: "species" };
  }
  if (args.size && !SIZES.includes(String(args.size).toLowerCase())) {
    return { ok: false, reason: `Size must be one of: ${SIZES.join(", ")}.`, field: "size" };
  }
  if (args.sex && !SEXES.includes(String(args.sex).toLowerCase())) {
    return { ok: false, reason: `Sex must be one of: ${SEXES.join(", ")}.`, field: "sex" };
  }
  if (args.area && !Object.hasOwn(DISTRICTS, args.area)) {
    return { ok: false, reason: `Area must be one of the Brookhaven districts: ${Object.keys(DISTRICTS).join(", ")}.`, field: "area" };
  }
  let lostSince = null;
  if (args.lostSince) {
    lostSince = parseDay(args.lostSince);
    if (Number.isNaN(lostSince)) {
      return { ok: false, reason: "lostSince must be a date written YYYY-MM-DD.", field: "lostSince" };
    }
  }
  return {
    ok: true,
    criteria: {
      species,
      colours: colourWords(args.colours),
      size: args.size ? String(args.size).toLowerCase() : "",
      sex: args.sex ? String(args.sex).toLowerCase() : "",
      breedWords: String(args.breed || "").toLowerCase().split(/[^a-z]+/).filter((word) => word.length > 2),
      area: args.area || "",
      lostSince,
      microchipped: args.microchipped === true ? true : args.microchipped === false ? false : null,
    },
  };
}

/**
 * Score one animal against the criteria. Points and reasons are both returned, so the
 * agent explains the code's decision instead of making its own.
 *
 * :param animal: An animal from animalsInCare().
 * :param criteria: Clean criteria from cleanCriteria().
 * :return: {score, reasons, conflicts}, or null when the animal cannot be the lost pet.
 */
export function scoreAnimal(animal, criteria) {
  if (animal.species !== criteria.species) {
    return null;
  }
  // An animal that came in more than a day before the pet was lost cannot be it.
  if (criteria.lostSince !== null && parseDay(animal.intakeDate) < criteria.lostSince - DAY) {
    return null;
  }
  let score = 0;
  const reasons = [];
  const conflicts = [];
  const animalColours = colourWords(animal.colours);
  const shared = criteria.colours.filter((colour) => animalColours.includes(colour));
  if (shared.length) {
    score += 3 * shared.length;
    reasons.push(`colour: ${shared.join(", ")}`);
  } else if (criteria.colours.length && animalColours.length) {
    conflicts.push(`colour differs (${animal.colours})`);
  }
  if (criteria.size) {
    if (animal.size === criteria.size) {
      score += 2;
      reasons.push(`size: ${animal.size}`);
    } else {
      conflicts.push(`size ${animal.size}`);
    }
  }
  if (criteria.sex && criteria.sex !== "unknown" && animal.sex !== "unknown") {
    if (animal.sex === criteria.sex) {
      score += 2;
      reasons.push(`sex: ${animal.sex}`);
    } else {
      score -= 3;
      conflicts.push(`sex ${animal.sex}`);
    }
  }
  const breedHits = criteria.breedWords.filter((word) => animal.breedGuess.toLowerCase().includes(word));
  if (breedHits.length) {
    score += 2;
    reasons.push(`looks like: ${animal.breedGuess}`);
  }
  if (criteria.area) {
    if (animal.foundArea === criteria.area) {
      score += 2;
      reasons.push(`found in ${animal.foundArea}`);
    } else if (DISTRICTS[criteria.area].includes(animal.foundArea)) {
      score += 1;
      reasons.push(`found next door, in ${animal.foundArea}`);
    }
  }
  if (criteria.microchipped === true && animal.microchip === "none found") {
    conflicts.push("no microchip found on scan, but the lost pet is chipped (chips can fail or migrate; still worth a look)");
  }
  return { score, reasons, conflicts };
}

/**
 * Search the animals in care for a lost pet.
 *
 * :param shelter: The shelter's data module export.
 * :param input: The search request.
 * :param today: Optional fixed date text for tests.
 * :return: {ok: true, ...} with up to five candidates, or {ok: false, reason, field}.
 */
export function searchFoundAnimals(shelter, input, today) {
  const checked = cleanCriteria(input);
  if (!checked.ok) {
    return checked;
  }
  const candidates = [];
  for (const animal of animalsInCare(shelter, today)) {
    const result = scoreAnimal(animal, checked.criteria);
    if (result && result.score >= 3) {
      candidates.push({
        match: result.score >= 10 ? "strong" : "possible",
        score: result.score,
        why: result.reasons,
        differences: result.conflicts,
        id: animal.id,
        species: animal.species,
        description: animal.description,
        colours: animal.colours,
        size: animal.size,
        sex: animal.sex,
        breedGuess: animal.breedGuess,
        foundArea: animal.foundArea,
        intakeDate: animal.intakeDate,
        strayHoldEnds: animal.strayHoldEnds,
        strayHoldDaysLeft: animal.strayHoldDaysLeft,
        status: animal.status,
        microchip: animal.microchip,
        page: animal.page,
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.strayHoldDaysLeft - b.strayHoldDaysLeft);
  return {
    ok: true,
    shelter: shelter.name,
    checkedOn: todayText(today),
    animalsInCare: shelter.animals.length,
    candidates: candidates.slice(0, 5),
    note: candidates.length
      ? "Scores come from the shelter's matching code. Only the owner can confirm a match, in person, with proof of ownership."
      : "No animal in care matches this description today. New animals arrive daily, so check again tomorrow.",
    howToClaim: `${shelter.siteUrl}#claim`,
  };
}

/**
 * What an owner needs to claim an animal: hours, address, documents, fees, hold rule.
 *
 * :param shelter: The shelter's data module export.
 * :return: Plain data.
 */
export function claimInfo(shelter) {
  return {
    ok: true,
    shelter: shelter.name,
    address: shelter.address,
    phone: shelter.phone,
    openingHours: shelter.hours,
    strayHoldDays: shelter.holdDays,
    strayHoldRule: `Strays are held ${shelter.holdDays} days from intake for their owner. After that they may be offered for adoption.`,
    bring: shelter.documents,
    fees: shelter.fees,
    servesDistricts: shelter.serves,
    page: `${shelter.siteUrl}#claim`,
    demo: "Fictional demo shelter in the made-up town of Brookhaven.",
  };
}
