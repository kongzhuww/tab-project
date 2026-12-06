<template>
  <div class="settings-view-root" :aria-busy="settingsSaving || settingsLoading">
    <div class="settings-view-shell">
      <!-- 视窗右上角控制按钮：固定在设置窗口右上角，无论滚动到多下面始终可见 -->
      <div v-if="!isStandalonePage" class="settings-window-actions">
        <button
          id="settings-minimize"
          type="button"
          class="settings-win-btn"
          :title="t('window.minimizeKeepTabs')"
          :aria-label="t('window.minimizeKeepTabs')"
          @click.stop="handleMinimize"
        >
          <AppIcon name="minus" :size="14" />
        </button>
        <button
          id="settings-close"
          type="button"
          class="settings-win-btn close"
          :title="t('window.close')"
          :aria-label="t('window.close')"
          @click.stop="handleClose"
        >
          <AppIcon name="close" :size="14" />
        </button>
      </div>

      <!-- 侧边栏导航 -->
      <aside class="settings-view-nav">
        <div class="settings-brand" @pointerdown="onDragPointerDown">
          <span class="settings-brand-mark">TP</span>
          <div>
            <strong>tab-project</strong>
            <small>CONTROL CENTER</small>
          </div>
        </div>

        <p class="settings-nav-label">{{ t('settings.navCategory') }}</p>
        <nav class="settings-nav-links">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="nav-tab-btn"
            :class="{ active: currentTab === tab.id }"
            @click="currentTab = tab.id"
          >
            <span>{{ tab.index }}</span>
            {{ tab.name }}
          </button>
        </nav>


      </aside>

      <!-- 主设置内容区域 -->
      <main ref="settingsMain" class="settings-view-main">
        <header
          class="settings-hero"
          @pointerdown="onDragPointerDown"
          @dblclick="onHeroDblClick"
        >
          <div class="settings-hero-copy">
            <p class="settings-kicker">CONTROL CENTER / PERSONAL SETTINGS</p>
            <h1>{{ currentTabTitle }}</h1>
            <p>{{ currentTabDesc }}</p>
          </div>
        </header>

        <fieldset class="settings-fields" :disabled="!settingsReady || settingsSaving">
        <!-- 01 模块与功能 -->
        <section v-show="currentTab === 'modules'" class="settings-panel">
          <header class="panel-head">
            <span class="panel-index">01</span>
            <div>
              <h2>{{ t('settings.modules.title') }}</h2>
              <p>{{ t('settings.modules.desc') }}</p>
            </div>
          </header>

          <!-- 1. 界面布局与基础行为 -->
          <div class="settings-subgroup">
            <div class="settings-subgroup-title">
              <span>{{ t('settings.layout.title') }}</span>
              <small>LAYOUT & BEHAVIOR</small>
            </div>

            <div class="module-toggles" style="margin-bottom: 12px;">
              <label v-for="item in homeModuleOptions" :key="item.key" class="toggle-card">
                <span class="toggle-copy"><b>{{ item.label }}</b></span>
                <input v-model="form[item.key]" type="checkbox" @change="saveImmediate(item.key)" />
                <i class="switch"></i>
              </label>
              <label class="toggle-card">
                <span class="toggle-copy"><b>极速搜索显示壁纸</b><small>默认使用山景壁纸</small></span>
                <input v-model="form.showQuickSearchWallpaper" type="checkbox" @change="saveImmediate('showQuickSearchWallpaper')" />
                <i class="switch"></i>
              </label>
            </div>
            <div class="field full-width" style="margin-bottom: 12px;">
              <label>{{ t('settings.homeSkin.label') }} <em>HOME SKIN</em></label>
              <CustomSelect
                :model-value="form.homeSkin || 'glass'"
                :options="homeSkinOptions"
                size="md"
                @update:model-value="onHomeSkinSelect"
              />
              <p class="hint">{{ t('settings.homeSkin.hint') }}</p>
            </div>
            <div class="settings-subgroup-title">
              <span>主页底部布局</span>
              <small>HOME BOTTOM LAYOUT · 可拖动排序</small>
            </div>
            <div class="module-toggles" style="margin-bottom: 12px;">
              <label
                v-for="item in homeBottomModuleOptions"
                :key="item.key"
                class="toggle-card bottom-order-card"
                :class="{
                  'is-dragging': draggingBottomId === item.id,
                  'is-drag-over': dragOverBottomId === item.id && draggingBottomId !== item.id,
                }"
                draggable="true"
                @dragstart="onBottomDragStart(item.id, $event)"
                @dragover="onBottomDragOver(item.id, $event)"
                @drop="onBottomDrop(item.id, $event)"
                @dragend="onBottomDragEnd"
              >
                <span class="bottom-drag-handle" aria-hidden="true">
                  <AppIcon name="grip" :size="14" />
                </span>
                <span class="toggle-copy"><b>{{ item.label }}</b></span>
                <input v-model="form[item.key]" type="checkbox" @change="saveImmediate(item.key)" />
                <i class="switch"></i>
              </label>
            </div>
            <div class="settings-subgroup-title">
              <span>背景透明度</span>
              <div class="transparency-actions">
                <button type="button" class="btn-secondary" :disabled="!settingsReady || settingsSaving" @click="openTransparencyBatch">批量设置</button>
                <button type="button" class="btn-secondary" :disabled="!settingsReady || settingsSaving" @click="resetHomeTransparency">恢复默认</button>
              </div>
            </div>
            <div v-if="transparencyBatchOpen" class="transparency-batch">
              <div class="transparency-batch-options">
                <label v-for="item in homeCardTransparencyOptions" :key="item.key"><input v-model="transparencyBatchSelected" type="checkbox" :value="item.key" /> {{ item.label }}</label>
              </div>
              <div class="transparency-batch-controls">
                <input v-model.number="transparencyBatchValue" type="range" min="0" max="80" step="1" aria-label="批量背景透明度" />
                <input v-model.number="transparencyBatchValue" type="number" min="0" max="80" step="1" aria-label="批量背景透明度数值" /><span>%</span>
                <button type="button" class="btn-secondary" @click="transparencyBatchOpen = false">取消</button>
                <button type="button" class="btn-secondary" :disabled="!transparencyBatchSelected.length || settingsSaving" @click="applyTransparencyBatch">应用</button>
              </div>
            </div>
            <div class="field full-width" v-for="item in homeCardTransparencyOptions" :key="item.key">
              <label :for="item.key">{{ item.label }}背景透明度 <span class="transparency-value"><input type="number" min="0" max="80" step="1" :value="form[item.key]" :aria-label="`${item.label}背景透明度百分比`" @change="setTransparency(item.key, $event)" />%</span></label>
              <input :id="item.key" v-model.number="form[item.key]" type="range" min="0" max="80" step="1" @change="saveImmediate(item.key)" />
            </div>
            <div class="field full-width">
              <label>{{ t('settings.dockPos.label') }} <em>DOCK POSITION</em></label>
              <CustomSelect
                :model-value="form.dockPosition || 'bottom'"
                :options="dockPositionOptions"
                size="md"
                @update:model-value="form.dockPosition = $event as any"
                @change="onDockPositionChange"
              />
              <p class="hint">{{ t('settings.dockPos.hint') }}</p>
            </div>

            <div class="field full-width" style="margin-top: 8px;">
              <label>{{ t('settings.startupStyle.label') }} <em>STARTUP STYLE</em></label>
              <div style="display:flex;gap:10px;align-items:center;">
                <CustomSelect
                  :model-value="form.startupAnimationStyle || 'endfield'"
                  :options="startupStyleOptions"
                  size="md"
                  style="flex:1;"
                  @update:model-value="form.startupAnimationStyle = $event as any"
                  @change="handleStartupStyleChange"
                />
                <button type="button" class="btn-secondary" style="min-width:110px;" @click="previewStartup">{{ t('settings.startupStyle.preview') }}</button>
              </div>
              <p class="hint">{{ t('settings.startupStyle.hint') }}</p>
            </div>

            <div class="module-toggles" style="margin-top: 10px;">
              <label class="toggle-card">
                <span class="toggle-copy">
                  <b>{{ t('settings.toggle.startupAnim') }}</b>
                  <small>{{ t('settings.toggle.startupAnimSub') }}</small>
                </span>
                <input v-model="form.showStartupAnimation" type="checkbox" @change="handleToggleStartupAnimation" />
                <i class="switch"></i>
              </label>
              <label class="toggle-card">
                <span class="toggle-copy"><b>{{ t('settings.toggle.singleTab') }} <span class="settings-quick-help" tabindex="0" :title="t('settings.toggle.quickSearchHelp')" :aria-label="t('settings.toggle.quickSearchHelp')" @click.prevent.stop @keydown.space.prevent>?</span></b><small>{{ t('settings.toggle.singleTabSub') }}</small></span>
                <input v-model="form.enableQuickSearch" type="checkbox" @change="saveImmediate('enableQuickSearch')" />
                <i class="switch"></i>
              </label>
              <label class="toggle-card">
                <span class="toggle-copy">
                  <b>AI 跳转网页时自动打开侧边栏</b>
                  <small>开启后，仅由 AI 点击打开的新页面会自动展开侧边栏继续对话</small>
                </span>
                <input v-model="form.autoOpenSideDrawerOnAiNav" type="checkbox" @change="onAutoOpenSideDrawerChange" />
                <i class="switch"></i>
              </label>
            </div>
          </div>

          <!-- 3. 搜索栏位与引擎管理 -->
          <div class="settings-subgroup">
            <div class="settings-subgroup-title">
              <span>🔍 搜索栏位与引擎管理</span>
              <small>SEARCH MODES & ENGINES</small>
            </div>
            <p class="hint" style="margin: 0 0 10px;">
              管理主搜索框可切换的搜索栏位。点击搜索框左侧图标可循环切换，支持自定义添加任意网站搜索直达（低代码免开发）。
            </p>

            <!-- 搜索栏位列表 -->
            <div class="search-slots-list">
              <div
                v-for="(slot, idx) in searchSlots"
                :key="slot.id"
                class="search-slot-row"
                :class="{ disabled: !slot.enabled }"
              >
                <!-- 排序与移动 -->
                <div class="search-slot-order">
                  <button
                    type="button"
                    class="btn-slot-move"
                    :disabled="idx === 0"
                    title="上移"
                    @click="moveSearchSlot(slot.id, 'up')"
                  >▲</button>
                  <button
                    type="button"
                    class="btn-slot-move"
                    :disabled="idx === searchSlots.length - 1"
                    title="下移"
                    @click="moveSearchSlot(slot.id, 'down')"
                  >▼</button>
                </div>

                <!-- 图标徽章预览 -->
                <div
                  class="search-slot-badge-preview"
                  :style="{ borderColor: slot.themeColor, color: slot.themeColor, backgroundColor: `color-mix(in srgb, ${slot.themeColor} 12%, transparent)` }"
                >
                  <img v-if="slot.iconType === 'svg'" :src="slot.iconValue" alt="" style="width:16px;height:16px;" />
                  <span v-else>{{ slot.iconValue || '⌕' }}</span>
                </div>

                <!-- 名称与 URL 提示 -->
                <div class="search-slot-info">
                  <div class="search-slot-title-row">
                    <strong class="search-slot-name">{{ slot.name }}</strong>
                    <span v-if="slot.isBuiltin" class="search-slot-tag builtin">默认内置</span>
                    <span v-else class="search-slot-tag custom">自定义</span>
                  </div>
                  <small class="search-slot-url" :title="slot.searchUrl">{{ slot.placeholder || slot.searchUrl }}</small>
                </div>

                <!-- 动作操作区 -->
                <div class="search-slot-actions">
                  <button
                    v-if="!slot.isBuiltin"
                    type="button"
                    class="btn-slot-del"
                    title="删除此自定义栏位"
                    @click="deleteSearchSlot(slot.id)"
                  >✕</button>

                  <!-- 启用开关 -->
                  <label class="slot-switch-label" :title="slot.enabled ? '已启用，点击禁用' : '已禁用，点击启用'">
                    <input
                      type="checkbox"
                      v-model="slot.enabled"
                      @change="handleToggleSlot(slot.id)"
                    />
                    <i class="switch"></i>
                  </label>
                </div>
              </div>
            </div>

            <!-- 底部添加按钮与重置 -->
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 10px; gap: 8px;">
              <button
                type="button"
                class="btn-secondary"
                style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 12px;"
                @click="showAddSlotForm = !showAddSlotForm"
              >
                <span>{{ showAddSlotForm ? "▲ 收起面板" : "+ 添加自定义搜索栏位" }}</span>
              </button>
              <button
                type="button"
                class="btn-ghost-small"
                style="font-size: 11px; opacity: 0.75;"
                title="重置所有搜索栏位为初始状态"
                @click="handleResetSlots"
              >
                恢复默认栏位
              </button>
            </div>

            <!-- 低代码添加自定义栏位抽屉 -->
            <div v-if="showAddSlotForm" class="search-slot-add-drawer">
              <div class="drawer-header">
                <strong>✨ 快速添加自定义搜索栏位</strong>
                <small>支持一键套用常用平台，或填入包含 {query} 的搜索网址</small>
              </div>

              <!-- 快捷预设芯片 -->
              <div class="template-chips-section">
                <span class="chips-label">一键套用预设：</span>
                <div class="template-chips">
                  <button
                    v-for="tmpl in SEARCH_SLOT_TEMPLATES"
                    :key="tmpl.name"
                    type="button"
                    class="template-chip-btn"
                    @click="applySlotTemplate(tmpl)"
                  >
                    <span>{{ tmpl.iconValue }}</span>
                    <span>{{ tmpl.name }}</span>
                  </button>
                </div>
              </div>

              <!-- 输入表单 -->
              <div class="slot-form-grid">
                <div class="slot-form-field">
                  <label>栏位名称 <em>NAME</em></label>
                  <input
                    v-model="newSlotForm.name"
                    type="text"
                    placeholder="如：YouTube、小红书"
                  />
                </div>

                <div class="slot-form-field">
                  <label>图标 (Emoji) <em>ICON</em></label>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input
                      v-model="newSlotForm.iconValue"
                      type="text"
                      placeholder="🎬"
                      style="width: 50px; text-align: center; font-size: 15px;"
                    />
                    <div class="quick-emojis">
                      <span
                        v-for="emo in ['🎬', '📕', '💡', '🤖', '🔍', '🎓', '🛍️', '🎧', '💻', '📰']"
                        :key="emo"
                        class="quick-emo-item"
                        @click="newSlotForm.iconValue = emo"
                      >{{ emo }}</span>
                    </div>
                  </div>
                </div>

                <div class="slot-form-field full-width">
                  <label>主题颜色 <em>THEME COLOR</em></label>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <input
                      v-model="newSlotForm.themeColor"
                      type="color"
                      style="width: 32px; height: 28px; padding: 0; border: 1px solid var(--border); border-radius: 6px; cursor: pointer; background: transparent;"
                    />
                    <div class="quick-color-palette">
                      <span
                        v-for="color in ['#38bdf8', '#f43f5e', '#ff2442', '#10b981', '#0084ff', '#8b5cf6', '#f59e0b', '#06b6d4']"
                        :key="color"
                        class="palette-dot"
                        :style="{ backgroundColor: color }"
                        :class="{ active: newSlotForm.themeColor === color }"
                        @click="newSlotForm.themeColor = color"
                      ></span>
                    </div>
                  </div>
                </div>

                <div class="slot-form-field full-width">
                  <label>搜索直达 URL 模板 <em>SEARCH URL ({query})</em></label>
                  <input
                    v-model="newSlotForm.searchUrl"
                    type="text"
                    placeholder="如：https://www.youtube.com/results?search_query={query}"
                  />
                  <p class="field-hint">请使用 <code>{query}</code> 作为你的搜索词占位符，回车将自动拼接并打开。</p>
                </div>

                <div class="slot-form-field full-width">
                  <label>占位提示文字 (选填) <em>PLACEHOLDER</em></label>
                  <input
                    v-model="newSlotForm.placeholder"
                    type="text"
                    placeholder="如：搜索 YouTube 精彩视频与博主…"
                  />
                </div>
              </div>

              <div class="slot-form-actions">
                <button type="button" class="btn-secondary" @click="showAddSlotForm = false">取消</button>
                <button type="button" class="btn-save-green" @click="handleAddSlotSubmit">确认添加</button>
              </div>
            </div>
          </div>
        </section>

        <!-- 02 插件商店 -->
        <section v-show="currentTab === 'market'" class="settings-panel settings-market-panel">
          <PluginMarketPanel v-if="currentTab === 'market' || marketTabVisited" embedded />
        </section>

        <!-- 03 快捷键配置 -->
        <section v-show="currentTab === 'shortcuts'" class="settings-panel">
          <header class="panel-head">
            <span class="panel-index">03</span>
            <div>
              <h2>{{ t('settings.shortcuts.title') }}</h2>
              <p>{{ t('settings.shortcuts.desc') }}</p>
            </div>
          </header>

          <div v-for="group in shortcutGroups" :key="group.id" class="shortcut-group">
            <h3 class="shortcut-group-title">{{ group.title }}</h3>
            <div class="shortcuts-grid">
              <div v-for="tool in group.tools" :key="tool.id" class="shortcut-row">
                <span class="shortcut-label">{{ tool.label }}</span>
                <div class="shortcut-actions">
                  <button type="button" class="shortcut-key-btn" :class="{ recording: recordingToolId === tool.id }" @click="startRecordShortcut(tool.id)">
                    {{ recordingToolId === tool.id ? t('settings.shortcuts.recording') : (effectiveShortcut(customShortcuts, tool) || t('settings.shortcuts.unassigned')) }}
                  </button>
                  <button v-if="effectiveShortcut(customShortcuts, tool)" type="button" class="shortcut-clear-btn" :title="t('settings.shortcuts.clearTitle', { label: tool.label })" :aria-label="t('settings.shortcuts.clearTitle', { label: tool.label })" @click="clearShortcut(tool.id)">×</button>
                  <button v-if="Object.prototype.hasOwnProperty.call(customShortcuts, tool.id)" type="button" class="shortcut-clear-btn" :title="t('settings.shortcuts.resetTitle', { label: tool.label })" :aria-label="t('settings.shortcuts.resetTitle', { label: tool.label })" @click="resetShortcut(tool.id)">↺</button>
                </div>
              </div>
            </div>
          </div>

          <div class="fixed-shortcuts-card" style="margin-top: 18px;">
            <div class="fixed-shortcuts-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span>{{ t('settings.shortcuts.browserHead') }}</span>
              <button type="button" class="shortcut-clear-btn" style="width:auto;padding:0 8px;font-size:11px;" @click="() => refreshBrowserShortcuts(true)">↻ {{ t('settings.shortcuts.refreshBrowser') }}</button>
            </div>
            <div class="fixed-shortcuts-grid">
              <div class="fixed-row"><span class="fs-desc">{{ t('settings.shortcuts.sidebarDesc') }}</span><button type="button" class="shortcut-key-btn" title="点击跳转到浏览器扩展快捷键设置" @click="openBrowserShortcutSettings">{{ browserShortcutLabel('open-side-panel') }}</button></div>
              <div class="fixed-row"><span class="fs-desc">{{ t('settings.shortcuts.focusNewTab') }}</span><button type="button" class="shortcut-key-btn" title="点击跳转到浏览器扩展快捷键设置" @click="openBrowserShortcutSettings">{{ browserShortcutLabel('focus-newtab') }}</button></div>
            </div>
          </div>
        </section>

        <!-- 04 搜索与书签过滤 -->
        <section v-show="currentTab === 'privacy'" class="settings-panel">
          <header class="panel-head">
            <span class="panel-index">04</span>
            <div>
              <h2>{{ t('settings.privacy.title') }}</h2>
              <p>{{ t('settings.privacy.desc') }}</p>
            </div>
          </header>

          <div class="fields-grid">
            <div class="field full-width">
              <label>{{ t('settings.privacy.filterLabel') }} <em>SEARCH FILTER</em></label>
              <div style="display:flex;gap:10px;align-items:center;">
                <CustomSelect
                  v-model="selectedFolderToAdd"
                  :options="availableFolderOptions"
                  :placeholder="availableFolders.length ? t('settings.privacy.selectPlaceholder') : t('settings.privacy.reading')"
                  size="md"
                  style="flex:1;"
                />
                <button type="button" class="btn-secondary" :disabled="!selectedFolderToAdd" @click="addIgnoredFolder">{{ t('settings.privacy.addFolder') }}</button>
              </div>

              <div class="ignored-folders-list" style="margin-top: 14px;">
                <div v-for="folder in visibleIgnoredFolders" :key="folder.rowKey" class="ignored-folder-row">
                  <span class="folder-path">{{ folder.path }}</span>
                  <button type="button" class="icon-btn-danger" @click="removeIgnoredFolder(folder.id)">✕</button>
                </div>
                <p v-if="legacyIgnoredCount" class="hint">{{ t('settings.privacy.legacyCount', { count: legacyIgnoredCount }) }}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- 05 主题与外观定制 -->
        <section v-show="currentTab === 'wallpaper'" class="settings-panel">
          <header class="panel-head">
            <span class="panel-index">05</span>
            <div>
              <h2>{{ t("theme.sectionTitle") }}</h2>
              <p>{{ t("theme.sectionDesc") }}</p>
            </div>
          </header>

          <div class="fields-grid">
            <!-- 界面语言选择 (INTERFACE LANGUAGE) -->
            <div class="field full-width">
              <label>{{ t("language.title") }} <em>INTERFACE LANGUAGE</em></label>
              <div class="lang-selector-row">
                <button
                  v-for="opt in SUPPORTED_LANGUAGES"
                  :key="opt.code"
                  type="button"
                  class="lang-pill-btn"
                  :class="{ 'is-active': currentLanguage === opt.code }"
                  @click="setLanguage(opt.code)"
                >
                  <span class="lang-pill-flag">{{ opt.code === 'zh' ? '🇨🇳' : '🇺🇸' }}</span>
                  <span class="lang-pill-name">{{ opt.label }}</span>
                  <span v-if="currentLanguage === opt.code" class="lang-pill-badge">✓ {{ t("common.inUse") }}</span>
                </button>
              </div>
              <p class="field-hint" style="margin-top: 6px; font-size: 11px; color: var(--muted);">
                {{ t("language.hint") }}
              </p>
            </div>

            <!-- 系统主题风格 (SYSTEM THEMES) -->
            <div class="field full-width">
              <label>{{ t("theme.systemThemes") }} <em>SYSTEM THEMES</em></label>
              <div class="theme-presets-grid">
                <div
                  v-for="item in SYSTEM_THEMES"
                  :key="item.id"
                  class="theme-preset-card"
                  :class="{ 'is-active': activeThemeId === item.id }"
                  @click="handleSelectTheme(item.id)"
                >
                  <div class="theme-preset-header">
                    <span class="theme-preset-icon">{{ item.icon }}</span>
                    <span class="theme-preset-title">{{ item.name }}</span>
                    <span v-if="activeThemeId === item.id" class="theme-preset-active-pill">✓ {{ t("common.inUse") }}</span>
                  </div>
                  <div class="theme-preset-preview" :class="`preview-${item.id}`">
                    <div class="preview-mini-topbar"></div>
                    <div class="preview-mini-body">
                      <div class="preview-mini-card"></div>
                      <div class="preview-mini-card"></div>
                    </div>
                  </div>
                  <p class="theme-preset-desc">{{ item.desc }}</p>
                </div>
              </div>
              <div class="theme-preset-hint">
                {{ t("theme.hint") }}
              </div>
            </div>

            <!-- 窗口与插件聚焦颜色 (FOCUS ACCENT COLOR) -->
            <div class="field full-width">
              <label>{{ t("theme.focusColor.title") }} <em>FOCUS ACCENT COLOR</em></label>
              <div class="focus-color-panel">
                <div class="focus-color-top">
                  <div class="focus-color-presets" role="radiogroup" :aria-label="t('theme.focusColor.title')">
                    <button
                      v-for="preset in WINDOW_FOCUS_PRESETS"
                      :key="preset.hex"
                      type="button"
                      class="focus-color-swatch"
                      :class="{ 'is-active': activeFocusColor === preset.hex }"
                      :style="{ '--swatch-color': preset.hex }"
                      :title="t(preset.labelKey)"
                      :aria-label="t(preset.labelKey)"
                      :aria-checked="activeFocusColor === preset.hex"
                      role="radio"
                      @click="onSelectFocusColor(preset.hex)"
                    >
                      <span v-if="activeFocusColor === preset.hex" class="focus-swatch-check">✓</span>
                    </button>
                  </div>

                  <div class="focus-color-custom">
                    <label class="focus-color-picker-btn" :title="t('theme.focusColor.custom')">
                      <input
                        type="color"
                        :value="activeFocusColor"
                        :aria-label="t('theme.focusColor.custom')"
                        @input="onFocusColorInput"
                        @change="onFocusColorChange"
                      />
                      <span>🎨 {{ t("theme.focusColor.custom") }}</span>
                      <code>{{ activeFocusColor.toUpperCase() }}</code>
                    </label>
                    <button
                      v-if="activeFocusColor !== DEFAULT_WINDOW_FOCUS_COLOR"
                      type="button"
                      class="btn-secondary focus-color-reset-btn"
                      @click="resetFocusColor"
                    >
                      {{ t("theme.focusColor.reset") }}
                    </button>
                  </div>
                </div>

                <div class="focus-color-footer">
                  <span class="focus-color-preview-pill">{{ t("theme.focusColor.preview") }}</span>
                  <p class="field-hint focus-color-desc">{{ t("theme.focusColor.desc") }}</p>
                </div>
              </div>
            </div>

            <div class="field full-width"><WorkspaceWallpaperSettings /></div>

            <!-- 快捷导入与工具栏 -->
            <div class="field full-width">
              <label>{{ t('settings.wallpaper.actions') }} <em>IMPORT & ACTIONS</em></label>
              <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                <button
                  type="button"
                  class="btn-primary"
                  style="background: linear-gradient(135deg, #0284c7, #38bdf8); border: none; font-weight: 600;"
                  @click="handleConnectSteamWorkshop"
                >
                  ⚡ 关联 wallpaper 文件夹
                </button>
                <button type="button" class="btn-primary" @click="handleImportWallpaperImage">
                  {{ t('settings.wallpaper.importImage') }}
                </button>
                <button type="button" class="btn-primary" @click="handleImportWallpaperVideo">
                  {{ t('settings.wallpaper.importVideo') }}
                </button>
              </div>
              <div v-if="wallpaperStatusMsg" style="margin-top: 8px; font-size: 11px; padding: 6px 10px; border-radius: 6px; background: var(--panel); border: 1px solid var(--border); color: var(--text);">
                {{ wallpaperStatusMsg }}
              </div>
            </div>

            <!-- 1. 精选风格与内置预设 -->
            <div class="field full-width">
              <label>{{ t('settings.wallpaper.builtinTitle') }} <em>BUILTIN PRESETS</em></label>
              <div class="wallpaper-presets-grid">
                <div
                  v-for="item in BUILTIN_WALLPAPERS"
                  :key="item.id"
                  class="wallpaper-item-card"
                  :class="{ 'is-active': isWallpaperActive(item) }"
                  @click="handleSelectWallpaper(item)"
                >
                  <div
                    class="wallpaper-card-preview"
                    :style="item.style ? item.style : (item.thumb ? { backgroundImage: `url(${item.thumb})` } : {})"
                  >
                    <span class="wallpaper-card-badge">{{ item.kind }}</span>
                    <span v-if="isWallpaperActive(item)" class="wallpaper-card-active-pill">✓ {{ t('common.inUse') }}</span>
                  </div>
                  <div class="wallpaper-card-meta">
                    <span class="wallpaper-card-title">{{ item.title }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. Steam 创意工坊本地壁纸库 -->
            <div class="field full-width">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <label style="margin-bottom: 0;">⚡ Steam 创意工坊壁纸 <em>STEAM WORKSHOP ({{ settingsWorkshopItems.length }})</em></label>
                <div v-if="settingsWorkshopItems.length" style="display: flex; gap: 8px; align-items: center;">
                  <input
                    v-model="settingsWorkshopSearchQuery"
                    type="text"
                    placeholder="搜索工坊壁纸..."
                    style="font-size: 11px; padding: 3px 8px; border-radius: 4px; background: var(--panel); border: 1px solid var(--border); color: var(--text);"
                  />
                  <button
                    type="button"
                    class="btn-secondary"
                    style="padding: 2px 8px; font-size: 11px;"
                    :disabled="isScanningWorkshopSettings"
                    @click="handleRescanSteamWorkshop"
                  >
                    {{ isScanningWorkshopSettings ? '扫描中...' : '↻ 重新扫描' }}
                  </button>
                </div>
              </div>

              <div
                v-if="!settingsWorkshopItems.length"
                style="padding: 24px; text-align: center; border: 1px dashed var(--border); border-radius: 10px; margin-top: 6px; color: var(--muted); font-size: 12px; background: rgba(56, 189, 248, 0.03);"
              >
                <div style="font-size: 24px; margin-bottom: 6px;">🎮</div>
                <div style="color: var(--text); font-weight: 600; margin-bottom: 4px;">未关联 Steam 创意工坊目录</div>
                <div style="line-height: 1.6; max-width: 580px; margin: 0 auto 10px;">
                  点击上方「⚡ 关联 Steam 工坊 (431960)」选择电脑中的壁纸文件夹：<br>
                  <span style="color: var(--text);">• macOS (WallpaperMachine):</span> <code>~/Library/Application Support/WallpaperMachine/Library</code>（Finder 按 <code>Cmd+Shift+G</code> 粘贴直达）<br>
                  <span style="color: var(--text);">• Windows Steam 默认:</span> <code>Steam/steamapps/workshop/content/431960</code><br>
                  <span style="color: var(--text);">• macOS Steam 默认:</span> <code>~/Library/Application Support/Steam/steamapps/workshop/content/431960</code><br>
                  <span style="color: var(--text);">• 自定义壁纸包:</span> 也可直接选择存放壁纸的任意文件夹或单个壁纸目录。
                </div>
              </div>

              <div v-else class="wallpaper-library-grid">
                <div
                  v-for="item in filteredSettingsWorkshopItems"
                  :key="item.id"
                  class="wallpaper-item-card"
                  :class="{ 'is-active': currentWallpaperValue?.workshopId === item.id }"
                  @click="handleApplyWorkshopFromSettings(item)"
                >
                  <div class="wallpaper-card-preview">
                    <img
                      v-if="item.previewUrl"
                      :src="item.previewUrl"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      style="width: 100%; height: 100%; object-fit: cover;"
                    />
                    <div v-else class="wallpaper-card-fallback" style="display: grid; place-items: center; width: 100%; height: 100%; font-size: 22px;">
                      <span>{{ item.type === 'video' ? '▶' : (item.type === 'web' ? '🌐' : '🎨') }}</span>
                    </div>

                    <span class="wallpaper-card-badge" :style="{ background: item.type === 'video' ? '#8b5cf6' : '#0284c7' }">
                      {{ item.type === 'video' ? '4K 视频' : (item.type === 'web' ? 'Web 交互' : 'Scene 场景') }}
                    </span>
                    <span v-if="currentWallpaperValue?.workshopId === item.id" class="wallpaper-card-active-pill">
                      ✓ {{ t('common.inUse') }}
                    </span>
                    <span v-else-if="applyingWorkshopSettingsId === item.id" class="wallpaper-card-active-pill" style="background: #eab308;">
                      ⏳ 写入中...
                    </span>
                  </div>

                  <div class="wallpaper-card-meta">
                    <span class="wallpaper-card-title" :title="item.title">{{ item.title }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. 我的壁纸库 (用户自导入) -->
            <div class="field full-width">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <label style="margin-bottom: 0;">{{ t('settings.wallpaper.myWallpapers') }} <em>MY WALLPAPERS ({{ wallpaperHistory.length }})</em></label>
                <!-- 分页操作 -->
                <div v-if="totalWallpaperPages > 1" style="display: flex; gap: 6px; align-items: center; font-size: 11px;">
                  <button
                    type="button"
                    class="btn-secondary"
                    style="padding: 2px 8px; font-size: 11px;"
                    :disabled="wallpaperCurrentPage <= 1"
                    @click="wallpaperCurrentPage--"
                  >
                    ◀
                  </button>
                  <span style="color: var(--muted);">{{ wallpaperCurrentPage }} / {{ totalWallpaperPages }}</span>
                  <button
                    type="button"
                    class="btn-secondary"
                    style="padding: 2px 8px; font-size: 11px;"
                    :disabled="wallpaperCurrentPage >= totalWallpaperPages"
                    @click="wallpaperCurrentPage++"
                  >
                    ▶
                  </button>
                </div>
              </div>

              <div v-if="wallpaperHistory.length === 0" style="padding: 24px; text-align: center; border: 1px dashed var(--border); border-radius: 10px; margin-top: 10px; color: var(--muted); font-size: 12px;">
                暂无导入的自定义壁纸，点击上方「＋ 导入本地图片」或「▶ 导入动态视频」添加你喜爱的桌面壁纸！
              </div>

              <div v-else class="wallpaper-library-grid">
                <div
                  v-for="item in paginatedUserWallpapers"
                  :key="item.id"
                  class="wallpaper-item-card"
                  :class="{ 'is-active': isWallpaperActive(item) }"
                  @click="handleSelectWallpaper(item)"
                  @mouseenter="playCardVideo($event)"
                  @mouseleave="pauseCardVideo($event)"
                >
                  <div class="wallpaper-card-preview">
                    <!-- 视频缩略图预览 (仅 hover 悬停播放解码) -->
                    <video
                      v-if="item.kind === '视频' && wallpaperPreviewMap[item.id]"
                      :src="wallpaperPreviewMap[item.id]"
                      loop
                      muted
                      playsinline
                      preload="metadata"
                    />
                    <!-- 图片缩略图预览 -->
                    <img
                      v-else-if="getWallpaperHistoryPreview(item)"
                      :src="getWallpaperHistoryPreview(item)"
                      alt=""
                      loading="lazy"
                      @error="onWallpaperPreviewError(item, $event)"
                      style="width: 100%; height: 100%; object-fit: cover;"
                    />
                    <div v-else style="font-size: 20px; color: var(--muted);">
                      {{ item.kind === '视频' ? '▶' : '🖼️' }}
                    </div>

                    <span class="wallpaper-card-badge">{{ item.kind || '本地' }}</span>
                    <span v-if="isWallpaperActive(item)" class="wallpaper-card-active-pill">✓ 使用中</span>

                    <!-- 删除按钮 -->
                    <button
                      type="button"
                      class="wallpaper-card-delete-btn"
                      :title="confirmingWallpaperDelete === item.id ? '再次点击确认删除' : '删除该壁纸'"
                      @click.stop="handleDeleteWallpaper(item)"
                    >
                      {{ confirmingWallpaperDelete === item.id ? '✓' : '×' }}
                    </button>
                  </div>

                  <div class="wallpaper-card-meta" @click.stop>
                    <template v-if="editingWallpaperId === item.id">
                      <input
                        v-model="editingWallpaperTitle"
                        type="text"
                        style="width: 100%; box-sizing: border-box; padding: 2px 6px; font-size: 11px; border: 1px solid #38bdf8; border-radius: 4px; background: var(--panel); color: var(--text);"
                        @keydown="onImeEnter($event, () => saveRenameWallpaper(item))"
                        @keydown.esc="cancelRenameWallpaper"
                      />
                      <button type="button" class="wallpaper-card-edit-btn" title="保存" @click="saveRenameWallpaper(item)">✓</button>
                      <button type="button" class="wallpaper-card-edit-btn" title="取消" @click="cancelRenameWallpaper">✕</button>
                    </template>
                    <template v-else>
                      <span class="wallpaper-card-title" :title="item.title">{{ item.title || '自定义壁纸' }}</span>
                      <button type="button" class="wallpaper-card-edit-btn" title="重命名" @click="startRenameWallpaper(item)">✏️</button>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 06 数据备份与多端云同步 -->
        <section v-show="currentTab === 'sync'" class="settings-panel">
          <header class="panel-head">
            <span class="panel-index">06</span>
            <div>
              <h2>数据备份与多端云同步</h2>
              <p>管理新标签页的 WebDAV 云端同步与本地 JSON 配置快照导出导入。</p>
            </div>
          </header>

          <div class="fields-grid">
            <WebDavSyncCard @notify="notify" />
          </div>
        </section>

        <section v-show="currentTab === 'about'" class="settings-panel about-panel">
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
        </fieldset>
      </main>
    </div>

    <!-- 底部常驻悬浮 Dock -->
    <div v-show="currentTab !== 'market' && currentTab !== 'about'" class="save-dock">
      <span v-if="saveMessage" class="save-status-msg" :class="{ error: isSaveError }">
        {{ saveMessage }}
      </span>
      <span v-if="settingsLoading || settingsSaving" role="status" class="save-status-msg">{{ settingsLoading ? "正在读取设置…" : "正在保存改动项…" }}</span>
      <button type="button" class="btn-save-green" :disabled="!settingsReady || settingsSaving" @click="handleSave(false)">保存</button>
      <button type="button" class="btn-secondary" @click="handleBack">返回</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted, defineAsyncComponent, nextTick } from "vue";
import AppIcon from "../components/AppIcon.vue";
import { onImeEnter } from "../core/ime-keyboard";
import settingsCss from "./settings-view.css?inline";
import { ensureViewStyles } from "../core/view-styles";
ensureViewStyles("logicweaver-settings-styles", settingsCss);
import {
  optionsService,
  GLOBAL_SETTINGS_KEYS,
  SETTINGS_TOGGLE_KEYS,
  AVAILABLE_SHORTCUT_TOOLS,
  SHORTCUT_STORAGE_KEY,
  SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY,
  type GlobalSettingsConfig as SettingsConfig,
  type IgnoredBookmarkFolder
} from "../services/options.service";
import { settingsController, type SettingsSection } from "./store";
import { pluginMarketController } from "../modules/market-store";
import {
  DEFAULT_HOME_BOTTOM_ORDER,
  DEFAULT_HOME_SKIN,
  normalizeHomeBottomOrder,
  normalizeHomeSkin,
  type HomeBottomModuleId,
  type HomeSkinId,
} from "../launcher/home-prefs-state";
import { sameSettingValue, cloneSettingValue, SettingsSaveUnconfirmedError } from "./draft-values";
import { ignoredFolderId } from "./entry-preferences";
import { effectiveShortcut, isShortcutToolAvailable, parseShortcutEvent, shortcutCaptureState } from "../services/shortcut-catalog";
import { WallpaperService, DEFAULT_MOUNTAIN_VALUE, type WallpaperHistoryItem } from "../services/wallpaper.service";
import {
  pickWorkshopDirectory,
  scanWorkshopDirectory,
  getSavedWorkshopDirectoryHandle,
  verifyDirectoryPermission,
  loadCachedWorkshopItems,
  type WorkshopItemInfo
} from "../wallpaper/workshop-scanner";
import { applyWorkshopWallpaper } from "../wallpaper/workshop-applier";
import { selectHistoryPreview } from "../wallpaper/history-preview";
import { macDockController, macDockState, isValidDockPosition, type DockPosition } from "../dock/store";
import { appDialog } from "../core/app-dialog.store";
import {
  searchSlots,
  SEARCH_SLOT_TEMPLATES,
  addSearchSlot,
  deleteSearchSlot,
  toggleSearchSlot,
  moveSearchSlot,
  resetSearchSlotsToDefault,
  persistSlots
} from "../search/search-slots.store";
import { t, currentLanguage, setLanguage, SUPPORTED_LANGUAGES } from "../i18n";
import { normalizeSystemTheme } from "../theme/system-theme";
import {
  DEFAULT_WINDOW_FOCUS_COLOR,
  WINDOW_FOCUS_PRESETS,
  normalizeFocusColor,
  applyFocusColor
} from "../theme/focus-color";
import { requestBroadHttpOriginPermissions } from "../core/origin-permissions";
import CustomSelect, { type CustomSelectOption } from "../core/CustomSelect.vue";
import { defineResilientAsyncComponent } from "../core/resilient-async-component";
const WorkspaceWallpaperSettings = defineResilientAsyncComponent(() => import("./WorkspaceWallpaperSettings.vue"));
const WebDavSyncCard = defineResilientAsyncComponent(() => import("../sync/WebDavSyncCard.vue"));
const PluginMarketPanel = defineResilientAsyncComponent(() => import("../modules/PluginMarketPanel.vue"));

declare const chrome: any;
const props = withDefaults(defineProps<{ active?: boolean }>(), { active: true });

function playCardVideo(e: MouseEvent) {
  const video = (e.currentTarget as HTMLElement)?.querySelector("video");
  if (video) video.play().catch(() => {});
}
function pauseCardVideo(e: MouseEvent) {
  const video = (e.currentTarget as HTMLElement)?.querySelector("video");
  if (video) {
    video.pause();
    video.currentTime = 0;
  }
}

// 弹窗打开时自动暂停底层壁纸渲染，关闭时恢复，杜绝毛玻璃 backdrop-filter 拖垮 WindowServer
watch(
  () => props.active,
  (isActive) => {
    WallpaperService.pauseWallpaper(Boolean(isActive));
  },
  { immediate: true }
);

// Tabs 导航定义
const tabs = computed<{ id: SettingsSection; index: string; name: string; desc: string }[]>(() => [
  { id: "modules", index: "01", name: t("settings.tab.modules"), desc: t("settings.modules.desc") },
  { id: "market", index: "02", name: t("settings.tab.market"), desc: t("settings.market.desc") },
  { id: "shortcuts", index: "03", name: t("settings.tab.shortcuts"), desc: t("settings.shortcuts.desc") },
  { id: "privacy", index: "04", name: t("settings.tab.privacy"), desc: t("settings.privacy.desc") },
  { id: "wallpaper", index: "05", name: t("settings.tab.appearance"), desc: t("theme.sectionDesc") },
  { id: "sync", index: "06", name: t("settings.tab.sync"), desc: "管理新标签页的 WebDAV 云端同步与本地 JSON 配置快照导出导入。" },
  { id: "about", index: "07", name: t("settings.about.title"), desc: t("settings.about.desc") }
]);

const currentTab = ref<SettingsSection>("modules");
const marketTabVisited = ref(false);
const appVersion = typeof chrome !== "undefined" && chrome?.runtime?.getManifest?.()?.version
  ? chrome.runtime.getManifest().version
  : "1.0.33";

const dockPositionOptions = computed<CustomSelectOption[]>(() => [
  { value: "bottom", label: t("settings.dockPos.bottom"), icon: "⬇️" },
  { value: "left", label: t("settings.dockPos.left"), icon: "⬅️" },
  { value: "right", label: t("settings.dockPos.right"), icon: "➡️" },
  { value: "top", label: t("settings.dockPos.top"), icon: "⬆️" }
]);

const homeSkinOptions = computed<CustomSelectOption[]>(() => [
  { value: "glass", label: t("settings.homeSkin.glass"), icon: "✨" },
  { value: "classic", label: t("settings.homeSkin.classic"), icon: "🗂️" }
]);

const startupStyleOptions = computed<CustomSelectOption[]>(() => [
  { value: "endfield", label: t("settings.startupStyle.endfield"), icon: "✨" },
  { value: "rhinelab", label: t("settings.startupStyle.rhinelab"), icon: "🔬" }
]);

const availableFolderOptions = computed<CustomSelectOption[]>(() => {
  return availableFolders.value.map(f => ({
    value: f.id,
    label: f.path,
    icon: "📁"
  }));
});
const settingsMain = ref<HTMLElement | null>(null);
watch(() => settingsController.state.sectionRequest, () => {
  const section = settingsController.state.requestedSection;
  if (section && tabs.value.some(tab => tab.id === section)) currentTab.value = section;
}, { immediate: true });
watch(currentTab, (tab) => {
  settingsController.setActiveSection(tab);
  if (tab === "market") {
    marketTabVisited.value = true;
    pluginMarketController.refresh();
  }
}, { immediate: true });
const currentTabTitle = computed(() => {
  const item = tabs.value.find((x) => x.id === currentTab.value);
  return item ? `${item.index} ${item.name}` : t("common.settings");
});
const currentTabDesc = computed(() => {
  const item = tabs.value.find((x) => x.id === currentTab.value);
  return item?.desc || t("settings.subtitle");
});

const isStandalonePage = computed(() => {
  return typeof location !== "undefined" && location.pathname.endsWith("/options.html");
});

function handleMinimize() {
  stopSettingsDrag();
  settingsController.minimize();
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.LogicWeaverWindowManager?.minimize) {
    win.LogicWeaverWindowManager.minimize("settings");
  }
}

