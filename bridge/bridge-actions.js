// The read Homeward shares with every other agent site, through its action bridge:
// the directory of shelter agent networks it knows. It is the same public list the page
// shows, so callerOrigins is "*". Nothing here reads a visitor's report.
import { SHELTER_DIRECTORY } from "../js/homeward-core.js";

/** Shared reads for other agent sites, such as a vet clinic or a neighbourhood board. */
class BridgeActions {
  static EVERY_SITE = ["*"];

  /**
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register({
      name: "get_shelter_directory",
      description: "List the animal shelters in Brookhaven that publish an agent network: name, network URL, website and the districts each serves. Use it to find which shelter to ask about a found or lost animal. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ ok: true, shelters: SHELTER_DIRECTORY, source: "https://alkaid472.github.io/homeward/" }),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
