const t = new URL("" + new URL("sketch-constraints.dart-xOj-eP1x.js", import.meta.url).href, import.meta.url);
let e;
self.onmessage = async ({ data: s }) => {
  try {
    await (e ?? (e = import(
      /* @vite-ignore */
      t.href
    ))), self.postMessage(JSON.parse(solveBrickwrightOutline(JSON.stringify(s))));
  } catch {
    self.postMessage({ status: "unavailable" });
  }
};
