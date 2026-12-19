/* Security headers for the planner's own web address (site/worker.js) and the trial copy
   (scripts/build_trial_worker.mjs copies this function in). Everything the planner loads comes from
   its own address, and the only other place it talks to is the sync and feedback service (connect).
   Keep this function self-contained: the trial build copies its source text. */
export function secure(h, path, connect){
  const old = /^\/full(\/|$)/.test(path); /* the older single-file planner keeps its script and fonts inside the page */
  h.set("Content-Security-Policy", [
    "default-src 'self'",
    "script-src 'self'" + (old ? " 'unsafe-inline'" : ""),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'" + (old ? " data:" : ""),
    "connect-src 'self'" + (connect ? " " + connect : ""),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join("; "));
  h.set("Strict-Transport-Security", "max-age=31536000");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  return h;
}
