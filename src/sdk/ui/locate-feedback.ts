const flashes = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

export interface RevealLocatedOptions {
  block?: ScrollLogicalPosition;
  inline?: ScrollLogicalPosition;
  durationMs?: number;
}

export async function revealLocated(
  find: () => HTMLElement | null,
  options: RevealLocatedOptions = {}
): Promise<boolean> {
  const block = options.block ?? "center";
  const inline = options.inline ?? "center";
  const durationMs = options.durationMs ?? 2800;
  for (let attempt = 0; attempt < 15; attempt++) {
    const element = find();
    if (element?.isConnected && element.getClientRects().length) {
      clearTimeout(flashes.get(element));
      const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      element.scrollIntoView({ block, inline, behavior: reduced ? "auto" : "smooth" });
      element.classList.remove("tp-locate-target");
      void element.offsetWidth;
      element.classList.add("tp-locate-target");
      flashes.set(
        element,
        setTimeout(() => {
          element.classList.remove("tp-locate-target");
          flashes.delete(element);
        }, durationMs)
      );
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  return false;
}
