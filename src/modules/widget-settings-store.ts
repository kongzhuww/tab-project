import { ref } from "vue";

export const activeWidgetSettingsId = ref<string | null>(null);

export function openWidgetSettings(widgetId: string): void {
  activeWidgetSettingsId.value = widgetId;
}

export function closeWidgetSettings(): void {
  activeWidgetSettingsId.value = null;
}
