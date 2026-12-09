<template>
  <PaginationBar v-bind="props" @page="$emit('page', $event)" />
</template>

<script setup lang="ts">
import PaginationBar from "../sdk/ui/PaginationBar.vue";

const props = defineProps<{
  currentPage: number;
  totalPages: number;
  loading?: boolean;
  hasNext?: boolean | null;
  showJumper?: boolean;
  maxJumpPage?: number;
  jumperPrefix?: string;
  jumperSuffix?: string;
  jumperAriaLabel?: string;
  summaryText?: string;
}>();

defineEmits<{ page: [target: number] }>();
</script>
