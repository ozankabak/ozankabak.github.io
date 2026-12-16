// Runs a live document's model off the main thread (see live-doc.js). The page module's URL
// comes in the worker's own query string.
const mod = new URL(self.location.href).searchParams.get("module");
const ready = import(mod).then(async (page) => ({ page, data: page.load ? await page.load() : null }));

// Only the newest request counts: while the model runs, a slider can send several more, and
// computing each in turn would make the reader wait for answers no one reads.
let next = null, running = false;
self.onmessage = (e) => {
  next = e.data;
  if (!running) { running = true; setTimeout(run, 0); } // after the messages already waiting
};

async function run() {
  const { seq, x } = next;
  next = null;
  try {
    const { page, data } = await ready;
    self.postMessage({ seq, r: page.compute(x, data) });
  } catch (err) {
    self.postMessage({ seq, error: String(err && err.stack || err) });
  }
  if (next) setTimeout(run, 0); // a newer request came while this one ran
  else running = false;
}
