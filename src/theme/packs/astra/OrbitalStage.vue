<template>
  <div class="orbital-stage" aria-hidden="true">
    <div class="os-starfield"></div>
    <div class="os-horizon"></div>
    <div class="orbital-compass"><svg width="100%" height="100%" viewBox="0 0 420 420" fill="none" aria-hidden="true"><g><circle cx="210" cy="210" r="192" stroke="currentColor" stroke-width="0.9" stroke-dasharray="3 9"/><circle cx="210" cy="210" r="158" stroke="currentColor" stroke-width="0.8" stroke-dasharray="32 14 8 14"/><path d="M210 10V24M210 396V410M10 210H24M396 210H410" stroke="currentColor" stroke-width="1.1"/></g><g><circle cx="210" cy="210" r="118" stroke="currentColor" stroke-width="0.9" stroke-dasharray="18 10"/><path d="M98 210 L114 206 L114 214 Z" fill="var(--astra-amber, #e59a38)" fill-opacity="0.72"/><circle cx="328" cy="210" r="3.6" fill="var(--astra-amber, #e59a38)" fill-opacity="0.78"/></g></svg></div>
    <div class="orbital-ripples"><svg width="100%" height="100%" viewBox="0 0 640 640" fill="none" aria-hidden="true"><g><circle cx="320" cy="320" r="290" stroke="currentColor" stroke-width="1" stroke-dasharray="6 10"/><circle cx="320" cy="320" r="245" stroke="currentColor" stroke-width="0.9"/><circle cx="320" cy="320" r="200" stroke="currentColor" stroke-width="0.8" stroke-dasharray="3 7"/><line x1="320" y1="16" x2="320" y2="624" stroke="currentColor" stroke-width="0.7" stroke-dasharray="4 10"/><line x1="16" y1="320" x2="624" y2="320" stroke="currentColor" stroke-width="0.7" stroke-dasharray="4 10"/><path d="M320 22V38M320 602V618M22 320H38M602 320H618" stroke="currentColor" stroke-width="1.1"/><path d="M115 115L125 125M515 515L525 525M525 115L515 125M125 515L115 525" stroke="currentColor" stroke-width="0.9"/><text x="326" y="42" fill="currentColor" fill-opacity="0.65" font-family="monospace" font-size="8" letter-spacing="1.2">000°N</text><text x="580" y="314" fill="currentColor" fill-opacity="0.65" font-family="monospace" font-size="8" letter-spacing="1.2">090°E</text><text x="326" y="608" fill="currentColor" fill-opacity="0.65" font-family="monospace" font-size="8" letter-spacing="1.2">180°S</text><text x="42" y="314" fill="currentColor" fill-opacity="0.65" font-family="monospace" font-size="8" letter-spacing="1.2">270°W</text></g><g><ellipse cx="320" cy="320" rx="268" ry="122" transform="rotate(-26 320 320)" stroke="currentColor" stroke-width="1.2" stroke-dasharray="10 6"/><ellipse cx="320" cy="320" rx="196" ry="84" transform="rotate(24 320 320)" stroke="currentColor" stroke-width="1"/><circle cx="508" cy="238" r="5" fill="currentColor"/><circle cx="152" cy="402" r="3.6" fill="var(--astra-teal, #74b8ae)"/><circle cx="152" cy="402" r="8" stroke="var(--astra-teal, #74b8ae)" stroke-opacity="0.48" stroke-width="0.9"/></g></svg></div>
    <i class="orbital-horizon"></i>
    <i class="orbital-station"></i>
    <i class="relay-satellite"></i>
    <i class="vernier-scale"></i>
    <i class="corner-registration"></i>
    <div class="os-limb">
      <span class="os-moon"></span>
      <span class="os-orbit"></span>
    </div>
    <div class="os-topbar">
      <span class="os-badge">OP. LONE TRAIL // RL-OS 3.6</span>
      <span class="os-link"><em class="os-dot"></em><span class="os-dome-name"></span> // LINK NOMINAL</span>
      <span class="os-coords">31°14'N · 121°28'E · ALT 35,786 KM</span>
      <span class="os-quad"></span>
      <span class="os-phase-code"></span>
      <span class="os-mem">MEM 64K // BUS SYNC</span>
    </div>
    <div class="os-margin-left"><span>SEC-01</span><span>ARC-09</span></div>
    <div class="os-margin-right"><span>TRM-04</span><span>ORB-12</span></div>
    <div class="os-corner-stamp"></div>
  </div>
</template>
