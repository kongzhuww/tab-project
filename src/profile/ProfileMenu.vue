<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import { profileMenuController, type ProfileAction } from "./store";
import { t } from "../i18n";

function onActionClick(action: ProfileAction) {
  profileMenuController.trigger(action);
}
</script>

<template>
  <button type="button" data-action="messages" @click.stop="onActionClick('messages')">
    <AppIcon name="bell" :size="14" />
    <span>{{ t('profile.menu.notifications') }}</span>
  </button>
  <button type="button" data-action="tabs" @click.stop="onActionClick('tabs')">
    <AppIcon name="grid" :size="14" />
    <span>{{ t('profile.menu.tabs') }}</span>
  </button>
  <button type="button" data-action="refresh" @click.stop="onActionClick('refresh')">
    <AppIcon name="refresh" :size="14" />
    <span>{{ t('profile.menu.refreshBili') }}</span>
  </button>
  <button type="button" data-action="switch" @click.stop="onActionClick('switch')">
    <AppIcon name="user-check" :size="14" />
    <span>{{ t('profile.menu.switchUser') }}</span>
  </button>
  <button type="button" data-action="web" @click.stop="onActionClick('web')">
    <AppIcon name="external-link" :size="14" />
    <span>{{ t('profile.menu.biliCenter') }}</span>
  </button>
</template>

<style scoped>
button {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
