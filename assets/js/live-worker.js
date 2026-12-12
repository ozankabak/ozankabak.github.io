// Runs a live document's model off the main thread (see live-doc.js). The page module's URL
// comes in the worker's own query string.
const mod = new URL(self.location.href).searchParams.get("module");
const ready = import(mod).then(async (page) => ({ page, data: page.load ? await page.load() : null }));

self.onmessage = async (e) => {
  const { seq, x } = e.data;
  try {
    const { page, data } = await ready;
    self.postMessage({ seq, r: page.compute(x, data) });
  } catch (err) {
    self.postMessage({ seq, error: String(err && err.stack || err) });
  }
};
