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
      <a v-if="isPortable" class="about-link-card" href="portable-update.html" target="_blank" rel="noopener">
        <span class="about-link-icon"><AppIcon name="download" :size="16" /></span>
        <span class="about-link-copy">
          <strong>检查更新</strong>
          <small>ZIP 版 · 查看新版本、下载或使用本机助手升级</small>
        </span>
        <span class="about-link-arrow" aria-hidden="true"><AppIcon name="external-link" :size="14" /></span>
      </a>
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

const runtime = typeof chrome !== "undefined" ? chrome.runtime : undefined;
const manifest = runtime?.getManifest?.();
const appVersion = manifest?.version_name || manifest?.version || "—";
const isPortable = Boolean(manifest?.key && runtime?.id === "koeabjdaahcacpidhgpbdhbbkkbhahcl");
</script>

<style scoped>
.about-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.about-identity-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  padding: 18px 20px;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, #38bdf8 26%, var(--border));
  background: linear-gradient(135deg, color-mix(in srgb, #38bdf8 8%, var(--surface)), color-mix(in srgb, #34d399 4%, var(--panel)));
}

.about-identity-head {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.about-brand-mark {
  display: grid;
  width: 44px;
  height: 44px;
  flex: none;
  place-items: center;
  border-radius: 12px;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: linear-gradient(145deg, rgba(56, 189, 248, 0.22), rgba(52, 211, 153, 0.12));
  color: var(--brand-accent);
  font-size: 16px;
  font-weight: 850;
}

.about-identity-copy {
  min-width: 0;
}

.about-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.about-title-row h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 750;
  color: var(--heading);
}

.about-version-pill {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.28);
  color: var(--brand-accent);
  font-family: ui-monospace, SFMono-Regular, monospace;
}

.about-identity-copy p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--muted);
}

.about-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.about-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 80%, transparent);
  color: var(--text);
  font-size: 11px;
  font-weight: 600;
}

.about-links-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.about-link-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 16px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--heading);
  text-decoration: none;
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.about-link-card:hover {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--brand-accent) 45%, var(--border));
  background: var(--surface-hover);
}

.about-link-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--brand-accent);
}

.about-link-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.about-link-copy strong {
  font-size: 13px;
  font-weight: 650;
  color: var(--heading);
}

.about-link-copy small {
  font-size: 11.5px;
  color: var(--muted);
}

.about-link-arrow {
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  transition: transform 0.15s ease, color 0.15s ease;
}

.about-link-card:hover .about-link-arrow {
  color: var(--brand-accent);
  transform: translate(1px, -1px);
}
</style>