function handleClose() {
  stopSettingsDrag();
  settingsController.close();
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.LogicWeaverWindowManager?.close) {
    win.LogicWeaverWindowManager.close("settings");
  }
}

// Keep pointer updates outside Vue's form state and read geometry once per gesture.
let cleanupSettingsDrag: (() => void) | undefined;
function stopSettingsDrag() {
  const cleanup = cleanupSettingsDrag;
  cleanupSettingsDrag = undefined;
  cleanup?.();
}
watch(() => props.active, active => { if (!active) stopSettingsDrag(); }, { flush: "sync" });

function onDragPointerDown(e: PointerEvent) {
  if (isStandalonePage.value || !props.active || document.hidden || e.button !== 0 || !e.isPrimary) return;
  const target = e.target as HTMLElement | null;
  if (!target || target.closest("button, input, select, textarea, a, .settings-window-actions")) return;
  const dialog = document.getElementById("settings-dialog");
  const handle = e.currentTarget as HTMLElement | null;
  if (!dialog || !handle) return;
  stopSettingsDrag();

  const rect = dialog.getBoundingClientRect();
  const startX = e.clientX, startY = e.clientY;
  const pointerId = e.pointerId;
  const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
  const maxTop = Math.max(8, window.innerHeight - 56);
  let hasDragged = false, frame = 0;
  let left = rect.left, top = rect.top;

  const render = () => {
    frame = 0;
    dialog.style.setProperty("--settings-drag-x", `${left - rect.left}px`);
    dialog.style.setProperty("--settings-drag-y", `${top - rect.top}px`);
  };
  const updatePosition = (event: PointerEvent) => {
    left = Math.max(8, Math.min(rect.left + event.clientX - startX, maxLeft));
    top = Math.max(8, Math.min(rect.top + event.clientY - startY, maxTop));
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (!hasDragged) {
      if (Math.hypot(event.clientX - startX, event.clientY - startY) <= 4) return;
      hasDragged = true;
      // Pin the centered dialog once; subsequent frames only change its transform.
      dialog.classList.add("dragged");
      dialog.style.width = `${rect.width}px`;
      dialog.style.height = `${rect.height}px`;
      dialog.style.left = `${rect.left}px`;
      dialog.style.top = `${rect.top}px`;
      dialog.style.right = "auto";
      dialog.style.bottom = "auto";
      dialog.style.margin = "0";
      dialog.style.transform = "none";
      dialog.style.setProperty("--settings-drag-x", "0px");
      dialog.style.setProperty("--settings-drag-y", "0px");
      dialog.classList.add("settings-dragging");
      try { handle.setPointerCapture(pointerId); } catch {}
    }
    updatePosition(event);
    if (!frame) frame = requestAnimationFrame(render);
  };
  const onPointerEnd = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    if (hasDragged && event.type === "pointerup") updatePosition(event);
    stopSettingsDrag();
  };
  const onVisibility = () => { if (document.hidden) stopSettingsDrag(); };
  const onResize = () => {
    left = Math.max(8, Math.min(left, Math.max(8, window.innerWidth - rect.width - 8)));
    top = Math.max(8, Math.min(top, Math.max(8, window.innerHeight - 56)));
    stopSettingsDrag();
  };

  cleanupSettingsDrag = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerEnd);
    window.removeEventListener("pointercancel", onPointerEnd);
    window.removeEventListener("blur", stopSettingsDrag);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
    handle.removeEventListener("lostpointercapture", onPointerEnd);
    if (hasDragged) {
      // Commit the final position once, before dropping the temporary translation.
      dialog.style.left = `${left}px`;
      dialog.style.top = `${top}px`;
      dialog.classList.remove("settings-dragging");
      dialog.style.removeProperty("--settings-drag-x");
      dialog.style.removeProperty("--settings-drag-y");
    }
    try { if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId); } catch {}
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
  window.addEventListener("blur", stopSettingsDrag);
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);
  handle.addEventListener("lostpointercapture", onPointerEnd);
}

