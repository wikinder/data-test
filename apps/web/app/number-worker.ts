import { describeNumber } from "./number-rows";

// Factorization can take seconds within its budget; running it here keeps
// the page responsive. The result is plain strings, so it structured-clones.
self.addEventListener("message", (event: MessageEvent<string>) => {
  // DedicatedWorkerGlobalScope.postMessage has no targetOrigin parameter.
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  self.postMessage(describeNumber(event.data));
});
