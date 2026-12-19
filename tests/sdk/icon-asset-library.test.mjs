import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadTsModule } from "../helpers/load-ts.mjs";

const { ICON_META, ICON_SYMBOLS, isIconName, resolveIconName, renderIconUseSvg } =
  await loadTsModule("src/icons/index.ts");

test("src/icons asset library keeps SVG sources in sync with generated sprite symbols", () => {
  assert.ok(ICON_META.length >= 40);
  for (const item of ICON_META) {
    assert.ok(fs.existsSync(path.resolve(item.source)), `Missing source file: ${item.source}`);
    assert.ok(ICON_SYMBOLS[item.name].includes(`id="lw-icon-${item.name}"`));
  }
  assert.equal(isIconName("sun"), true);
  assert.equal(isIconName("cloud-rain"), true);
  assert.equal(resolveIconName("☀️"), "sun");
  assert.equal(resolveIconName("☂️"), "umbrella");

  const useSvg = renderIconUseSvg("sun", { size: 20, className: "wx-icon" });
  assert.equal(useSvg, '<svg width="20" height="20" aria-hidden="true" class="wx-icon"><use href="#lw-icon-sun" /></svg>');
});