function onHeroDblClick(e: MouseEvent) {
  if (isStandalonePage.value) return;
  stopSettingsDrag();
  if ((e.target as HTMLElement).closest("button, input, select, textarea, a, .settings-window-actions")) return;
  const dialog = document.getElementById("settings-dialog");
  if (!dialog) return;
  dialog.classList.remove("dragged");
  dialog.style.left = "";
  dialog.style.top = "";
  dialog.style.right = "";
  dialog.style.bottom = "";
  dialog.style.width = "";
  dialog.style.height = "";
  dialog.style.margin = "";
  dialog.style.transform = "";
}

// 表单响应式数据
const defaultForm: SettingsConfig = {
  homeSkin: DEFAULT_HOME_SKIN,
  experimentalHome: true,
  displaySize: "auto",
  city: "",
  showWeather: true,
  showSites: true,
  showHomeNews: true,
  showHomePlayer: true,
  showQuickSearchWallpaper: true,
  sitesTransparency: 6,
  weatherTransparency: 6,
  newsTransparency: 6,
  playerTransparency: 6,
  showBili: true,
  showTodo: false,
  showLeftNavigation: true,
  showNavBall: false,
  showBookmarkPanel: true,
  showBookmarkFoldersTop: false,
  showStartupAnimation: false,
  startupAnimationStyle: "endfield",
  singleNewTab: false,
  enableQuickSearch: false,
  autoOpenSideDrawerOnAiNav: false,
  showHomeMusicVisualizer: true,
  dockPosition: "bottom",
  bottomOrder: [...DEFAULT_HOME_BOTTOM_ORDER],
  windowFocusColor: DEFAULT_WINDOW_FOCUS_COLOR,
};
const form = reactive<SettingsConfig>({ ...defaultForm });
const homeModuleOptions = [
  { key: 'showWeather', label: '天气' },
  { key: 'showHomePlayer', label: '音乐播放器' },
] as const;
const BOTTOM_MODULE_META: Record<HomeBottomModuleId, { id: HomeBottomModuleId; key: 'showSites' | 'showHomeNews' | 'showTodo'; label: string }> = {
  sites: { id: 'sites', key: 'showSites', label: '书签看板' },
  media: { id: 'media', key: 'showHomeNews', label: 'AI HOT 资讯' },
  todo: { id: 'todo', key: 'showTodo', label: 'Todoist' },
};
const homeBottomModuleOptions = computed(() => {
  const order = normalizeHomeBottomOrder(form.bottomOrder);
  const aihotEnabled = pluginMarketController.isInstalled("daily-aihot");
  const todoEnabled = pluginMarketController.isInstalled("todoist");
  return order
    .filter((id) => (id !== "media" || aihotEnabled) && (id !== "todo" || todoEnabled))
    .map((id) => BOTTOM_MODULE_META[id]);
});
const draggingBottomId = ref<HomeBottomModuleId | null>(null);
const dragOverBottomId = ref<HomeBottomModuleId | null>(null);
function onBottomDragStart(id: HomeBottomModuleId, event: DragEvent) {
  draggingBottomId.value = id;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  }
}
function onBottomDragOver(id: HomeBottomModuleId, event: DragEvent) {
  if (!draggingBottomId.value || draggingBottomId.value === id) return;
  event.preventDefault();
  dragOverBottomId.value = id;
}
function onBottomDrop(targetId: HomeBottomModuleId, event: DragEvent) {
  event.preventDefault();
  const sourceId = draggingBottomId.value;
  draggingBottomId.value = null;
  dragOverBottomId.value = null;
  if (!sourceId || sourceId === targetId) return;
  const next = normalizeHomeBottomOrder(form.bottomOrder);
  const fromIdx = next.indexOf(sourceId);
  const toIdx = next.indexOf(targetId);
  if (fromIdx < 0 || toIdx < 0) return;
  next.splice(fromIdx, 1);
  next.splice(toIdx, 0, sourceId);
  form.bottomOrder = next;
  void saveImmediate("bottomOrder");
}
function onBottomDragEnd() {
  draggingBottomId.value = null;
  dragOverBottomId.value = null;
}
const homeCardTransparencyOptions = [
  { key: 'sitesTransparency', label: '书签看板' },
  { key: 'weatherTransparency', label: '天气' },
  { key: 'newsTransparency', label: '资讯' },
  { key: 'playerTransparency', label: '播放器' },
] as const;

