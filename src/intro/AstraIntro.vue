<script setup lang="ts">
// Ad Astra 三幕开屏适配；来源和 MIT 声明见 THIRD-PARTY-LICENSES.md。
import { computed } from "vue";

const props = defineProps<{ progress: number }>();
// 与宿主的缓动进度同步，预览、正常启动和跳过不再各自维护定时器。
const beat = computed(() => props.progress < 60 ? 1 : props.progress < 97 ? 2 : 3);
const labels = ["IDENTITY VERIFICATION", "SYSTEM READ", "SESSION AUTHORIZED"];
</script>

<template>
  <div class="astra-boot" aria-hidden="true">
    <div class="grid-plane"></div>
    <header><strong>RHINE OS <i>//</i> AD ASTRA</strong><span>[ SKIP / ESC ]</span></header>
    <div class="orbit-field"></div>
    <div :key="beat" class="stage">
      <template v-if="beat === 1">
        <div class="identity">身份资料确认</div>
        <span>IDENTITY VERIFICATION</span>
        <small>AUTH HANDSHAKE <i>//</i> {{ progress < 38 ? 'VERIFYING' : 'CONFIRMED' }}</small>
      </template>
      <template v-else-if="beat === 2">
        <div class="reticle"><b>∞</b></div>
        <strong>轨道校准 <i>//</i> SYSTEM READ</strong>
        <small>ORBITAL SYNC · 360° TELEMETRY</small>
      </template>
      <template v-else>
        <span>WELCOME TO</span>
        <strong class="plate">RHINE OS</strong>
        <div class="wordmark">AD ASTRA</div>
        <small>LONE TRAIL <i>//</i> 孤星</small>
      </template>
    </div>
    <footer>
      <span>[ 0{{ beat }} / 03 ] {{ labels[beat - 1] }}</span>
      <strong>{{ Math.round(progress) }}%</strong>
      <div class="track" :style="{ transform: `scaleX(${progress / 100})` }"></div>
    </footer>
  </div>
</template>

<style scoped>
.astra-boot {
  --signal: var(--astra-amber, var(--tp-status-warning));
  --orbit: var(--astra-teal, var(--brand-accent));
  --rule: color-mix(in srgb, var(--heading) 13%, transparent);
  --paper: color-mix(in srgb, var(--background) 94%, var(--signal));
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: radial-gradient(circle, var(--paper), var(--background) 72%);
  color: var(--heading);
  font: 600 clamp(9px, 1.15vmin, 14px)/1.4 ui-monospace, monospace;
  letter-spacing: .12em;
}
.grid-plane, .grid-plane::before {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(var(--rule) 1px, transparent 1px), linear-gradient(90deg, var(--rule) 1px, transparent 1px);
  background-size: 8vmin 8vmin;
  background-position: center;
  opacity: .55;
}
.grid-plane::before {
  content: "";
  inset: -20% 16%;
  transform: skewX(-16deg);
  background: linear-gradient(90deg, transparent, var(--panel) 45%, transparent);
  box-shadow: -10vw 0 8vw var(--rule), 10vw 0 8vw var(--rule);
}
header, footer {
  position: absolute;
  inset-inline: 5vw;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
header { top: 6vh; }
header strong { padding: .4em .9em; border-inline-start: 2px solid var(--signal); }
footer { bottom: 5vh; padding-bottom: .7em; border-bottom: 1px solid var(--rule); }
.track {
  position: absolute;
  inset: auto 0 -1px;
  height: 2px;
  background: linear-gradient(90deg, var(--astra-accent, var(--brand-accent)), var(--signal), var(--orbit));
  transform-origin: left;
}
i { color: var(--signal); font-style: normal; }
.orbit-field, .reticle, .reticle::before, .reticle::after {
  aspect-ratio: 1;
  border: 1px solid var(--rule);
  border-radius: 50%;
}
.orbit-field { position: absolute; width: 58vmin; }
.stage {
  position: relative;
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 1.5vmin;
  font-size: clamp(10px, 1.5vmin, 18px);
  letter-spacing: .24em;
  animation: astra-arrive 150ms ease-out both;
}
.stage small { font-size: .72em; letter-spacing: .12em; color: var(--muted); }
.identity {
  position: relative;
  padding: .65em 1.4em .65em 1.8em;
  font: 700 3.5vmin/1.4 "Songti SC", SimSun, serif;
  letter-spacing: .4em;
  border-block: 1px solid var(--rule);
  background: linear-gradient(90deg, transparent, var(--paper), transparent);
}
.identity::after {
  content: "";
  position: absolute;
  inset: 0;
  border-bottom: 2px solid var(--signal);
  transform-origin: left;
  animation: astra-handshake var(--intro-enter) ease-out both;
}
.reticle { position: relative; width: 24vmin; display: grid; place-items: center; }
.reticle b { font: 400 6vmin/1 sans-serif; letter-spacing: 0; }
.reticle::before, .reticle::after {
  content: "";
  position: absolute;
  inset: 10%;
  border-style: dashed;
  border-color: var(--muted);
  animation: astra-orbit 7s linear infinite;
}
.reticle::after {
  inset: -1px;
  border: 3px solid transparent;
  border-inline-color: var(--orbit) var(--signal);
  animation: astra-orbit 2.8s linear infinite reverse;
}
.plate { padding: .5em 2.5em; font-size: 1.45em; background: var(--heading); color: var(--background); border-radius: .25em; }
.wordmark { font: 500 4.3vmin/1.1 system-ui, sans-serif; letter-spacing: .18em; }
@keyframes astra-arrive { from { opacity: 0; transform: translateY(4px); } }
@keyframes astra-handshake { from { transform: scaleX(0); } }
@keyframes astra-orbit { to { transform: rotate(360deg); } }
</style>
