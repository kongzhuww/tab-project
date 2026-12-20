<script setup lang="ts">
const LONG_PRESS_RING_CIRCUMFERENCE = 2 * Math.PI * 18;

defineProps<{
  indicator: {
    visible: boolean;
    x: number;
    y: number;
    progress: number;
  };
}>();
</script>

<template>
  <Teleport to="body">
    <div
      v-if="indicator.visible"
      class="hero-longpress-ring"
      :style="{ left: `${indicator.x}px`, top: `${indicator.y}px` }"
      aria-hidden="true"
    >
      <svg viewBox="0 0 44 44">
        <circle class="hero-longpress-track" cx="22" cy="22" r="18" />
        <circle
          class="hero-longpress-fill"
          cx="22"
          cy="22"
          r="18"
          :style="{
            strokeDasharray: `${LONG_PRESS_RING_CIRCUMFERENCE}`,
            strokeDashoffset: `${LONG_PRESS_RING_CIRCUMFERENCE * (1 - indicator.progress)}`,
          }"
        />
      </svg>
      <span class="hero-longpress-dot"></span>
    </div>
  </Teleport>
</template>

<style scoped>
.hero-longpress-ring {
  position: fixed;
  z-index: 2147483640;
  width: 44px;
  height: 44px;
  transform: translate(-50%, -50%);
  border-radius: 999px;
  background: color-mix(in srgb, var(--panel, #ffffff) 88%, transparent);
  border: 1px solid var(--border, rgba(15, 23, 42, 0.14));
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.18);
  pointer-events: none;
  display: grid;
  place-items: center;
  animation: heroLongPressIn 0.12s ease-out;
}
@keyframes heroLongPressIn {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.84);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}
.hero-longpress-ring svg {
  width: 40px;
  height: 40px;
  transform: rotate(-90deg);
}
.hero-longpress-track {
  fill: none;
  stroke: color-mix(in srgb, var(--border, #cbd5e1) 85%, transparent);
  stroke-width: 3.5;
}
.hero-longpress-fill {
  fill: none;
  stroke: var(--brand-accent);
  stroke-width: 3.5;
  stroke-linecap: round;
}
.hero-longpress-dot {
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--brand-accent);
}
</style>
