// Registers Homeward's operations with the agent runtime ("actions.module" in the manifest).
// Each action wraps a method the page's own form and buttons use (js/homeward-page.js).
import { App } from "./js/homeward-page.js";
import { DISTRICTS, SEXES, SHELTER_DIRECTORY, SIZES, SPECIES } from "./js/homeward-core.js";

/** Homeward's site actions. */
class SiteActions {
  /**
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      name: "get_lost_pet_report",
      description: "Read today's date, the lost-pet report (no owner contact details; contactSaved says if a phone is on the page), fields missing for a search, the checklist and whether a poster exists. Call it first in each turn: the visitor can edit the page too.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "update_lost_pet_report",
      description: "Fill in or correct description fields of the visible report. The site refuses contact details. Returns today's date, the whole report and the checklist, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          petName: { type: "string", maxLength: 40 },
          species: { type: "string", enum: SPECIES },
          breed: { type: "string", maxLength: 60 },
          colours: { type: "string", maxLength: 120, },
          size: { type: "string", enum: SIZES },
          sex: { type: "string", enum: SEXES },
          microchipped: { type: "boolean" },
          area: { type: "string", enum: DISTRICTS },
          lostOn: { type: "string", format: "date" },
          marks: { type: "string", maxLength: 160 },
        },
      },
      execute: (args) => App.page.updateReport(args, false),
    });
    actions.register({
      name: "add_to_checklist",
      description: "Add every candidate from a shelter's answer to the visible checklist in one call (sorted by hold end date). Use only IDs, dates and links the shelter gave.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["candidates"],
        properties: {
          candidates: {
            type: "array",
            minItems: 1,
            maxItems: 8,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["shelter", "animalId", "match", "strayHoldEnds"],
              properties: {
                shelter: { type: "string", enum: SHELTER_DIRECTORY.map((entry) => entry.name) },
                animalId: { type: "string", minLength: 4, maxLength: 10 },
                match: { type: "string", enum: ["strong", "possible"] },
                strayHoldEnds: { type: "string", format: "date" },
                page: { type: "string", maxLength: 200 },
                why: { type: "string", maxLength: 200 },
              },
            },
          },
        },
      },
      execute: (args) => App.page.addCandidates(args.candidates),
    });
    actions.register({
      name: "remove_from_checklist",
      description: "Remove one candidate from the checklist when the visitor asks.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shelter", "animalId"],
        properties: {
          shelter: { type: "string", enum: SHELTER_DIRECTORY.map((entry) => entry.name) },
          animalId: { type: "string", minLength: 4, maxLength: 10 },
        },
      },
      execute: (args) => App.page.removeCandidate(args.shelter, args.animalId),
    });
    actions.register({
      name: "make_poster",
      description: "Put a printable LOST poster on the page from poster_writer's headline and text. Never put a phone number in the text: the page adds the owner's number. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["headline", "text"],
        properties: {
          headline: { type: "string", minLength: 1, maxLength: 60 },
          text: { type: "string", minLength: 1, maxLength: 420 },
        },
      },
      execute: (args) => App.page.makePoster(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
