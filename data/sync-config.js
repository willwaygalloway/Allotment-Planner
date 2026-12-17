/* Address of your sync service (the Cloudflare Worker in sync/worker.js), e.g.
   window.SYNC_URL = "https://allotment-sync.yourname.workers.dev";
   Leave it empty and the planner works as before, saving on each device only. */
window.SYNC_URL = "https://allotment-sync.willwaygalloway.workers.dev";
/* Feedback from people trying the planner goes to the same service (see sync/worker.js). */
window.FEEDBACK_URL = window.SYNC_URL;
