// The reads this shelter shares with every other agent site, through its action bridge.
// They return only what the public page already shows (animals in care and claim facts),
// so callerOrigins is "*". The bridge frame has no page: these reads use the shelter's
// data and rules on a fresh page object.
import { App } from "../js/shelter-page.js";
import { CLAIM_DESCRIPTION, CLAIM_SCHEMA, SEARCH_DESCRIPTION, SEARCH_SCHEMA } from "../js/action-defs.js";

/** Shared reads for partner sites such as Homeward. */
class BridgeActions {
  static EVERY_SITE = ["*"];

  /**
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      name: "search_found_animals",
      description: SEARCH_DESCRIPTION,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SEARCH_SCHEMA,
      execute: (args) => App.page.searchFoundAnimals(args),
    });
    actions.register({
      name: "get_claim_info",
      description: CLAIM_DESCRIPTION,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: CLAIM_SCHEMA,
      execute: () => App.page.getClaimInfo(),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