const transparencyBatchOpen = ref(false);
const transparencyBatchValue = ref<number | string>(6);
const transparencyBatchSelected = ref<Array<typeof homeCardTransparencyOptions[number]['key']>>([]);
function openTransparencyBatch() {
  transparencyBatchSelected.value = homeCardTransparencyOptions.map(item => item.key);
  transparencyBatchValue.value = 6;
  transparencyBatchOpen.value = true;
}
async function applyTransparencyBatch() {
  const keys = [...transparencyBatchSelected.value];
  if (!keys.length) return;
  const value = Math.max(0, Math.min(80, Math.round(Number(transparencyBatchValue.value) || 0)));
  for (const key of keys) form[key] = value;
  if (await handleSave(false, true, keys)) transparencyBatchOpen.value = false;
}

async function resetHomeTransparency() {
  const keys = homeCardTransparencyOptions.map(item => item.key);
  for (const key of keys) form[key] = defaultForm[key];
  await handleSave(false, true, keys);
}

function setTransparency(key: typeof homeCardTransparencyOptions[number]['key'], event: Event) {
  const input = event.target as HTMLInputElement;
  const value = input.value === '' ? form[key] : Math.max(0, Math.min(80, Math.round(Number(input.value))));
  form[key] = value;
  input.value = String(value);
  void saveImmediate(key);
}

