<template>
  <section class="settings-panel about-panel">
    <div class="about-identity-card">
      <div class="about-identity-head">
        <span class="about-brand-mark">TP</span>
        <div class="about-identity-copy">
          <div class="about-title-row">
            <h2>tab-project</h2>
            <span class="about-version-pill">v{{ appVersion }}</span>
          </div>
          <p>{{ t('settings.about.tagline') }}</p>
        </div>
      </div>
      <div class="about-badges">
        <span class="about-badge"><AppIcon name="shield-check" :size="13" /> 本地优先存储</span>
        <span class="about-badge"><AppIcon name="sparkles" :size="13" /> 零第三方遥测</span>
      </div>
    </div>

    <div class="about-links-list">
      <a class="about-link-card" href="legal.html?doc=licenses" target="_blank" rel="noopener">
        <span class="about-link-icon"><AppIcon name="file-text" :size="16" /></span>
        <span class="about-link-copy">
          <strong>{{ t('settings.about.licenses') }}</strong>
          <small>{{ t('settings.about.licensesDesc') }}</small>
        </span>
        <span class="about-link-arrow" aria-hidden="true"><AppIcon name="external-link" :size="14" /></span>
      </a>
      <a class="about-link-card" href="legal.html?doc=services" target="_blank" rel="noopener">
        <span class="about-link-icon"><AppIcon name="link" :size="16" /></span>
        <span class="about-link-copy">
          <strong>{{ t('settings.about.services') }}</strong>
          <small>{{ t('settings.about.servicesDesc') }}</small>
        </span>
        <span class="about-link-arrow" aria-hidden="true"><AppIcon name="external-link" :size="14" /></span>
      </a>
      <a class="about-link-card" href="legal.html?doc=privacy" target="_blank" rel="noopener">
        <span class="about-link-icon"><AppIcon name="shield-check" :size="16" /></span>
        <span class="about-link-copy">
          <strong>{{ t('settings.about.privacy') }}</strong>
          <small>{{ t('settings.about.privacyDesc') }}</small>
        </span>
        <span class="about-link-arrow" aria-hidden="true"><AppIcon name="external-link" :size="14" /></span>
      </a>
    </div>
  </section>
</template>

<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { t } from "../i18n";

declare const chrome: any;

const appVersion = typeof chrome !== "undefined" && chrome?.runtime?.getManifest?.()?.version
  ? chrome.runtime.getManifest().version
  : "1.0.33";
</script>
