<script setup lang="ts">
import DockModuleHost from "./DockModuleHost.vue";
import AppPromptModal from "../core/AppPromptModal.vue";
import FloatingImageViewer from "../viewers/FloatingImageViewer.vue";
import FloatingDocumentViewer from "../viewers/FloatingDocumentViewer.vue";
import { ensureDocumentViewerBridges } from "../viewers/document-bridges";

ensureDocumentViewerBridges();
const hasExternalDocViewer = typeof document !== "undefined" && Boolean(document.getElementById("vue-aihot-viewer-root"));
</script>

<template>
  <DockModuleHost />
  <AppPromptModal />
  <FloatingImageViewer />
  <FloatingDocumentViewer v-if="!hasExternalDocViewer" />
</template>