// 快捷键状态
const shortcutTools = computed(() => AVAILABLE_SHORTCUT_TOOLS.filter(tool => isShortcutToolAvailable(tool.id)));
const shortcutGroups = computed(() => [
  { id: "navigation", title: "导航与界面", tools: shortcutTools.value.filter(tool => tool.group === "navigation") },
  { id: "components", title: "已启用组件", tools: shortcutTools.value.filter(tool => tool.group === "components") }
].filter(group => group.tools.length));
const customShortcuts = ref<Record<string, string>>({});
const recordingToolId = ref<string | null>(null);
const browserShortcuts = ref<Record<string, string> | null>(null);
const browserShortcutDescriptions = ref<Record<string, string>>({});
let browserShortcutRead = 0;

function browserShortcutLabel(id: string) {
  if (!browserShortcuts.value) return '点击查看 / 修改';
  if (id === 'open-side-panel') {
    // 兼容 Chromium Action 触发（_execute_action，配合 openPanelOnActionClick 打开侧边栏）、
    // 自定义 open-side-panel 以及原生 _execute_side_panel
    const key = browserShortcuts.value['open-side-panel']
      || browserShortcuts.value['_execute_action']
      || browserShortcuts.value['_execute_side_panel']
      || browserShortcuts.value['open_side_panel']
      || browserShortcutDescriptions.value['open-side-panel'];
    return key || '未分配';
  }
  return browserShortcuts.value[id] || browserShortcutDescriptions.value?.[id] || '未分配';
}

