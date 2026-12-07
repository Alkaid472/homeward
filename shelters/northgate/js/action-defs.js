// The shelter's two reads, described once for the page (site-actions.js) and for the
// action bridge that other agent sites use (bridge/bridge-actions.js).
import { DISTRICTS, SEXES, SIZES, SPECIES } from "./shelter-core.js";

export const SEARCH_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["species"],
  properties: {
    species: { type: "string", enum: SPECIES, description: "The lost pet's species." },
    colours: { type: "string", maxLength: 120, },
    size: { type: "string", enum: SIZES, description: "small, medium or large." },
    sex: { type: "string", enum: SEXES, description: "male, female or unknown." },
    breed: { type: "string", maxLength: 60, description: "Breed or type, if known." },
    area: { type: "string", enum: Object.keys(DISTRICTS) },
    lostSince: { type: "string", format: "date" },
    microchipped: { type: "boolean", description: "True if the lost pet has a microchip." },
  },
};

export const SEARCH_DESCRIPTION = "Search the animals in this shelter's care for a lost pet, from a description only (no owner details). The shelter's code returns up to three scored candidates with why they match, what differs, intake date and stray-hold end date.";

export const CLAIM_SCHEMA = { type: "object", properties: {}, additionalProperties: false };

export const CLAIM_DESCRIPTION = "Read how to reclaim an animal here: address, hours, documents, fees, hold days, districts served.";
