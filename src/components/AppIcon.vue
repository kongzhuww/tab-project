<template>
  <svg
    class="lw-app-icon"
    :class="{ 'is-spin': spin }"
    :width="size"
    :height="size"
    aria-hidden="true"
  >
    <use :href="symbolHref" />
  </svg>
</template>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { ensureIconSprite, isIconName, type IconName } from "../icons";

const props = withDefaults(
  defineProps<{
    name: IconName;
    size?: number | string;
    spin?: boolean;
  }>(),
  {
    size: 16,
    spin: false,
  }
);

ensureIconSprite();
onMounted(() => ensureIconSprite());

const symbolHref = computed(() => (isIconName(props.name) ? `#lw-icon-${props.name}` : ""));
</script>

<style scoped>
.lw-app-icon {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
.lw-app-icon.is-spin {
  animation: lw-icon-spin 1s linear infinite;
}
@keyframes lw-icon-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