async function refreshBrowserShortcuts(showFeedback = false) {
  if (!props.active || currentTab.value !== 'shortcuts') return;
  const version = ++browserShortcutRead;
  try {
    const commands = await chrome.commands.getAll();
    if (!alive || version !== browserShortcutRead) return;
    const map: Record<string, string> = {};
    const descMap: Record<string, string> = {};
    for (const item of commands || []) {
      if (typeof item.name === 'string') {
        const key = typeof item.shortcut === 'string' ? item.shortcut.trim() : '';
        map[item.name] = key;
        const desc = (item.description || '').toLowerCase();
        if (desc.includes('侧边栏') || desc.includes('side panel') || item.name === '_execute_action') {
          if (key) descMap['open-side-panel'] = key;
        }
        if (desc.includes('新标签') || desc.includes('newtab') || desc.includes('new tab')) {
          if (key) descMap['focus-newtab'] = key;
        }
      }
    }
    browserShortcuts.value = map;
    browserShortcutDescriptions.value = descMap;
    if (showFeedback) {
      notify('已重新读取浏览器快捷键绑定。');
    }
  } catch {
    if (alive && version === browserShortcutRead) {
      browserShortcuts.value = null;
      browserShortcutDescriptions.value = {};
      if (showFeedback) {
        notify('读取浏览器快捷键失败，请直接在扩展快捷键页面查看。', true);
      }
    }
  }
}
async function openBrowserShortcutSettings() {
  cancelShortcutRecording();
  const url = /Edg\//.test(navigator.userAgent) ? 'edge://extensions/shortcuts' : 'chrome://extensions/shortcuts';
  try { await chrome.tabs.create({ url }); }
  catch { notify(`请手动打开 ${url} 修改扩展快捷键。`, true); }
}
watch(() => [props.active, currentTab.value], () => {
  if (!props.active || currentTab.value !== 'shortcuts') cancelShortcutRecording();
  else void refreshBrowserShortcuts();
});

// 书签排除状态
const availableFolders = ref<IgnoredBookmarkFolder[]>([]);
const ignoredFolders = ref<unknown[]>([]);
const visibleIgnoredFolders = computed(() => ignoredFolders.value.flatMap((value, index) => {
  const id = ignoredFolderId(value);
  if (id === undefined) return [];
  const folder = value as Record<string, unknown>;
  const path = typeof folder.path === "string" && folder.path ? folder.path
    : typeof folder.title === "string" && folder.title ? folder.title : id;
  return [{ id, path, rowKey: `${id}:${index}` }];
}));
const legacyIgnoredCount = computed(() => ignoredFolders.value.length - visibleIgnoredFolders.value.length);
const selectedFolderToAdd = ref("");
// 保存与提示状态
const saveMessage = ref("");
const isSaveError = ref(false);
const settingsReady = ref(false);
const settingsLoading = ref(false);
const settingsSaving = ref(false);
let alive = true;
let hasLoadedDraft = false;
let reloadPromptOpen = false;
let storedBaseline: Record<string, any> = {};
let draftBaseline: Record<string, any> = {};

function draftSnapshot(): Record<string, any> {
  const values: Record<string, any> = {};
  for (const key of GLOBAL_SETTINGS_KEYS) values[key] = form[key];
  values[SHORTCUT_STORAGE_KEY] = customShortcuts.value;
  values[SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY] = ignoredFolders.value;
  return cloneSettingValue(values);
}

// ========================================================
// 04 主题与外观 (System Themes & Wallpaper Settings)
// ========================================================
const SYSTEM_THEMES = computed(() => [
  { id: "light", icon: "☀️", name: t("theme.light"), desc: t("theme.lightDesc") },
  { id: "dark", icon: "🌙", name: t("theme.dark"), desc: t("theme.darkDesc") },
  { id: "lonetrail", icon: "📄", name: t("theme.lonetrail"), desc: t("theme.lonetrailDesc") }
]);

const activeThemeId = ref<string>(normalizeSystemTheme(
  (typeof document !== "undefined" && document.documentElement.dataset.theme) ||
  (typeof localStorage !== "undefined" && localStorage.getItem("theme"))
));

const activeFocusColor = computed(() => normalizeFocusColor(form.windowFocusColor));

function onSelectFocusColor(hex: string) {
  const normalized = normalizeFocusColor(hex);
  form.windowFocusColor = normalized;
  applyFocusColor(normalized, { persistLocal: true });
  void saveImmediate("windowFocusColor");
}

function onFocusColorInput(event: Event) {
  const value = (event.target as HTMLInputElement | null)?.value;
  const normalized = normalizeFocusColor(value);
  form.windowFocusColor = normalized;
  applyFocusColor(normalized, { persistLocal: true });
}

function onFocusColorChange(event: Event) {
  const value = (event.target as HTMLInputElement | null)?.value;
  onSelectFocusColor(value || DEFAULT_WINDOW_FOCUS_COLOR);
}

function resetFocusColor() {
  onSelectFocusColor(DEFAULT_WINDOW_FOCUS_COLOR);
}

function handleSelectTheme(themeId: string) {
  themeId = normalizeSystemTheme(themeId);
  activeThemeId.value = themeId;
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = themeId;
    document.documentElement.setAttribute("data-theme", themeId);
  }
  try {
    localStorage.setItem("theme", themeId);
  } catch {}
  if (typeof chrome !== "undefined" && chrome?.storage?.local) {
    void chrome.storage.local.set({ theme: themeId });
  }
  document.querySelectorAll("iframe").forEach((f) => {
    try {
      f.contentWindow?.postMessage({ type: "theme-change", theme: themeId }, "*");
    } catch {}
  });
}

const BUILTIN_WALLPAPERS: Array<{
  id: string;
  title: string;
  kind: string;
  value: any;
  thumb?: string;
  style?: string;
  isBuiltin?: boolean;
}> = [
  {
    id: "builtin-mountain",
    title: "默认山景 (Mountains)",
    kind: "内置",
    value: DEFAULT_MOUNTAIN_VALUE,
    thumb: "assets/newtab-mountains.avif",
    isBuiltin: true
  }
];

const wallpaperHistory = ref<WallpaperHistoryItem[]>([]);
const currentWallpaperValue = ref<any>(null);
const wallpaperLoading = ref(false);
const wallpaperStatusMsg = ref("");
const wallpaperPreviewMap = reactive<Record<string, string>>({});
const failedWallpaperPreviews = reactive<Record<string, string[]>>({});
const loadingWallpaperPreviews = new Set<string>();
const wallpaperCurrentPage = ref(1);
const WALLPAPER_PAGE_SIZE = 8;
const editingWallpaperId = ref<string | null>(null);
const editingWallpaperTitle = ref("");
const confirmingWallpaperDelete = ref<string | null>(null);

const totalWallpaperPages = computed(() => {
  return Math.ceil(wallpaperHistory.value.length / WALLPAPER_PAGE_SIZE) || 1;
});

const paginatedUserWallpapers = computed(() => {
  const start = (wallpaperCurrentPage.value - 1) * WALLPAPER_PAGE_SIZE;
  return wallpaperHistory.value.slice(start, start + WALLPAPER_PAGE_SIZE);
});

// Steam 创意工坊设置页数据与状态
const settingsWorkshopItems = ref<WorkshopItemInfo[]>([]);
const isScanningWorkshopSettings = ref(false);
const settingsWorkshopSearchQuery = ref("");
const applyingWorkshopSettingsId = ref<string | null>(null);
const connectedWorkshopFolder = ref("");

const filteredSettingsWorkshopItems = computed(() => {
  const q = settingsWorkshopSearchQuery.value.trim().toLowerCase();
  if (!q) return settingsWorkshopItems.value;
  return settingsWorkshopItems.value.filter(
    (item) => item.title.toLowerCase().includes(q) || (item.tags && item.tags.some(t => t.toLowerCase().includes(q)))
  );
});

async function handleConnectSteamWorkshop() {
  try {
    isScanningWorkshopSettings.value = true;
    const handle = await pickWorkshopDirectory();
    if (!handle) return;
    connectedWorkshopFolder.value = handle.name;
    const items = await scanWorkshopDirectory(handle);
    settingsWorkshopItems.value = items;
    notify(`成功连接并加载 ${items.length} 款本地 Steam 壁纸！`);
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(`关联工坊失败: ${e.message}`, true);
  } finally {
    isScanningWorkshopSettings.value = false;
  }
}

async function handleRescanSteamWorkshop() {
  const handle = await getSavedWorkshopDirectoryHandle();
  if (!handle) {
    void handleConnectSteamWorkshop();
    return;
  }
  const hasPerm = await verifyDirectoryPermission(handle, true);
  if (!hasPerm) {
    void handleConnectSteamWorkshop();
    return;
  }
  try {
    isScanningWorkshopSettings.value = true;
    connectedWorkshopFolder.value = handle.name;
    const items = await scanWorkshopDirectory(handle);
    settingsWorkshopItems.value = items;
    notify(`重新扫描完成，共 ${items.length} 款工坊壁纸`);
  } catch (e: any) {
    notify(`扫描工坊失败: ${e.message}`, true);
  } finally {
    isScanningWorkshopSettings.value = false;
  }
}

async function handleApplyWorkshopFromSettings(item: WorkshopItemInfo) {
  if (applyingWorkshopSettingsId.value) return;
  applyingWorkshopSettingsId.value = item.id;
  try {
    await applyWorkshopWallpaper(item);
    await loadWallpaperData();
    notify(`已应用壁纸「${item.title}」！已存入 OPFS。`);
  } catch (e: any) {
    notify(`应用工坊壁纸失败: ${e.message}`, true);
  } finally {
    applyingWorkshopSettingsId.value = null;
  }
}

function isWallpaperActive(item: any): boolean {
  if (item.id === "builtin-mountain") {
    return currentWallpaperValue.value === DEFAULT_MOUNTAIN_VALUE;
  }
  if (item.isPure) {
    return !currentWallpaperValue.value || currentWallpaperValue.value === "none" || currentWallpaperValue.value?.type === "none";
  }
  if (currentWallpaperValue.value && item.value) {
    return JSON.stringify(currentWallpaperValue.value) === JSON.stringify(item.value);
  }
  return false;
}

