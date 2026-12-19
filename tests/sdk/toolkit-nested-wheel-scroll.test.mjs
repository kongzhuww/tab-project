import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

async function loadNestedScroll() {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL("../../src/toolkit/nested-wheel-scroll.ts", import.meta.url))],
    bundle: true,
    format: "esm",
    write: false,
    platform: "node",
  });
  return import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);
}

test("decideNestedWheelTarget prioritizes vertical scroll and falls back to horizontal at top/bottom", async () => {
  const { decideNestedWheelTarget } = await loadNestedScroll();

  const vMiddle = { scrollTop: 40, scrollHeight: 300, clientHeight: 100 };
  const vTop = { scrollTop: 0, scrollHeight: 300, clientHeight: 100 };
  const vBottom = { scrollTop: 200, scrollHeight: 300, clientHeight: 100 };
  const hMiddle = { scrollLeft: 60, scrollWidth: 600, clientWidth: 300 };
  const hLeft = { scrollLeft: 0, scrollWidth: 600, clientWidth: 300 };

  assert.equal(decideNestedWheelTarget(vMiddle, hMiddle, 20, "vertical"), "vertical");
  assert.equal(decideNestedWheelTarget(vMiddle, hMiddle, -20, "vertical"), "vertical");
  assert.equal(decideNestedWheelTarget(vTop, hMiddle, -20, "vertical"), "horizontal");
  assert.equal(decideNestedWheelTarget(vBottom, hMiddle, 20, "vertical"), "horizontal");
  assert.equal(decideNestedWheelTarget(vTop, hLeft, -20, "vertical"), "none");
});

test("decideNestedWheelTarget supports horizontal priority and falls back to vertical at left/right", async () => {
  const { decideNestedWheelTarget } = await loadNestedScroll();

  const vMiddle = { scrollTop: 40, scrollHeight: 300, clientHeight: 100 };
  const hMiddle = { scrollLeft: 60, scrollWidth: 600, clientWidth: 300 };
  const hLeft = { scrollLeft: 0, scrollWidth: 600, clientWidth: 300 };
  const hRight = { scrollLeft: 300, scrollWidth: 600, clientWidth: 300 };

  assert.equal(decideNestedWheelTarget(vMiddle, hMiddle, 20, "horizontal"), "horizontal");
  assert.equal(decideNestedWheelTarget(vMiddle, hMiddle, -20, "horizontal"), "horizontal");
  assert.equal(decideNestedWheelTarget(vMiddle, hLeft, -20, "horizontal"), "vertical");
  assert.equal(decideNestedWheelTarget(vMiddle, hRight, 20, "horizontal"), "vertical");
});

test("computeScrollStep scales wheel delta with default slower speed and custom speed", async () => {
  const { computeScrollStep } = await loadNestedScroll();

  assert.equal(computeScrollStep(100), 45);
  assert.equal(computeScrollStep(-100), -45);
  assert.equal(computeScrollStep(100, 0.25), 25);
  assert.equal(computeScrollStep(100, 0), 45);
});
