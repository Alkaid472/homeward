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
      name: "get_shelter_directory",
      description: "List the animal shelters in Brookhaven that publish an agent network: name, network URL, website and the districts each serves. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, shelters: SHELTER_DIRECTORY, source: "https://alkaid472.github.io/homeward/" }),
    });
    actions.register({
      name: "get_lost_pet_report",
      description: "Read the visitor's lost-pet report (species, breed, colours, size, sex, microchip, district, date lost, marks), today's date, which fields are still missing for a shelter search, the shelter checklist with stray-hold deadlines, whether a poster exists, and the shelters Homeward knows. The owner's name and phone are never returned; contactSaved says whether they are on the page. Call it at the start of every turn that needs the report: the visitor can also edit the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "update_lost_pet_report",
      description: "Fill in or correct fields of the visible lost-pet report from what the visitor said. Only description fields: the site refuses names, phone numbers and addresses, which the visitor types into the page form themselves. The visitor sees the change on the page at once and can edit it. Returns the updated report or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          petName: { type: "string", maxLength: 40, description: "The pet's name." },
          species: { type: "string", enum: SPECIES },
          breed: { type: "string", maxLength: 60 },
          colours: { type: "string", maxLength: 120, description: "Colours and markings, such as 'golden with a white chest'." },
          size: { type: "string", enum: SIZES },
          sex: { type: "string", enum: SEXES },
          microchipped: { type: "boolean" },
          area: { type: "string", enum: DISTRICTS, description: "Brookhaven district where the pet was last seen." },
          lostOn: { type: "string", format: "date", description: "Date lost, YYYY-MM-DD. Work out relative dates such as 'Sunday' from today in website_get_lost_pet_report." },
          marks: { type: "string", maxLength: 160, description: "Collar, scars and other distinctive marks." },
        },
      },
      execute: (args) => App.page.updateReport(args, false),
    });
    actions.register({
      name: "add_to_checklist",
      description: "Add one shelter candidate to the visible checklist, sorted by the date its stray hold ends. Use only IDs, match labels, dates and links from a shelter's answer in this turn. Re-adding the same shelter and ID updates the row. The visitor can remove rows on the page.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["shelter", "animalId", "match", "strayHoldEnds"],
        properties: {
          shelter: { type: "string", enum: SHELTER_DIRECTORY.map((entry) => entry.name) },
          animalId: { type: "string", minLength: 4, maxLength: 10, description: "The shelter's animal ID, such as RAS-2041." },
          match: { type: "string", enum: ["strong", "possible"] },
          strayHoldEnds: { type: "string", format: "date", description: "From the shelter's answer." },
          page: { type: "string", maxLength: 200, description: "The animal's page link from the shelter's answer." },
          why: { type: "string", maxLength: 200, description: "One line: why it may match and what differs." },
        },
      },
      execute: (args) => App.page.addCandidate(args),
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
      description: "Put a printable LOST poster on the page from the poster_writer agent's headline and text. The page adds the owner's phone number itself: never put a phone number in the text. The browser asks the visitor to confirm first, because a printed or shared poster with their number cannot be taken back. Returns ok false with a reason when the page form has no phone number yet.",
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