async function loadWallpaperData() {
  wallpaperLoading.value = true;
  try {
    const data = await WallpaperService.loadHistory();
    wallpaperHistory.value = data.history || [];
    currentWallpaperValue.value = data.currentValue;
    void preloadWallpaperPreviews();

    // 1. 优先瞬间读取上次缓存的工坊壁纸卡片 (0 毫秒呈现，绝不要求重新选择)
    void loadCachedWorkshopItems().then((cached) => {
      if (cached.length && !settingsWorkshopItems.value.length) {
        settingsWorkshopItems.value = cached;
      }
    });

    // 2. 静默尝试探测本地工坊句柄并在权限存在时静默同步
    void getSavedWorkshopDirectoryHandle().then(async (handle) => {
      if (handle) {
        connectedWorkshopFolder.value = handle.name;
        const hasPerm = await verifyDirectoryPermission(handle, false);
        if (hasPerm) {
          const items = await scanWorkshopDirectory(handle);
          settingsWorkshopItems.value = items;
        }
      }
    });
  } catch (e: any) {
    wallpaperStatusMsg.value = `壁纸库读取失败: ${e.message || "未知错误"}`;
  } finally {
    wallpaperLoading.value = false;
  }
}

function getWallpaperHistoryPreview(item: WallpaperHistoryItem): string {
  const workshop = settingsWorkshopItems.value.find(entry => entry.id === String(item.value?.workshopId || ''));
  return selectHistoryPreview(workshop, [item.previewUrl, item.value?.previewBase64, item.value?.previewUrl, (item as any).thumb], wallpaperPreviewMap[item.id], failedWallpaperPreviews[item.id]);
}

function onWallpaperPreviewError(item: WallpaperHistoryItem, event: Event) {
  const url = (event.target as HTMLImageElement).getAttribute('src');
  if (url) failedWallpaperPreviews[item.id] = [...(failedWallpaperPreviews[item.id] || []), url];
  void preloadWallpaperPreviews();
}

async function preloadWallpaperPreviews() {
  for (const item of paginatedUserWallpapers.value) {
    const key = item.value?.storageKey;
    if (!key || wallpaperPreviewMap[item.id] || loadingWallpaperPreviews.has(item.id)) continue;
    if (item.kind !== '视频' && getWallpaperHistoryPreview(item)) continue;
    loadingWallpaperPreviews.add(item.id);
    try {
      const url = await WallpaperService.createLibraryPreviewUrl(key);
      if (url && alive) wallpaperPreviewMap[item.id] = url;
      else if (url) URL.revokeObjectURL(url);
    } catch {} finally { loadingWallpaperPreviews.delete(item.id); }
  }
}
watch(paginatedUserWallpapers, () => { void preloadWallpaperPreviews(); });

async function handleSelectWallpaper(item: any) {
  try {
    if (item.id === "builtin-mountain") {
      await WallpaperService.setMountain();
      currentWallpaperValue.value = DEFAULT_MOUNTAIN_VALUE;
    } else if (item.isPure) {
      await WallpaperService.clearWallpaper();
      currentWallpaperValue.value = null;
    } else if (item.value?.isWorkshop || item.value?.workshopId) {
      // 若该历史记录来自工坊壁纸，优先尝试联动工坊应用器恢复整包
      const workshopId = item.value.workshopId || item.id;
      const cachedItem = settingsWorkshopItems.value.find(w => w.id === workshopId);
      if (cachedItem) {
        await handleApplyWorkshopFromSettings(cachedItem);
        return;
      }
      await WallpaperService.setWallpaper(item.value);
      currentWallpaperValue.value = item.value;
    } else {
      await WallpaperService.setWallpaper(item.value);
      currentWallpaperValue.value = item.value;
    }
    notify(`已应用壁纸: ${item.title || "自定义壁纸"}`);
    wallpaperStatusMsg.value = `✓ 已成功应用壁纸「${item.title || "壁纸"}」`;
  } catch (e: any) {
    notify(`应用失败: ${e.message}`, true);
  }
}

async function handleImportWallpaperImage() {
  try {
    const files = await WallpaperService.chooseBackgroundFile("image");
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      await WallpaperService.importBackgroundFile(files[i], { apply: i === files.length - 1 });
    }
    await loadWallpaperData();
    notify("本地图片壁纸已成功导入并应用！");
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(`导入图片失败: ${e.message}`, true);
  }
}

async function handleImportWallpaperVideo() {
  try {
    const files = await WallpaperService.chooseBackgroundFile("video");
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      await WallpaperService.importBackgroundFile(files[i], { apply: i === files.length - 1 });
    }
    await loadWallpaperData();
    notify("动态视频壁纸已成功导入并应用！");
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(`导入视频失败: ${e.message}`, true);
  }
}

async function handleImportWallpaperFolder() {
  try {
    await WallpaperService.importWallpaperDirectory();
    await loadWallpaperData();
    notify("文件夹图片已成功批量导入！");
  } catch (e: any) {
    if (e?.name !== "AbortError") notify(`导入文件夹失败: ${e.message}`, true);
  }
}

async function handleDeleteWallpaper(item: WallpaperHistoryItem) {
  if (confirmingWallpaperDelete.value !== item.id) {
    confirmingWallpaperDelete.value = item.id;
    return;
  }
  confirmingWallpaperDelete.value = null;
  try {
    await WallpaperService.deleteHistory(item);
    if (wallpaperPreviewMap[item.id]) {
      URL.revokeObjectURL(wallpaperPreviewMap[item.id]);
      delete wallpaperPreviewMap[item.id];
    }
    await loadWallpaperData();
    notify("壁纸已从历史库中删除");
  } catch (e: any) {
    notify(`删除失败: ${e.message}`, true);
  }
}

function startRenameWallpaper(item: WallpaperHistoryItem) {
  editingWallpaperId.value = item.id;
  editingWallpaperTitle.value = item.title || "";
}

async function saveRenameWallpaper(item: WallpaperHistoryItem) {
  const id = editingWallpaperId.value;
  const title = editingWallpaperTitle.value.trim();
  if (!id || !title) return;
  try {
    await WallpaperService.updateHistoryTitle(item.id, title);
    item.title = title;
    editingWallpaperId.value = null;
    notify("壁纸名称已更新");
  } catch (e: any) {
    notify(`更新名称失败: ${e.message}`, true);
  }
}

function cancelRenameWallpaper() {
  editingWallpaperId.value = null;
}

watch(currentTab, (val) => {
  void nextTick(() => { if (settingsMain.value) settingsMain.value.scrollTop = 0; });
  if (val === "wallpaper") {
    void loadWallpaperData();
  }
});

let saveTimer: any = null;

function notify(msg: string, isError = false) {
  saveMessage.value = msg;
  isSaveError.value = isError;
  if (saveTimer) clearTimeout(saveTimer);
  if (!isError) saveTimer = setTimeout(() => {
    saveMessage.value = "";
  }, 3500);
}

// 预览开屏动画
function previewStartup() {
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.LogicWeaverStartupIntro?.playIntro) {
    win.LogicWeaverStartupIntro.playIntro({ force: true, style: form.startupAnimationStyle });
  } else {
    notify(`正在使用 ${form.startupAnimationStyle} 动效风格`);
  }
}

function handleToggleStartupAnimation() {
  const val = form.showStartupAnimation ? "1" : "0";
  try {
    localStorage.setItem("showStartupAnimation", val);
    localStorage.setItem("logicweaverEndfieldLoader", val);
  } catch {}
  void saveImmediate("showStartupAnimation");
}

function handleStartupStyleChange() {
  try {
    localStorage.setItem("startupAnimationStyle", form.startupAnimationStyle || "endfield");
    localStorage.setItem("logicweaverStartupStyle", form.startupAnimationStyle || "endfield");
  } catch {}
  void saveImmediate("startupAnimationStyle");
}

// 搜索栏位管理
const showAddSlotForm = ref(false);
const newSlotForm = ref<{
  name: string;
  iconType: "text" | "svg" | "url";
  iconValue: string;
  themeColor: string;
  searchUrl: string;
  placeholder: string;
}>({
  name: "",
  iconType: "text",
  iconValue: "🎬",
  themeColor: "#38bdf8",
  searchUrl: "",
  placeholder: ""
});

function applySlotTemplate(tmpl: typeof SEARCH_SLOT_TEMPLATES[0]) {
  newSlotForm.value = {
    name: tmpl.name,
    iconType: tmpl.iconType,
    iconValue: tmpl.iconValue,
    themeColor: tmpl.themeColor,
    searchUrl: tmpl.searchUrl,
    placeholder: tmpl.placeholder
  };
  showAddSlotForm.value = true;
}

function handleAddSlotSubmit() {
  const name = newSlotForm.value.name.trim();
  const url = newSlotForm.value.searchUrl.trim();
  if (!name || !url) {
    notify("请填写栏位名称和搜索 URL 模板", true);
    return;
  }
  addSearchSlot({
    name,
    placeholder: newSlotForm.value.placeholder.trim() || `在 ${name} 中搜索…`,
    iconType: newSlotForm.value.iconType,
    iconValue: newSlotForm.value.iconValue.trim() || "🔍",
    themeColor: newSlotForm.value.themeColor || "#38bdf8",
    searchUrl: url
  });
  notify(`已成功添加「${name}」搜索栏位`);
  showAddSlotForm.value = false;
  newSlotForm.value = {
    name: "",
    iconType: "text",
    iconValue: "🎬",
    themeColor: "#38bdf8",
    searchUrl: "",
    placeholder: ""
  };
}

function handleToggleSlot(id: string) {
  const slot = searchSlots.value.find((s) => s.id === id);
  if (!slot) return;
  const enabledCount = searchSlots.value.filter((s) => s.enabled).length;
  if (!slot.enabled && enabledCount === 0) {
    slot.enabled = true;
    notify("至少需要保留一个启用的搜索栏位", true);
    return;
  }
  persistSlots();
}

function handleResetSlots() {
  if (confirm("确定要恢复默认搜索栏位配置吗？自定义添加的栏位将被清空。")) {
    resetSearchSlotsToDefault();
    notify("已恢复默认搜索栏位");
  }
}

