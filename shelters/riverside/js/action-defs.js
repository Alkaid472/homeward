// The shelter's two reads, described once for the page (site-actions.js) and for the
// action bridge that other agent sites use (bridge/bridge-actions.js).
import { DISTRICTS, SEXES, SIZES, SPECIES } from "./shelter-core.js";

export const SEARCH_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["species"],
  properties: {
    species: { type: "string", enum: SPECIES, description: "The lost pet's species." },
    colours: { type: "string", maxLength: 120, description: "Colours and markings in plain words, such as 'golden with a white chest'." },
    size: { type: "string", enum: SIZES, description: "small, medium or large." },
    sex: { type: "string", enum: SEXES, description: "male, female or unknown." },
    breed: { type: "string", maxLength: 60, description: "Breed or type, if known." },
    area: { type: "string", enum: Object.keys(DISTRICTS), description: "Brookhaven district where the pet was last seen." },
    lostSince: { type: "string", format: "date", description: "Date the pet went missing, YYYY-MM-DD." },
    microchipped: { type: "boolean", description: "True if the lost pet has a microchip." },
  },
};

export const SEARCH_DESCRIPTION = "Search the animals in this shelter's care right now for a lost pet. Takes only a description of the animal: never put the owner's name, phone, email or address in it. The shelter's own code scores each animal and returns up to five candidates with why they match, what differs, the intake date and the date the stray hold ends (after which the animal may be offered for adoption). Changes nothing.";

export const CLAIM_SCHEMA = { type: "object", properties: {}, additionalProperties: false };

export const CLAIM_DESCRIPTION = "Read how an owner reclaims an animal from this shelter: address, opening hours, documents to bring, fees, how many days strays are held and which districts it serves. Changes nothing.";
