import test from "node:test";
import assert from "node:assert/strict";
import { loadTsModule } from "../helpers/load-ts.mjs";

const { getGlassSurfaceProps, applyGlassSurface, useHoverGlass } =
  await loadTsModule("src/toolkit/index.ts");

test("getGlassSurfaceProps generates expected classes and CSS variables", () => {
  const defaultProps = getGlassSurfaceProps();
  assert.deepEqual(defaultProps.class, ["lw-glass-surface"]);
  assert.deepEqual(defaultProps.style, {});

  const hoverProps = getGlassSurfaceProps({
    hover: true,
    active: true,
    blur: 18,
    saturate: 150,
    radius: 20,
  });
  assert.deepEqual(hoverProps.class, [
    "lw-glass-surface",
    "lw-glass-hover",
    "is-glass-active",
  ]);
  assert.deepEqual(hoverProps.style, {
    "--lw-glass-blur": "18px",
    "--lw-glass-saturate": "150%",
    "--lw-glass-radius": "20px",
  });

  const menuProps = getGlassSurfaceProps({ role: "menu", active: true });
  assert.deepEqual(menuProps.class, ["lw-glass-surface", "lw-glass-menu", "is-glass-active"]);

  const drawerProps = getGlassSurfaceProps({ role: "drawer", active: true });
  assert.deepEqual(drawerProps.class, ["lw-glass-surface", "lw-glass-drawer", "is-glass-active"]);

  const modalProps = getGlassSurfaceProps({ role: "modal", active: true });
  assert.deepEqual(modalProps.class, ["lw-glass-surface", "lw-glass-modal", "is-glass-active"]);
  assert.equal("--lw-glass-radius" in modalProps.style, false);

  const zeroRadiusProps = getGlassSurfaceProps({ role: "menu", active: true, radius: 0 });
  assert.equal(zeroRadiusProps.style["--lw-glass-radius"], "0px");
});

test("applyGlassSurface mounts classes/variables and restores on cleanup", () => {
  const classes = new Set();
  const props = new Map([["--lw-glass-radius", "12px"]]);
  const fakeEl = {
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
    },
    style: {
      getPropertyValue: (k) => props.get(k) || "",
      setProperty: (k, v) => props.set(k, v),
      removeProperty: (k) => props.delete(k),
    },
  };

  const cleanup = applyGlassSurface(fakeEl, { hover: true, blur: 24, radius: 18 });
  assert.equal(classes.has("lw-glass-surface"), true);
  assert.equal(classes.has("lw-glass-hover"), true);
  assert.equal(props.get("--lw-glass-blur"), "24px");
  assert.equal(props.get("--lw-glass-radius"), "18px");

  cleanup();
  assert.equal(classes.has("lw-glass-surface"), false);
  assert.equal(classes.has("lw-glass-hover"), false);
  assert.equal(props.has("--lw-glass-blur"), false);
  assert.equal(props.get("--lw-glass-radius"), "12px");
});

test("useHoverGlass handles enter, delayed leave, and dispose", async () => {
  const states = [];
  const hover = useHoverGlass((active) => states.push(active), 30);
  assert.equal(hover.active, false);

  hover.onEnter();
  assert.equal(hover.active, true);

  hover.onLeave();
  assert.equal(hover.active, true);

  await new Promise((r) => setTimeout(r, 50));
  assert.equal(hover.active, false);
  assert.deepEqual(states, [true, false]);

  hover.onEnter();
  hover.onLeave();
  hover.dispose();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(hover.active, true);
});