// 快捷键录制
function cancelShortcutRecording() {
  recordingToolId.value = null;
  shortcutCaptureState.active = false;
}
function startRecordShortcut(toolId: string) {
  if (!settingsReady.value || settingsSaving.value || !isShortcutToolAvailable(toolId)) return;
  recordingToolId.value = toolId;
  shortcutCaptureState.active = true;
}
function clearShortcut(toolId: string) {
  cancelShortcutRecording();
  customShortcuts.value = { ...customShortcuts.value, [toolId]: "" };
  void saveShortcuts();
}
function resetShortcut(toolId: string) {
  cancelShortcutRecording();
  const map = { ...customShortcuts.value };
  delete map[toolId];
  customShortcuts.value = map;
  void saveShortcuts();
}
function handleGlobalKeyDown(e: KeyboardEvent) {
  if (!settingsReady.value || settingsSaving.value || !recordingToolId.value || !props.active) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.key === "Escape") { cancelShortcutRecording(); return; }
  if (e.isComposing || e.repeat) return;
  if (!isShortcutToolAvailable(recordingToolId.value)) { cancelShortcutRecording(); return; }
  const shortcut = parseShortcutEvent(e);
  if (!shortcut) return;
  const browserBindings = browserShortcuts.value ? Object.values(browserShortcuts.value) : ['Alt+W', 'Alt+H'];
  if (browserBindings.some(key => key.replace(/^Command\+/, 'Meta+').toLowerCase() === shortcut.toLowerCase())) {
    notify('该组合用于浏览器快捷键，请在下方“浏览器快捷键”中修改；上方只配置页面内操作。', true);
    return;
  }
  if (['Alt+Space', 'Ctrl+K', 'Meta+K', 'Ctrl+W', 'Meta+W', 'Alt+H'].includes(shortcut)) {
    notify('该组合由浏览器或固定页面操作使用，请选择其他按键。', true);
    return;
  }
  const conflict = shortcutTools.value.find(tool => tool.id !== recordingToolId.value && effectiveShortcut(customShortcuts.value, tool).toLowerCase().replace(/^cmd\+/, "meta+") === shortcut.toLowerCase());
  if (conflict) { notify(`该组合已用于${conflict.label}，请先取消原绑定或换一个组合。`, true); return; }
  customShortcuts.value = { ...customShortcuts.value, [recordingToolId.value]: shortcut };
  cancelShortcutRecording();
  void saveShortcuts();
}

async function saveShortcuts() {
  await handleSave(false, false, [SHORTCUT_STORAGE_KEY]);
}

// 书签过滤
function addIgnoredFolder() {
  const f = availableFolders.value.find((x) => x.id === selectedFolderToAdd.value);
  if (!f) return;
  if (!ignoredFolders.value.some((x) => ignoredFolderId(x) === f.id)) {
    ignoredFolders.value.push(f);
    saveIgnoredFolders();
  }
  selectedFolderToAdd.value = "";
}

function removeIgnoredFolder(id: string) {
  ignoredFolders.value = ignoredFolders.value.filter((x) => ignoredFolderId(x) !== id);
  saveIgnoredFolders();
}

async function saveIgnoredFolders() {
  await handleSave(false, false, [SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY]);
}

// Immediate controls submit only their own field, never other unfinished drafts.
function onHomeSkinSelect(value: string | number) {
  const skin = normalizeHomeSkin(value);
  form.homeSkin = skin;
  form.experimentalHome = skin !== "classic";
  void handleSave(false, true, ["homeSkin", "experimentalHome"]);
}

function onDockPositionChange() {
  const pos = form.dockPosition || "bottom";
  if (isValidDockPosition(pos)) {
    macDockController.setPosition(pos);
  }
  void saveImmediate("dockPosition");
}

async function onAutoOpenSideDrawerChange() {
  if (form.autoOpenSideDrawerOnAiNav) {
    const granted = await requestBroadHttpOriginPermissions();
    if (!granted) {
      form.autoOpenSideDrawerOnAiNav = false;
      notify("未授予网页自动展开权限，未开启该选项（手动按 Alt+W 仍可使用侧边栏）", true);
      return;
    }
  }
  await saveImmediate("autoOpenSideDrawerOnAiNav");
}

async function saveImmediate(key: keyof SettingsConfig) {
  await handleSave(false, true, [key]);
}

async function handleSave(closeAfter = false, silent = false, onlyKeys?: string[]) {
  if (!settingsReady.value || settingsSaving.value || !alive) {
    if (alive) notify("设置尚未读完、保存中或结果待核对，草稿保留；请等待或重读设置。", true);
    return false;
  }
  settingsSaving.value = true;
  try {
    const snapshot = draftSnapshot();
    const payload: Record<string, any> = {};
    const expected: Record<string, unknown> = {};
    for (const key of onlyKeys || Object.keys(snapshot)) {
      if (!sameSettingValue(snapshot[key], draftBaseline[key])) {
        payload[key] = snapshot[key];
        expected[key] = storedBaseline[key];
      }
    }
    const accepted = await optionsService.saveSettings(payload, expected);
    if (!alive) return true;
    const live = draftSnapshot();
    for (const key of [SHORTCUT_STORAGE_KEY, SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY]) {
      if (Object.prototype.hasOwnProperty.call(payload, key) &&
          !sameSettingValue(live[key], snapshot[key])) {
        throw new SettingsSaveUnconfirmedError("本次修改已保存，但保存期间产生了新的设置草稿；请重读核对后再写入，草稿未覆盖");
      }
    }
    // Adopt the confirmed merged collections, including other tabs' untouched entries.
    // A late avatar read can still remain dirty; do not overwrite unrelated live drafts.
    for (const key of Object.keys(payload)) {
      const confirmed = cloneSettingValue(accepted[key]);
      if (key === SHORTCUT_STORAGE_KEY) customShortcuts.value = confirmed;
      if (key === SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY) ignoredFolders.value = confirmed;
      storedBaseline[key] = cloneSettingValue(confirmed);
      draftBaseline[key] = cloneSettingValue(confirmed);
    }
    if (!silent) notify(Object.keys(payload).length ? "✓ 本次改动已保存生效" : "没有待保存的改动");
    if (closeAfter) settingsController.close();
    return true;
  } catch (err: any) {
    if (alive) {
      if (err instanceof SettingsSaveUnconfirmedError) settingsReady.value = false;
      notify(err?.message || "保存未确认，草稿保留；请重读核对", true);
    }
    return false;
  } finally {
    settingsSaving.value = false;
  }
}

async function reloadSettings() {
  if (settingsSaving.value || settingsLoading.value || reloadPromptOpen || !alive) return;
  if (hasLoadedDraft && !sameSettingValue(draftSnapshot(), draftBaseline)) {
    reloadPromptOpen = true;
    let discard = false;
    try {
      discard = await appDialog.confirm({
        title: "重读已保存设置",
        message: "将放弃本页未保存的设置草稿，并读取最新已保存设置。是否继续？"
      });
    } finally { reloadPromptOpen = false; }
    if (!discard || !alive || settingsSaving.value || settingsLoading.value) return;
  }
  recordingToolId.value = null;
  await loadAll();
}

function handleBack() {
  if (location.pathname.endsWith("/options.html")) {
    location.assign(chrome.runtime.getURL("newtab.html"));
  } else {
    settingsController.close();
  }
}

// 加载全部初始配置
async function loadAll() {
  if (settingsLoading.value || !alive) return;
  settingsLoading.value = true;
  settingsReady.value = false;
  try {
    const cfg = await optionsService.loadGlobalSettings();
    if (!alive) return;
    for (const key of GLOBAL_SETTINGS_KEYS) {
      if (cfg[key] !== undefined && typeof cfg[key] !== typeof defaultForm[key]) {
        throw new Error("设置数据格式异常，未允许覆盖；请核对已有配置");
      }
    }
    for (const key of [SHORTCUT_STORAGE_KEY]) {
      if (cfg[key] !== undefined && (!cfg[key] || typeof cfg[key] !== "object" || Array.isArray(cfg[key]))) {
        throw new Error("设置数据格式异常，未允许覆盖；请核对已有配置");
      }
    }
    if (cfg[SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY] !== undefined &&
        !Array.isArray(cfg[SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY])) {
      throw new Error("书签过滤设置格式异常，未允许覆盖");
    }
    Object.assign(form, defaultForm);
    customShortcuts.value = {};
    ignoredFolders.value = [];

    for (const key of GLOBAL_SETTINGS_KEYS) {
      if (cfg[key] !== undefined) {
        (form as any)[key] = cfg[key];
      }
    }
    if (cfg.enableQuickSearch === undefined && cfg.singleNewTab === true) form.enableQuickSearch = true;
    const resolvedSkin = normalizeHomeSkin(cfg.homeSkin, cfg.experimentalHome);
    form.homeSkin = resolvedSkin;
    form.experimentalHome = resolvedSkin !== "classic";
    form.bottomOrder = normalizeHomeBottomOrder(form.bottomOrder);
    form.windowFocusColor = normalizeFocusColor(form.windowFocusColor);
    applyFocusColor(form.windowFocusColor, { persistLocal: true });
    // 同步到 localStorage 确保首绘脚本即时生效
    if (cfg.showStartupAnimation !== undefined) {
      const val = cfg.showStartupAnimation ? "1" : "0";
      try {
        localStorage.setItem("showStartupAnimation", val);
        localStorage.setItem("logicweaverEndfieldLoader", val);
      } catch {}
    }
    if (cfg.startupAnimationStyle) {
      try {
        localStorage.setItem("startupAnimationStyle", cfg.startupAnimationStyle);
        localStorage.setItem("logicweaverStartupStyle", cfg.startupAnimationStyle);
      } catch {}
    }

    if (cfg[SHORTCUT_STORAGE_KEY]) {
      customShortcuts.value = cfg[SHORTCUT_STORAGE_KEY];
    }
    if (Array.isArray(cfg[SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY])) {
      ignoredFolders.value = cfg[SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY];
    }

    if (form.dockPosition && isValidDockPosition(form.dockPosition)) {
      macDockController.setPosition(form.dockPosition);
    } else if (macDockState.position) {
      form.dockPosition = macDockState.position;
    }

    storedBaseline = cloneSettingValue(cfg);
    draftBaseline = draftSnapshot();
    settingsReady.value = true;
    hasLoadedDraft = true;
    saveMessage.value = "";
    isSaveError.value = false;

    // 尝试读取书签树
    if (typeof chrome !== "undefined" && chrome.bookmarks?.getTree) {
      chrome.bookmarks.getTree((tree: any) => {
        if (alive && tree && tree[0]) {
          availableFolders.value = optionsService.collectBookmarkFolders(tree[0]);
        }
      });
    }
  } catch {
    if (alive) {
      settingsReady.value = false;
      notify("设置读取失败或初始化异常，草稿保留，暂不允许保存；可点击重读设置再核对。", true);
    }
  } finally {
    settingsLoading.value = false;
  }
}

function handleWindowFocusShortcuts() {
  void refreshBrowserShortcuts(false);
}

onMounted(() => {
  if (typeof document !== "undefined") {
    activeThemeId.value = normalizeSystemTheme(document.documentElement.dataset.theme || localStorage.getItem("theme"));
  }
  loadAll();
  window.addEventListener("keydown", handleGlobalKeyDown, true);
  window.addEventListener('focus', handleWindowFocusShortcuts);
  void refreshBrowserShortcuts(false);
});

onUnmounted(() => {
  cancelShortcutRecording();
  stopSettingsDrag();
  alive = false;
  window.removeEventListener("keydown", handleGlobalKeyDown, true);
  window.removeEventListener('focus', handleWindowFocusShortcuts);
  if (saveTimer) clearTimeout(saveTimer);
  for (const url of Object.values(wallpaperPreviewMap)) URL.revokeObjectURL(url);
});
</script>
