// Registers the shelter page's reads with the agent runtime ("actions.module").
import { App } from "./js/shelter-page.js";
import { CLAIM_DESCRIPTION, CLAIM_SCHEMA, SEARCH_DESCRIPTION, SEARCH_SCHEMA } from "./js/action-defs.js";

/** The shelter's actions on its own page. */
class SiteActions {
  /**
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      name: "search_found_animals",
      description: SEARCH_DESCRIPTION,
      effect: "read",
      inputSchema: SEARCH_SCHEMA,
      execute: (args) => App.page.searchFoundAnimals(args),
    });
    actions.register({
      name: "get_claim_info",
      description: CLAIM_DESCRIPTION,
      effect: "read",
      inputSchema: CLAIM_SCHEMA,
      execute: () => App.page.getClaimInfo(),
    });
  }
}

export const registerActions = SiteActions.registerActions;
