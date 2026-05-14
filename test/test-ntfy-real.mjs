// Real-network test: send one notification through ntfy.sh and assert HTTP 2xx.
// Run: AXIS_NTFY_TEST_TOPIC="axis-test-yourSecret" node test/test-ntfy-real.mjs
//
// This bypasses UXP entirely — it imports the adapter directly with Node's
// native fetch (Node 18+) and AbortController, both of which match the UXP
// surface ntfy.js relies on. A successful run proves the request shape is
// accepted by the actual ntfy.sh service.

import { sendNtfy } from "../src/channels/ntfy.js";
import { buildTestMessage } from "../src/core/messageBuilder.js";

const topic = process.env.AXIS_NTFY_TEST_TOPIC;
if (!topic) {
  console.error("Set AXIS_NTFY_TEST_TOPIC to a private topic (e.g. axis-test-7f9a2c1d3b)");
  process.exit(2);
}

const msg = buildTestMessage();
const result = await sendNtfy(msg, { topic });
console.log("ntfy result:", result);
process.exit(result.ok ? 0 : 1);
