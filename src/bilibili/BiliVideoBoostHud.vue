<script setup lang="ts">
import type { VideoHoldHudState } from "./video-hold-speed";

defineProps<{
  hud: VideoHoldHudState | null;
}>();
</script>

<template>
  <Transition name="bili-boost-fade">
    <div
      v-if="hud"
      class="bili-video-boost-hud"
      :class="{
        'is-boosting': hud.boosting,
        'is-backward': hud.direction === 'backward'
      }"
      role="status"
      aria-live="polite"
    >
      <span
        v-if="hud.boosting"
        class="bili-video-boost-arrows"
        :class="{ 'is-backward': hud.direction === 'backward' }"
        aria-hidden="true"
      >
        <i></i><i></i><i></i>
      </span>
      <span class="bili-video-boost-text">{{ hud.text }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.bili-video-boost-hud {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.74);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.36);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.2px;
  line-height: 1;
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}

.bili-video-boost-hud.is-boosting {
  border-color: var(--window-focus-color, #00aeec);
  box-shadow: 0 6px 20px rgba(0, 174, 236, 0.25), 0 4px 14px rgba(0, 0, 0, 0.35);
}

.bili-video-boost-arrows {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.bili-video-boost-arrows i {
  display: block;
  width: 5px;
  height: 5px;
  border-top: 2px solid var(--window-focus-color, #00aeec);
  border-right: 2px solid var(--window-focus-color, #00aeec);
  transform: rotate(45deg);
  opacity: 0.35;
  animation: biliBoostArrowPulse 0.9s infinite ease-in-out;
}

.bili-video-boost-arrows.is-backward i {
  transform: rotate(-135deg);
}

.bili-video-boost-arrows i:nth-child(2) {
  animation-delay: 0.15s;
}

.bili-video-boost-arrows i:nth-child(3) {
  animation-delay: 0.3s;
}

.bili-video-boost-arrows.is-backward i:nth-child(1) {
  animation-delay: 0.3s;
}

.bili-video-boost-arrows.is-backward i:nth-child(2) {
  animation-delay: 0.15s;
}

.bili-video-boost-arrows.is-backward i:nth-child(3) {
  animation-delay: 0s;
}

@keyframes biliBoostArrowPulse {
  0%, 100% {
    opacity: 0.3;
  }
  50% {
    opacity: 1;
  }
}

.bili-boost-fade-enter-active,
.bili-boost-fade-leave-active {
  transition: opacity 0.14s ease, transform 0.14s ease;
}

.bili-boost-fade-enter-from,
.bili-boost-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -4px);
}
</style>
