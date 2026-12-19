/* Address of your sync service (the Cloudflare Worker in sync/worker.js), e.g.
   window.SYNC_URL = "https://allotment-sync.yourname.workers.dev";
   Leave it empty and the planner works as before, saving on each device only. */
window.SYNC_URL = "https://allotment-sync.willwaygalloway.workers.dev";
/* Feedback from people trying the planner goes to the same service (see sync/worker.js). */
window.FEEDBACK_URL = window.SYNC_URL;
/* Your Ko-fi page, e.g. "https://ko-fi.com/yourname": shown as a small "chip in" link next to feedback.
   Leave it empty and nothing is shown. Only ko-fi.com addresses are used. */
window.KOFI_URL = "https://ko-fi.com/willotment";
/* The planner's own web address. Once it's set, the old address(es) below forward visitors there and
   bring each browser's saved plan with them (see move.js). Leave it empty to stay where it is. */
window.SITE_HOME = "https://allotmentplan.com";
window.MOVED_FROM = ["https://willwaygalloway.github.io"];
