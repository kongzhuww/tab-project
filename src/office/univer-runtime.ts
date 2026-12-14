// One asynchronous boundary for the spreadsheet engine. Keep this entry free
// of UI shell dependencies so previews and empty libraries never parse Univer.
export { createUniver, LocaleType, mergeLocales, CommandType, LifecycleStages } from '@univerjs/presets';
export { UniverSheetsCorePreset } from '@univerjs/preset-sheets-core';
export { default as ZhCN } from '@univerjs/preset-sheets-core/locales/zh-CN';
