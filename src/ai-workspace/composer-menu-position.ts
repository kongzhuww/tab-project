// Keep short composer menus inside the workspace, including the space reserved for the Dock.
export function composerMenuPosition(anchor:HTMLElement,preferUp=false) {
  const rect=anchor.getBoundingClientRect();
  const bounds=anchor.closest('main')?.getBoundingClientRect();
  const top=rect.top-(bounds?.top ?? 0)-18;
  const bottom=(bounds?.bottom ?? window.innerHeight)-rect.bottom-18;
  const above=bottom<300 ? top>bottom : preferUp && top>=300;
  return {above,maxHeight:Math.max(80,above ? top : bottom)};
}
