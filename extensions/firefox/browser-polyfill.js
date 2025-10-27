if (typeof browser !== "undefined" && typeof chrome === "undefined") {
  globalThis.chrome = browser;
}
