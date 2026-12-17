const flashes = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
export async function revealLocated(find: () => HTMLElement | null): Promise<boolean> {
  for (let attempt = 0; attempt < 15; attempt++) {
    const element = find();
    if (element?.isConnected && element.getClientRects().length) {
      clearTimeout(flashes.get(element));
      element.scrollIntoView({ block: "nearest", inline: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      element.classList.add("tp-locate-target");
      flashes.set(element, setTimeout(() => { element.classList.remove("tp-locate-target"); flashes.delete(element); }, 2400));
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  return false;
}
