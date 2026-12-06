<script setup lang="ts">
import BiliMiniPlayer from "./BiliMiniPlayer.vue";
import { biliMiniPlayerSessions } from "./mini-player-store";
</script>

<template>
  <BiliMiniPlayer
    v-for="session in biliMiniPlayerSessions"
    :key="session.id"
    :session="session"
  />
</template>
