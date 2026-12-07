// The shelter page: renders the animals in care and the claim section, and exports the
// page object that the page, its site actions and its tests share.
import { SHELTER } from "./shelter-data.js";
import { animalsInCare, claimInfo, searchFoundAnimals } from "./shelter-core.js";

/** The page object: one method per operation, used by the page and by the assistant. */
export class ShelterPage {
  /**
   * :param shelter: The shelter data.
   * :param today: Optional fixed date text for tests.
   */
  constructor(shelter, today) {
    this.shelter = shelter;
    this.today = today;
  }

  /** The animals in care and the shelter's facts, as plain data. */
  getState() {
    return {
      shelter: this.shelter.name,
      animalsInCare: animalsInCare(this.shelter, this.today),
      claim: claimInfo(this.shelter),
    };
  }

  /** Search the animals in care for a lost pet (see shelter-core.js). */
  searchFoundAnimals(args) {
    return searchFoundAnimals(this.shelter, args, this.today);
  }

  /** What an owner needs to claim an animal. */
  getClaimInfo() {
    return claimInfo(this.shelter);
  }
}

export const App = { page: new ShelterPage(SHELTER) };

/**
 * Fill the page's list of animals and its claim section.
 *
 * :param doc: The document.
 */
export function renderPage(doc) {
  const state = App.page.getState();
  const list = doc.querySelector("#animals");
  if (list) {
    list.replaceChildren();
    for (const animal of state.animalsInCare) {
      const card = doc.createElement("article");
      card.className = "animal";
      card.id = animal.id;
      const title = doc.createElement("h3");
      title.textContent = `${animal.id} · ${animal.breedGuess} (${animal.species})`;
      const meta = doc.createElement("p");
      meta.className = "meta";
      meta.textContent = `${animal.colours} · ${animal.size} · ${animal.sex} · found in ${animal.foundArea} on ${animal.intakeDate}`;
      const body = doc.createElement("p");
      body.textContent = animal.description;
      const hold = doc.createElement("p");
      hold.className = animal.strayHoldDaysLeft > 0 ? "hold" : "hold ended";
      hold.textContent = animal.strayHoldDaysLeft > 0
        ? `Stray hold ends ${animal.strayHoldEnds} (${animal.strayHoldDaysLeft} day${animal.strayHoldDaysLeft === 1 ? "" : "s"} left) · microchip: ${animal.microchip}`
        : `Stray hold ended ${animal.strayHoldEnds} · microchip: ${animal.microchip}`;
      card.append(title, meta, body, hold);
      list.append(card);
    }
  }
  const claim = state.claim;
  const set = (selector, text) => {
    const node = doc.querySelector(selector);
    if (node) node.textContent = text;
  };
  set("#claim-address", claim.address);
  set("#claim-hours", claim.openingHours);
  set("#claim-rule", claim.strayHoldRule);
  set("#claim-fees", claim.fees);
  const bring = doc.querySelector("#claim-bring");
  if (bring) {
    bring.replaceChildren(...claim.bring.map((item) => {
      const li = doc.createElement("li");
      li.textContent = item;
      return li;
    }));
  }
  set("#serves", claim.servesDistricts.join(", "));
}

if (typeof document !== "undefined") {
  renderPage(document);
}
