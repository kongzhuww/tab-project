import { SIDE_PANEL_VIEW_ORDER, type SidePanelViewTab } from './view-state';
import { getMusicSubChannel, type SidePanelMediaChannel, type SidePanelMediaSources } from './media-control';

export type ModuleEnabled = (moduleId: string) => boolean;
const MEDIA_MODULES: Record<SidePanelMediaChannel, string> = {
  netease: 'music', siren: 'siren', 'bili-radio': 'daily-bilibili', 'bili-video': 'daily-bilibili'
};
export function isSidePanelChannelEnabled(channel: SidePanelMediaChannel, enabled: ModuleEnabled): boolean {
  return enabled(MEDIA_MODULES[channel]);
}
export function availableSidePanelViews(enabled: ModuleEnabled): SidePanelViewTab[] {
  return SIDE_PANEL_VIEW_ORDER.filter(tab => {
    if (tab === 'ai') return enabled('multica');
    if (tab === 'todoist') return enabled('todoist');
    if (tab === 'music') return enabled('music') || enabled('siren') || enabled('daily-bilibili');
    return true;
  });
}
export function resolveEnabledSidePanelView(tab: SidePanelViewTab, available: readonly SidePanelViewTab[]): SidePanelViewTab {
  return available.includes(tab) ? tab : 'tabs';
}
/** Disabled sources must not reappear via an old playing snapshot or a selected-channel preference. */
export function enabledSidePanelMediaSources(sources: SidePanelMediaSources, enabled: ModuleEnabled): SidePanelMediaSources {
  const channel = getMusicSubChannel(sources.music);
  return {
    music: channel && isSidePanelChannelEnabled(channel, enabled) ? sources.music : null,
    biliRadio: enabled('daily-bilibili') ? sources.biliRadio : null,
    biliVideo: enabled('daily-bilibili') ? sources.biliVideo : null,
  };
}
