<template>
  <div
    class="vue-sticker-board-wrapper"
    tabindex="-1"
    @keydown="onExplorerKeyDown"
    @click="closeTopMenus"
  >
    <section class="win11-explorer" id="card-stickers" v-show="active()">
      <!-- 1. Windows 11 风格顶部命令栏（嵌入资料库时投送到统一全宽 Row 3 槽位） -->
      <Teleport :to="props.cmdBarTarget || 'body'" :disabled="!props.cmdBarTarget">
      <header v-show="!props.cmdBarTarget || active()" class="win-cmd-bar" @click.stop>
        <div class="win-cmd-group">
          <!-- + 新建 ▾ -->
          <div class="win-cmd-dropdown-wrap">
            <button
              type="button"
              class="win-cmd-btn win-cmd-primary"
              :disabled="!state.hasFolder || busy"
              @click="toggleTopMenu('new')"
            >
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
                <circle cx="8" cy="8" r="6.25" />
                <path d="M8 5v6M5 8h6" stroke-linecap="round" />
              </svg>
              <span>新建</span>
              <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'new'" class="win-popover-menu">
              <button type="button" class="win-popover-item" @click="startCreateFolderFromBar">
                <span class="win-folder-mini" aria-hidden="true">📁</span>
                <span>文件夹</span>
              </button>
              <button type="button" class="win-popover-item" @click="triggerPickFilesFromBar">
                <span class="win-folder-mini" aria-hidden="true">🖼</span>
                <span>导入图片…</span>
              </button>
            </div>
          </div>

          <span class="win-cmd-sep" aria-hidden="true" />

          <!-- 剪切/移动到文件夹 -->
          <div class="win-cmd-dropdown-wrap">
            <button
              type="button"
              class="win-cmd-icon-btn"
              title="移动到文件夹"
              aria-label="移动到文件夹"
              :disabled="!selectedItem || busy"
              @click="toggleTopMenu('move')"
            >
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <circle cx="4.5" cy="11.5" r="2" />
                <circle cx="11.5" cy="11.5" r="2" />
                <path d="M5.7 9.9 11 3M10.3 9.9 5 3" stroke-linecap="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'move' && selectedItem" class="win-popover-menu win-popover-scroll">
              <div class="win-popover-title">移动到文件夹</div>
              <button
                v-for="folder in moveTargetFolders"
                :key="folder.path || '__root__'"
                type="button"
                class="win-popover-item"
                :style="{ paddingLeft: `${10 + Math.min(folder.depth, 4) * 12}px` }"
                @click="moveSelectedToFolder(folder.path)"
              >
                <span>📁</span>
                <span class="win-popover-label">{{ folder.path ? folder.name : '个人文件夹（根目录）' }}</span>
              </button>
            </div>
          </div>

          <!-- 复制图片 -->
          <button
            type="button"
            class="win-cmd-icon-btn"
            :title="copiedId && selectedItem?.id === copiedId ? '已复制图片' : '复制图片'"
            aria-label="复制图片"
            :disabled="!selectedItem || copying || busy"
            @click="selectedItem && onCopyItem(selectedItem)"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
              <rect x="5.5" y="5.5" width="7.5" height="8" rx="1.2" />
              <path d="M10.5 5.5V3.7A1.2 1.2 0 0 0 9.3 2.5H3.7A1.2 1.2 0 0 0 2.5 3.7v6.6a1.2 1.2 0 0 0 1.2 1.2h1.8" />
            </svg>
          </button>

          <!-- 重命名 (Windows 11 |A| 风格) -->
          <button
            type="button"
            class="win-cmd-icon-btn"
            title="重命名 (F2)"
            aria-label="重命名"
            :disabled="!canRenameSelected || busy"
            @click="renameSelectedFromBar"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
              <path d="M9.5 2.5h2M9.5 13.5h2M10.5 2.5v11" stroke-linecap="round" />
              <rect x="2" y="4.5" width="6.5" height="7" rx="1" />
              <path d="M12.5 4.5H14a.8.8 0 0 1 .8.8v5.4a.8.8 0 0 1-.8.8h-1.5" stroke-linecap="round" />
            </svg>
          </button>

          <!-- 查看大图 -->
          <button
            type="button"
            class="win-cmd-icon-btn"
            title="查看大图"
            aria-label="查看大图"
            :disabled="!selectedItem || busy"
            @click="selectedItem && openPreviewForItem(selectedItem)"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
              <path d="M1.8 8s2.3-4.2 6.2-4.2S14.2 8 14.2 8s-2.3 4.2-6.2 4.2S1.8 8 1.8 8Z" />
              <circle cx="8" cy="8" r="1.9" />
            </svg>
          </button>

          <!-- 删除（内联确认弹层，无原生 confirm） -->
          <div class="win-cmd-dropdown-wrap">
            <button
              type="button"
              class="win-cmd-icon-btn win-cmd-danger"
              title="删除"
              aria-label="删除"
              :disabled="!canDeleteSelected || busy"
              @click="toggleTopMenu('delete')"
            >
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'delete' && canDeleteSelected" class="win-popover-menu win-confirm-popover">
              <p class="win-confirm-text">
                确定删除「{{ selectedItem ? selectedItem.file : selectedFolder?.name }}」？
              </p>
              <p v-if="selectedFolder" class="win-confirm-sub">
                文件夹内的图片将移至上一级或默认文件夹，不会丢失。
              </p>
              <div class="win-confirm-actions">
                <button type="button" class="win-confirm-btn danger" @click="confirmDeleteSelected">确认删除</button>
                <button type="button" class="win-confirm-btn" @click="closeTopMenus">取消</button>
              </div>
            </div>
          </div>

          <span class="win-cmd-sep" aria-hidden="true" />

          <!-- ⇅ 排序 ▾ -->
          <div class="win-cmd-dropdown-wrap">
            <button type="button" class="win-cmd-btn" @click="toggleTopMenu('sort')">
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <path d="M5 3v10M5 13l-2-2M5 13l2-2M11 13V3M11 3 9 5M11 3l2 2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>排序</span>
              <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'sort'" class="win-popover-menu">
              <button
                v-for="opt in sortOptions"
                :key="opt.key"
                type="button"
                class="win-popover-item"
                :class="{ active: sortKey === opt.key }"
                @click="setSortKey(opt.key)"
              >
                <span class="win-radio-dot">{{ sortKey === opt.key ? '●' : '' }}</span>
                <span>{{ opt.label }}</span>
              </button>
              <div class="win-popover-sep" />
              <button type="button" class="win-popover-item" :class="{ active: sortDir === 'asc' }" @click="setSortDir('asc')">
                <span class="win-radio-dot">{{ sortDir === 'asc' ? '●' : '' }}</span>
                <span>递增</span>
              </button>
              <button type="button" class="win-popover-item" :class="{ active: sortDir === 'desc' }" @click="setSortDir('desc')">
                <span class="win-radio-dot">{{ sortDir === 'desc' ? '●' : '' }}</span>
                <span>递减</span>
              </button>
            </div>
          </div>

          <!-- ☰ 查看 ▾ -->
          <div class="win-cmd-dropdown-wrap">
            <button type="button" class="win-cmd-btn" @click="toggleTopMenu('view')">
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke-linecap="round" />
              </svg>
              <span>查看</span>
              <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'view'" class="win-popover-menu">
              <button type="button" class="win-popover-item" :class="{ active: viewMode === 'details' }" @click="setViewMode('details')">
                <span class="win-radio-dot">{{ viewMode === 'details' ? '●' : '' }}</span>
                <span>详细信息</span>
              </button>
              <button type="button" class="win-popover-item" :class="{ active: viewMode === 'large' }" @click="setViewMode('large')">
                <span class="win-radio-dot">{{ viewMode === 'large' ? '●' : '' }}</span>
                <span>大图标</span>
              </button>
              <button type="button" class="win-popover-item" :class="{ active: viewMode === 'medium' }" @click="setViewMode('medium')">
                <span class="win-radio-dot">{{ viewMode === 'medium' ? '●' : '' }}</span>
                <span>中图标</span>
              </button>
            </div>
          </div>

          <!-- ··· 更多 -->
          <div class="win-cmd-dropdown-wrap">
            <button type="button" class="win-cmd-icon-btn" title="更多操作" aria-label="更多操作" @click="toggleTopMenu('more')">
              <svg class="win-ico" viewBox="0 0 16 16" fill="currentColor">
                <circle cx="3.5" cy="8" r="1.2" />
                <circle cx="8" cy="8" r="1.2" />
                <circle cx="12.5" cy="8" r="1.2" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'more'" class="win-popover-menu">
              <button type="button" class="win-popover-item" @click="refreshFromBar">
                <span>🔄</span>
                <span>刷新</span>
              </button>
              <button type="button" class="win-popover-item" @click="triggerPickFilesFromBar">
                <span>🖼</span>
                <span>导入本地图片…</span>
              </button>
              <button type="button" class="win-popover-item" @click="chooseRootFromBar">
                <span>📂</span>
                <span>{{ state.storageKind === 'directory' ? '更换/重新授权本地目录' : '挂载本地文件夹…' }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 右侧：返回上一级 + 面包屑 + 搜索框（独立模式显示；嵌入资料库时由统一 Row 2 地址栏接管） -->
        <div v-if="!props.hideNavPane" class="win-cmd-right">
          <button
            v-if="state.parentPath !== null || props.hideNavPane"
            type="button"
            class="win-cmd-icon-btn"
            title="返回上一级 (Alt+↑)"
            @click="state.parentPath !== null ? onNavigateToPath(state.parentPath) : emit('navigate-root')"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M8 13V3.5M4.5 7 8 3.5 11.5 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <nav class="win-address-crumbs" aria-label="文件夹路径">
            <template v-if="props.hideNavPane">
              <button type="button" class="win-crumb-btn" title="返回个人文件夹" @click="emit('navigate-root')">个人文件夹</button>
              <span class="win-crumb-sep">›</span>
            </template>
            <template v-for="(crumb, idx) in explorerBreadcrumbs" :key="crumb.path || '__root__'">
              <span v-if="idx > 0" class="win-crumb-sep">›</span>
              <button
                type="button"
                class="win-crumb-btn"
                :class="{ current: idx === explorerBreadcrumbs.length - 1 }"
                :title="crumb.name"
                @click="onNavigateToPath(crumb.path)"
              >{{ idx === 0 ? (props.hideNavPane ? '图片' : '个人文件夹') : crumb.name }}</button>
            </template>
          </nav>
          <div class="win-search-box">
            <svg class="win-search-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="7" cy="7" r="4.5" />
              <path d="m10.5 10.5 3 3" stroke-linecap="round" />
            </svg>
            <input
              v-model="explorerSearch"
              type="search"
              class="win-search-input"
              placeholder="搜索当前文件夹"
              aria-label="搜索当前文件夹"
              @keydown.stop
            />
          </div>
        </div>
      </header>
      </Teleport>

      <!-- 2. 左右分栏主区域（左侧导航树 + 右侧详细信息/图标视图） -->
      <div class="win-explorer-body sticker-layout" :class="{ 'is-narrow-layout': isNarrow, 'is-nav-hidden': props.hideNavPane }">
        <!-- 左侧导航栏 -->
        <aside v-if="!props.hideNavPane" class="win-nav-pane sticker-sidebar" aria-label="文件夹导航">
          <div class="win-nav-list sticker-packs" ref="folderList">
            <!-- 个人文件夹（根目录 / 全部文件） -->
            <button
              type="button"
              class="win-nav-item win-nav-root"
              :class="{ active: state.activePath === '', 'is-drop-target': dragOverFolderPath === '__root__' }"
              @click="onNavigateToPath('')"
              @dragover.prevent="state.storageKind === 'directory' && onFolderDragOver('__root__', $event)"
              @dragleave="onFolderDragLeave('__root__')"
              @drop.prevent="state.storageKind === 'directory' ? onDropFileToFolder('', $event) : undefined"
            >
              <svg class="win-nav-folder-ico is-home" viewBox="0 0 20 20" fill="none">
                <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#c89228" stroke-width="1.4" fill="rgba(234, 179, 8, 0.14)" />
              </svg>
              <span class="win-nav-label">个人文件夹</span>
              <span class="win-nav-count">{{ totalStickersCount }}</span>
            </button>

            <div class="win-nav-divider" />

            <!-- 各文件夹项 -->
            <button
              v-for="folder in navFolderItems"
              :key="folder.path"
              type="button"
              class="win-nav-item"
              :class="{
                active: state.activePath === folder.path,
                'is-drop-target': dragOverFolderPath === folder.path
              }"
              :style="{ paddingLeft: `${12 + Math.max(0, folder.depth - 1) * 14}px` }"
              :title="folder.path"
              @click="onNavigateToPath(folder.path)"
              @contextmenu.prevent.stop="openExplorerFolderMenu({ name: folder.name, path: folder.path, count: folder.itemCount }, $event)"
              @dragover.prevent="onFolderDragOver(folder.path, $event)"
              @dragleave="onFolderDragLeave(folder.path)"
              @drop.prevent="onDropFileToFolder(folder.path, $event)"
            >
              <svg class="win-nav-folder-ico" viewBox="0 0 20 20" fill="none">
                <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#0284c7" stroke-width="1.35" fill="rgba(2, 132, 199, 0.1)" />
              </svg>
              <span class="win-nav-label">{{ folder.name }}</span>
              <span class="win-nav-count">{{ folder.itemCount }}</span>
            </button>
          </div>
        </aside>

        <!-- 右侧文件列表主区 -->
        <main
          id="sticker-items"
          class="win-main-pane sticker-main-pane"
          :class="{ 'is-external-dragging': isExternalDragOver }"
          @click="clearSelection"
          @dragover.prevent="onMainDragOver"
          @dragleave="onMainDragLeave"
          @drop.prevent="onDrop"
        >
          <!-- 本地图库未授权提示 -->
          <div v-if="state.needsReadPermission" class="win-empty-state">
            <div class="win-empty-icon">🔒</div>
            <p class="win-empty-title">本地图库目录需要重新授权</p>
            <p class="win-empty-sub">{{ state.emptyText }}</p>
            <button type="button" class="win-empty-action" @click.stop="dispatch('choose-folder')">立即授权目录</button>
          </div>

          <!-- 视图 A：详细信息（Windows 11 默认列表视图） -->
          <div v-else-if="viewMode === 'details'" class="win-details-view">
            <!-- 表头 -->
            <div class="win-details-head" role="row">
              <button type="button" class="win-col-head win-col-name" @click.stop="onClickColumnSort('name')">
                <span>名称</span>
                <span v-if="sortKey === 'name'" class="win-sort-arrow">{{ sortDir === 'asc' ? '∧' : '∨' }}</span>
              </button>
              <button type="button" class="win-col-head win-col-date" @click.stop="onClickColumnSort('date')">
                <span>修改日期</span>
                <span v-if="sortKey === 'date'" class="win-sort-arrow">{{ sortDir === 'asc' ? '∧' : '∨' }}</span>
              </button>
              <button type="button" class="win-col-head win-col-type" @click.stop="onClickColumnSort('type')">
                <span>类型</span>
                <span v-if="sortKey === 'type'" class="win-sort-arrow">{{ sortDir === 'asc' ? '∧' : '∨' }}</span>
              </button>
              <button type="button" class="win-col-head win-col-size" @click.stop="onClickColumnSort('size')">
                <span>大小</span>
                <span v-if="sortKey === 'size'" class="win-sort-arrow">{{ sortDir === 'asc' ? '∧' : '∨' }}</span>
              </button>
            </div>

            <!-- 行内新建文件夹输入行 -->
            <div v-if="showInlineCreate" class="win-details-row win-new-folder-row" @click.stop>
              <div class="win-cell-name">
                <svg class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                  <path d="M3 6.5A2 2 0 0 1 5 4.5h4.2l2 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.2" />
                </svg>
                <input
                  ref="inlineCreateInput"
                  v-model="inlineFolderName"
                  type="text"
                  class="win-inline-input"
                  placeholder="新建文件夹名称，按 Enter 确认"
                  maxlength="50"
                  @keydown.enter.prevent="submitInlineCreateFolder"
                  @keydown.esc.prevent="cancelInlineCreateFolder"
                  @keydown.stop
                />
                <button type="button" class="win-inline-btn primary" :disabled="!inlineFolderName.trim() || busy" @click="submitInlineCreateFolder">创建</button>
                <button type="button" class="win-inline-btn" @click="cancelInlineCreateFolder">取消</button>
              </div>
              <div class="win-cell-date">—</div>
              <div class="win-cell-type">文件夹</div>
              <div class="win-cell-size">—</div>
            </div>

            <!-- 子文件夹行 -->
            <div
              v-for="folder in sortedSubFolders"
              :key="`dir:${folder.path}`"
              class="win-details-row explorer-folder-tile"
              :class="{
                selected: selectedFolderPath === folder.path,
                'is-drop-target': dragOverFolderPath === folder.path
              }"
              role="row"
              @click.stop="selectFolderRow(folder)"
              @dblclick.stop="renamingFolderPath !== folder.path && onNavigateToPath(folder.path)"
              @contextmenu.prevent.stop="selectFolderRow(folder); openExplorerFolderMenu(folder, $event)"
              @dragover.prevent="onFolderDragOver(folder.path, $event)"
              @dragleave="onFolderDragLeave(folder.path)"
              @drop.prevent="onDropFileToFolder(folder.path, $event)"
            >
              <div class="win-cell-name">
                <svg class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                  <path d="M3 6.5A2 2 0 0 1 5 4.5h4.2l2 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.2" />
                </svg>
                <input
                  v-if="renamingFolderPath === folder.path"
                  ref="folderRenameInputRef"
                  v-model="renamingFolderDraft"
                  type="text"
                  class="win-inline-input"
                  maxlength="50"
                  @click.stop
                  @dblclick.stop
                  @keydown.enter.prevent="commitInlineFolderRename(folder)"
                  @keydown.esc.prevent="cancelInlineFolderRename"
                  @keydown.stop
                  @blur="commitInlineFolderRename(folder)"
                />
                <span v-else class="win-name-text" :title="folder.name">{{ folder.name }}</span>
              </div>
              <div class="win-cell-date">—</div>
              <div class="win-cell-type">文件夹</div>
              <div class="win-cell-size">{{ folder.count }} 项</div>
            </div>

            <!-- 图片文件行 -->
            <div
              v-for="item in sortedItems"
              :key="item.id"
              class="win-details-row sticker-item"
              :class="{ selected: selectedItemId === item.id }"
              role="row"
              draggable="true"
              @click.stop="selectFileRow(item)"
              @dblclick.stop="renamingItemId !== item.id && openPreviewForItem(item)"
              @contextmenu.prevent.stop="selectFileRow(item); openItemContextMenu(item, $event)"
              @dragstart="onFileDragStart(item, $event)"
              @dragend="onFileDragEnd"
            >
              <div class="win-cell-name">
                <div class="win-row-thumb-wrap">
                  <img v-if="item.url" class="win-row-thumb" :src="item.url" :alt="item.file" loading="lazy" />
                  <span v-else class="win-row-thumb-placeholder">🖼</span>
                </div>
                <input
                  v-if="renamingItemId === item.id"
                  ref="renameInputRef"
                  v-model="renamingDraft"
                  type="text"
                  class="win-inline-input"
                  maxlength="120"
                  @click.stop
                  @dblclick.stop
                  @keydown.enter.prevent="commitInlineRename(item)"
                  @keydown.esc.prevent="cancelInlineRename"
                  @keydown.stop
                  @blur="commitInlineRename(item)"
                />
                <span v-else class="win-name-text" :title="item.file">{{ item.file }}</span>
                <span v-if="copiedId === item.id" class="win-copied-pill">已复制</span>
              </div>
              <div class="win-cell-date">{{ formatModifiedDate(item.modified) }}</div>
              <div class="win-cell-type">{{ getFileTypeLabel(item) }}</div>
              <div class="win-cell-size">{{ item.sizeText || '—' }}</div>
            </div>

            <!-- 空状态 -->
            <div v-if="!state.loading && sortedSubFolders.length === 0 && sortedItems.length === 0 && !showInlineCreate" class="win-empty-state">
              <div class="win-empty-icon">📁</div>
              <p class="win-empty-title">{{ explorerSearch ? '没有匹配的文件或文件夹' : '此文件夹为空' }}</p>
              <p class="win-empty-sub">{{ explorerSearch ? '请尝试更换关键词' : '点击左上角「+ 新建」创建文件夹，或直接拖入图片' }}</p>
            </div>
          </div>

          <!-- 视图 B/C：大图标 / 中图标 网格视图 -->
          <div v-else class="win-icon-view" :class="`is-${viewMode}-icons`">
            <!-- 行内新建文件夹条 -->
            <div v-if="showInlineCreate" class="win-grid-create-bar" @click.stop>
              <span>📁</span>
              <input
                ref="inlineCreateInput"
                v-model="inlineFolderName"
                type="text"
                class="win-inline-input"
                placeholder="输入新建文件夹名称，按 Enter 确认"
                maxlength="50"
                @keydown.enter.prevent="submitInlineCreateFolder"
                @keydown.esc.prevent="cancelInlineCreateFolder"
                @keydown.stop
              />
              <button type="button" class="win-inline-btn primary" :disabled="!inlineFolderName.trim() || busy" @click="submitInlineCreateFolder">创建</button>
              <button type="button" class="win-inline-btn" @click="cancelInlineCreateFolder">取消</button>
            </div>

            <div class="win-icon-grid">
              <!-- 文件夹磁贴 -->
              <div
                v-for="folder in sortedSubFolders"
                :key="`gdir:${folder.path}`"
                class="win-icon-tile explorer-folder-tile"
                :class="{
                  selected: selectedFolderPath === folder.path,
                  'is-drop-target': dragOverFolderPath === folder.path
                }"
                @click.stop="selectFolderRow(folder)"
                @dblclick.stop="renamingFolderPath !== folder.path && onNavigateToPath(folder.path)"
                @contextmenu.prevent.stop="selectFolderRow(folder); openExplorerFolderMenu(folder, $event)"
                @dragover.prevent="onFolderDragOver(folder.path, $event)"
                @dragleave="onFolderDragLeave(folder.path)"
                @drop.prevent="onDropFileToFolder(folder.path, $event)"
              >
                <div class="win-tile-thumb is-folder">
                  <svg class="win-tile-folder-svg" viewBox="0 0 48 48" fill="none">
                    <path d="M5 13a4 4 0 0 1 4-4h9.2l4 4H39a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V13Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.8" />
                  </svg>
                </div>
                <input
                  v-if="renamingFolderPath === folder.path"
                  ref="folderRenameInputRef"
                  v-model="renamingFolderDraft"
                  type="text"
                  class="win-inline-input win-tile-input"
                  maxlength="50"
                  @click.stop
                  @dblclick.stop
                  @keydown.enter.prevent="commitInlineFolderRename(folder)"
                  @keydown.esc.prevent="cancelInlineFolderRename"
                  @keydown.stop
                  @blur="commitInlineFolderRename(folder)"
                />
                <div v-else class="win-tile-label" :title="folder.name">{{ folder.name }}</div>
              </div>

              <!-- 图片文件磁贴 -->
              <div
                v-for="item in sortedItems"
                :key="`gfile:${item.id}`"
                class="win-icon-tile sticker-item"
                :class="{ selected: selectedItemId === item.id }"
                draggable="true"
                @click.stop="selectFileRow(item)"
                @dblclick.stop="renamingItemId !== item.id && openPreviewForItem(item)"
                @contextmenu.prevent.stop="selectFileRow(item); openItemContextMenu(item, $event)"
                @dragstart="onFileDragStart(item, $event)"
                @dragend="onFileDragEnd"
              >
                <div class="win-tile-thumb">
                  <img v-if="item.url" :src="item.url" :alt="item.file" loading="lazy" />
                  <span v-else class="win-row-thumb-placeholder">🖼</span>
                  <span v-if="copiedId === item.id" class="win-tile-copied">已复制</span>
                </div>
                <input
                  v-if="renamingItemId === item.id"
                  ref="renameInputRef"
                  v-model="renamingDraft"
                  type="text"
                  class="win-inline-input win-tile-input"
                  maxlength="120"
                  @click.stop
                  @dblclick.stop
                  @keydown.enter.prevent="commitInlineRename(item)"
                  @keydown.esc.prevent="cancelInlineRename"
                  @keydown.stop
                  @blur="commitInlineRename(item)"
                />
                <div v-else class="win-tile-label" :title="item.file">{{ item.file }}</div>
              </div>
            </div>

            <div v-if="!state.loading && sortedSubFolders.length === 0 && sortedItems.length === 0 && !showInlineCreate" class="win-empty-state">
              <div class="win-empty-icon">📁</div>
              <p class="win-empty-title">{{ explorerSearch ? '没有匹配的文件或文件夹' : '此文件夹为空' }}</p>
              <p class="win-empty-sub">{{ explorerSearch ? '请尝试更换关键词' : '点击左上角「+ 新建」创建文件夹，或直接拖入图片' }}</p>
            </div>
          </div>

          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            multiple
            hidden
            @change="onFilesChanged"
          />
        </main>
      </div>

      <!-- 3. 底部状态栏（项目计数 + 分页 + 快捷视图切换） -->
      <footer class="win-status-bar">
        <div class="win-status-left">
          <span>{{ totalVisibleItemsCount }} 个项目</span>
          <template v-if="selectedItem">
            <span class="win-status-sep">|</span>
            <span>已选择 1 个项目（{{ selectedItem.sizeText || '—' }}）</span>
          </template>
          <template v-else-if="selectedFolder">
            <span class="win-status-sep">|</span>
            <span>已选择文件夹「{{ selectedFolder.name }}」</span>
          </template>
          <span v-if="notice" class="win-status-notice" :class="{ bad: noticeBad }">{{ notice }}</span>
        </div>

        <div class="win-status-right">
          <div v-if="state.totalPages > 1" class="win-pager">
            <button type="button" class="win-pager-btn" :disabled="state.currentPage <= 1 || busy" @click="onPrevPage">‹</button>
            <span class="win-pager-info">{{ state.currentPage }} / {{ state.totalPages }}</span>
            <button type="button" class="win-pager-btn" :disabled="state.currentPage >= state.totalPages || busy" @click="onNextPage">›</button>
          </div>
          <div class="win-quick-views" role="group" aria-label="视图切换">
            <button
              type="button"
              class="win-qv-btn"
              :class="{ active: viewMode === 'details' }"
              title="详细信息"
              @click="setViewMode('details')"
            >☰</button>
            <button
              type="button"
              class="win-qv-btn"
              :class="{ active: viewMode !== 'details' }"
              title="大图标"
              @click="setViewMode('large')"
            >⊞</button>
          </div>
        </div>
      </footer>

      <!-- 文件右键菜单 -->
      <div
        v-if="contextMenu.visible && contextMenu.item"
        ref="itemMenuRef"
        class="win-context-menu"
        :style="itemMenuStyle"
        @click.stop
        @contextmenu.prevent.stop
      >
        <button type="button" class="win-ctx-item" @click="handleMenuView">
          <span>🔍</span><span>查看大图</span>
        </button>
        <button type="button" class="win-ctx-item" @click="handleMenuCopy">
          <span>📋</span><span>复制图片</span>
        </button>
        <button type="button" class="win-ctx-item" @click="handleMenuRename">
          <span>✏️</span><span>重命名</span>
        </button>
        <div class="win-popover-sep" />
        <div class="win-ctx-move-box">
          <label class="win-ctx-move-label">移动到文件夹</label>
          <select v-model="classificationTarget" class="win-ctx-select" @change="handleMenuClassify">
            <option value="__choose__">选择目标文件夹…</option>
            <option
              v-for="folder in moveTargetFolders"
              :key="folder.path || '__root__'"
              :value="folder.path"
            >
              {{ `${'　'.repeat(Math.min(folder.depth, 4))}${folder.path ? folder.name : '个人文件夹（根目录）'}` }}
            </option>
          </select>
        </div>
        <div class="win-popover-sep" />
        <button
          type="button"
          class="win-ctx-item danger"
          @click="handleMenuDelete($event)"
        >
          <span>🗑</span>
          <span>{{ contextMenu.isConfirmingDelete ? '再次点击确认删除' : '删除' }}</span>
        </button>
      </div>

      <!-- 文件夹右键菜单 -->
      <div
        v-if="explorerFolderMenu.visible && explorerFolderMenu.folder"
        ref="folderMenuRef"
        class="win-context-menu"
        :style="folderMenuStyle"
        @click.stop
        @contextmenu.prevent.stop
      >
        <template v-if="explorerFolderMenu.mode === 'menu'">
          <button type="button" class="win-ctx-item" @click="openExplorerMenuFolder">
            <span>📂</span><span>打开</span>
          </button>
          <button type="button" class="win-ctx-item" @click="createSubFolderFromMenu">
            <span>📁</span><span>在此新建子文件夹</span>
          </button>
          <button
            v-if="!isExplorerFolderProtected"
            type="button"
            class="win-ctx-item"
            @click="startExplorerFolderRename"
          >
            <span>✏️</span><span>重命名文件夹</span>
          </button>
          <button
            v-if="!isExplorerFolderProtected"
            type="button"
            class="win-ctx-item danger"
            @click="explorerFolderMenu.mode = 'delete'"
          >
            <span>🗑</span><span>删除文件夹</span>
          </button>
        </template>
        <template v-else-if="explorerFolderMenu.mode === 'rename'">
          <div class="win-ctx-form">
            <div class="win-ctx-form-title">重命名文件夹</div>
            <input
              ref="explorerFolderInput"
              v-model="explorerFolderMenu.draft"
              type="text"
              class="win-inline-input"
              maxlength="50"
              @keydown.enter.prevent="submitExplorerFolderMenu"
              @keydown.esc.prevent="closeExplorerFolderMenu"
              @keydown.stop
            />
            <p v-if="explorerFolderMenu.error" class="win-ctx-err">{{ explorerFolderMenu.error }}</p>
            <div class="win-confirm-actions">
              <button type="button" class="win-confirm-btn primary" @click="submitExplorerFolderMenu">保存</button>
              <button type="button" class="win-confirm-btn" @click="closeExplorerFolderMenu">取消</button>
            </div>
          </div>
        </template>
        <template v-else>
          <div class="win-ctx-form">
            <div class="win-ctx-form-title">删除「{{ explorerFolderMenu.folder.name }}」？</div>
            <p class="win-confirm-sub">下属图片将自动移至上一级或默认文件夹。</p>
            <p v-if="explorerFolderMenu.error" class="win-ctx-err">{{ explorerFolderMenu.error }}</p>
            <div class="win-confirm-actions">
              <button type="button" class="win-confirm-btn danger" @click="submitExplorerFolderMenu">确认删除</button>
              <button type="button" class="win-confirm-btn" @click="closeExplorerFolderMenu">取消</button>
            </div>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, computed, watch, reactive, ref, nextTick } from "vue";
import { stickersService as sharedService, StickersService } from "../services/stickers.service";
import {
  stickerBoardController as sharedController,
  createStickerBoardController,
  type StickerCardItem,
  type StickerSubFolderCard,
  type StickerBoardAction
} from "./sticker-board-store";
import { stickersModuleState, withStickersWrite, onStickersPause } from "./module-state";
import { useContextMenu } from "../sdk/interactions";
import { images, type ImagePreviewHandle } from "../sdk/images";

const props = withDefaults(defineProps<{
  dockOwned?: boolean;
  active?: boolean;
  hideNavPane?: boolean;
  externalPath?: string | null;
  externalSearch?: string;
  refreshSignal?: number;
  cmdBarTarget?: HTMLElement | null;
}>(), { dockOwned: false, active: true, hideNavPane: false, externalPath: null, externalSearch: undefined, refreshSignal: 0, cmdBarTarget: null });
const emit = defineEmits<{
  (e: "folders-change", folders: Array<{ name: string; path: string; depth: number; itemCount: number }>): void;
  (e: "path-change", path: string): void;
  (e: "total-change", count: number): void;
  (e: "navigate-root"): void;
}>();
const pageVisible = ref(!document.hidden);
let disposed = false, epoch = 0;
function active() { return !disposed && props.active && pageVisible.value; }
function mutation<T>(operation: () => Promise<T>): Promise<T> { return withStickersWrite(operation); }
const controller = props.dockOwned ? createStickerBoardController() : sharedController;
const service = props.dockOwned ? new StickersService(controller, active, mutation, 120) : sharedService;
const state = controller.state;

const folderSaving = ref(false);
const busy = computed(() => folderSaving.value || stickersModuleState.pendingWrites > 0);
const explorerSearch = ref("");

// 视图模式：默认 Windows 11 详细信息 (details)
type ExplorerViewMode = "details" | "large" | "medium";
function readInitialViewMode(): ExplorerViewMode {
  try {
    const saved = localStorage.getItem("lw_sticker_explorer_view");
    if (saved === "details" || saved === "large" || saved === "medium") return saved;
  } catch {}
  return "details";
}
const viewMode = ref<ExplorerViewMode>(readInitialViewMode());
function setViewMode(mode: ExplorerViewMode) {
  viewMode.value = mode;
  closeTopMenus();
  try { localStorage.setItem("lw_sticker_explorer_view", mode); } catch {}
}

// 排序控制
type SortKey = "name" | "date" | "type" | "size";
const sortOptions: Array<{ key: SortKey; label: string }> = [
  { key: "name", label: "名称" },
  { key: "date", label: "修改日期" },
  { key: "type", label: "类型" },
  { key: "size", label: "大小" }
];
const sortKey = ref<SortKey>("name");
const sortDir = ref<"asc" | "desc">("asc");
function setSortKey(key: SortKey) { sortKey.value = key; closeTopMenus(); }
function setSortDir(dir: "asc" | "desc") { sortDir.value = dir; closeTopMenus(); }
function onClickColumnSort(key: SortKey) {
  if (sortKey.value === key) sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  else { sortKey.value = key; sortDir.value = key === "date" || key === "size" ? "desc" : "asc"; }
}

// 顶部下拉菜单控制
type TopMenuId = "new" | "move" | "delete" | "sort" | "view" | "more" | null;
const openTopMenu = ref<TopMenuId>(null);
function toggleTopMenu(id: Exclude<TopMenuId, null>) {
  openTopMenu.value = openTopMenu.value === id ? null : id;
}
function closeTopMenus() {
  openTopMenu.value = null;
}

// 选中态（文件或文件夹）
const selectedItemId = ref<string | null>(null);
const selectedFolderPath = ref<string | null>(null);
const selectedItem = computed(() => (selectedItemId.value ? state.items.find((i) => i.id === selectedItemId.value) || null : null));
const selectedFolder = computed(() => (selectedFolderPath.value ? (state.subFolders || []).find((f) => f.path === selectedFolderPath.value) || null : null));
const canRenameSelected = computed(() => {
  if (selectedItem.value) return true;
  if (selectedFolder.value) {
    return !(state.storageKind !== "directory" && selectedFolder.value.path === "默认");
  }
  return false;
});
const canDeleteSelected = computed(() => canRenameSelected.value);

function selectFileRow(item: StickerCardItem) {
  selectedItemId.value = item.id;
  selectedFolderPath.value = null;
  closeTopMenus();
}
function selectFolderRow(folder: StickerSubFolderCard) {
  selectedFolderPath.value = folder.path;
  selectedItemId.value = null;
  closeTopMenus();
}
function clearSelection() {
  selectedItemId.value = null;
  selectedFolderPath.value = null;
  closeTopMenus();
}

// 格式化类型与修改日期
function getFileTypeLabel(item: StickerCardItem): string {
  const name = (item.file || "").toLowerCase();
  const mime = (item.mimeType || "").toLowerCase();
  if (mime.includes("jpeg") || /\.(jpe?g)$/.test(name)) return "JPEG 图像";
  if (mime.includes("png") || name.endsWith(".png")) return "PNG 图像";
  if (mime.includes("gif") || name.endsWith(".gif")) return "GIF 动图";
  if (mime.includes("webp") || name.endsWith(".webp")) return "WebP 图像";
  if (mime.includes("bmp") || name.endsWith(".bmp")) return "BMP 图像";
  if (mime.includes("avif") || name.endsWith(".avif")) return "AVIF 图像";
  return "图像文件";
}

function formatModifiedDate(ts?: number): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}/${m}/${day} ${hh}:${mm}`;
}

const explorerBreadcrumbs = computed(() => {
  if (state.breadcrumbs && state.breadcrumbs.length > 0) return state.breadcrumbs;
  return [{ name: "个人文件夹", path: "" }];
});

const navFolderItems = computed(() => (state.folders || []).filter((f) => f.path !== ""));

const sortedSubFolders = computed(() => {
  if (state.currentPage > 1) return [];
  const q = explorerSearch.value.trim().toLowerCase();
  const list = [...(state.subFolders || [])].filter((f) => !q || f.name.toLowerCase().includes(q));
  const mul = sortDir.value === "asc" ? 1 : -1;
  list.sort((a, b) => {
    if (sortKey.value === "size") return (a.count - b.count) * mul;
    return a.name.localeCompare(b.name, "zh-CN") * mul;
  });
  return list;
});

const sortedItems = computed(() => {
  const q = explorerSearch.value.trim().toLowerCase();
  const list = [...(state.items || [])].filter(
    (item) => !q || item.file.toLowerCase().includes(q) || (item.folderName && item.folderName.toLowerCase().includes(q))
  );
  const mul = sortDir.value === "asc" ? 1 : -1;
  list.sort((a, b) => {
    if (sortKey.value === "date") return ((a.modified || 0) - (b.modified || 0)) * mul;
    if (sortKey.value === "size") return ((a.size || 0) - (b.size || 0)) * mul;
    if (sortKey.value === "type") return getFileTypeLabel(a).localeCompare(getFileTypeLabel(b), "zh-CN") * mul;
    return a.file.localeCompare(b.file, "zh-CN") * mul;
  });
  return list;
});

const totalVisibleItemsCount = computed(() => sortedSubFolders.value.length + sortedItems.value.length);

const moveTargetFolders = computed(() => {
  if (state.storageKind === "indexeddb") {
    return (state.folders || []).filter((f) => f.path !== "");
  }
  return state.folders || [];
});

// 行内新建文件夹
const showInlineCreate = ref(false);
const inlineFolderName = ref("");
const inlineCreateParentPath = ref<string | null>(null);
const inlineCreateInput = ref<HTMLInputElement | null>(null);

async function openInlineCreateFolder(parentPath?: string) {
  closeTopMenus();
  inlineCreateParentPath.value = typeof parentPath === "string" ? parentPath : state.activePath;
  showInlineCreate.value = true;
  inlineFolderName.value = "";
  await nextTick();
  inlineCreateInput.value?.focus();
}
function startCreateFolderFromBar() {
  void openInlineCreateFolder(state.activePath);
}
function triggerPickFilesFromBar() {
  closeTopMenus();
  void onPickFiles();
}
function refreshFromBar() {
  closeTopMenus();
  void dispatch("refresh");
}
function chooseRootFromBar() {
  closeTopMenus();
  void dispatch("choose-folder");
}
function cancelInlineCreateFolder() {
  showInlineCreate.value = false;
  inlineFolderName.value = "";
  inlineCreateParentPath.value = null;
}
async function submitInlineCreateFolder() {
  const name = inlineFolderName.value.trim();
  if (!name || !active() || busy.value) return;
  const parentPath = inlineCreateParentPath.value ?? state.activePath;
  try {
    await controller.dispatch("create-folder", { name, parentPath });
    if (!disposed) cancelInlineCreateFolder();
  } catch (err: any) {
    showNotice(err?.message || "新建文件夹失败，请检查名称是否重复或无效。", true);
  }
}

// 行内文件重命名
const renamingItemId = ref<string | null>(null);
const renamingDraft = ref("");
const renameInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);
let renamingSubmitting = false;

async function startInlineRename(item: StickerCardItem) {
  if (!active() || busy.value) return;
  closeContextMenu();
  closeTopMenus();
  cancelInlineFolderRename();
  renamingItemId.value = item.id;
  renamingDraft.value = item.file;
  await nextTick();
  const input = Array.isArray(renameInputRef.value) ? renameInputRef.value[0] : renameInputRef.value;
  if (input) {
    input.focus();
    const dotIdx = item.file.lastIndexOf(".");
    if (dotIdx > 0) input.setSelectionRange(0, dotIdx);
    else input.select();
  }
}
function cancelInlineRename() {
  renamingItemId.value = null;
  renamingDraft.value = "";
}
async function commitInlineRename(item: StickerCardItem) {
  if (renamingSubmitting || renamingItemId.value !== item.id) return;
  const nextName = renamingDraft.value.trim();
  cancelInlineRename();
  if (!nextName || nextName === item.file) return;
  renamingSubmitting = true;
  try {
    await dispatch("rename-item", { item, name: nextName });
  } finally {
    renamingSubmitting = false;
  }
}

// 行内文件夹重命名
const renamingFolderPath = ref<string | null>(null);
const renamingFolderDraft = ref("");
const folderRenameInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);
let folderRenameSubmitting = false;

async function startInlineFolderRename(folder: StickerSubFolderCard) {
  if (!active() || busy.value) return;
  if (state.storageKind !== "directory" && folder.path === "默认") return;
  closeExplorerFolderMenu();
  closeTopMenus();
  cancelInlineRename();
  renamingFolderPath.value = folder.path;
  renamingFolderDraft.value = folder.name;
  await nextTick();
  const input = Array.isArray(folderRenameInputRef.value) ? folderRenameInputRef.value[0] : folderRenameInputRef.value;
  if (input) {
    input.focus();
    input.select();
  }
}
function cancelInlineFolderRename() {
  renamingFolderPath.value = null;
  renamingFolderDraft.value = "";
}
async function commitInlineFolderRename(folder: StickerSubFolderCard) {
  if (folderRenameSubmitting || renamingFolderPath.value !== folder.path) return;
  const nextName = renamingFolderDraft.value.trim();
  cancelInlineFolderRename();
  if (!nextName || nextName === folder.name) return;
  folderRenameSubmitting = true;
  try {
    await renameFolder(folder.path, nextName);
  } catch (err: any) {
    showNotice(err?.message || "重命名文件夹失败", true);
  } finally {
    folderRenameSubmitting = false;
  }
}

// 顶部栏选中项快捷操作
function renameSelectedFromBar() {
  if (selectedItem.value) void startInlineRename(selectedItem.value);
  else if (selectedFolder.value) void startInlineFolderRename(selectedFolder.value);
}
async function moveSelectedToFolder(targetPath: string) {
  const item = selectedItem.value;
  closeTopMenus();
  if (!item || busy.value) return;
  await dispatch("assign-item", { item, path: targetPath });
  selectedItemId.value = null;
}
async function confirmDeleteSelected() {
  const item = selectedItem.value;
  const folder = selectedFolder.value;
  closeTopMenus();
  if (item) {
    selectedItemId.value = null;
    closePreviewModal();
    await dispatch("delete-item", item);
  } else if (folder) {
    selectedFolderPath.value = null;
    try {
      await deleteFolder(folder.path);
    } catch (err: any) {
      showNotice(err?.message || "删除文件夹失败", true);
    }
  }
}

// 快捷键：F2 重命名 / Enter 打开 / Alt+↑ 上一级 / Esc 取消
function onExplorerKeyDown(event: KeyboardEvent) {
  if (!active()) return;
  const tag = (event.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.key === "F2" && canRenameSelected.value) {
    event.preventDefault();
    renameSelectedFromBar();
  } else if (event.key === "Enter") {
    if (selectedFolder.value) {
      event.preventDefault();
      onNavigateToPath(selectedFolder.value.path);
    } else if (selectedItem.value) {
      event.preventDefault();
      void openPreviewForItem(selectedItem.value);
    }
  } else if (event.altKey && event.key === "ArrowUp") {
    if (state.parentPath !== null) {
      event.preventDefault();
      onNavigateToPath(state.parentPath);
    } else if (props.hideNavPane) {
      event.preventDefault();
      emit("navigate-root");
    }
  } else if (event.key === "Escape") {
    closeTopMenus();
    closeContextMenu();
    closeExplorerFolderMenu();
    closePreviewModal();
  }
}

// 拖拽文件到文件夹移动 + 外部拖入导入
const draggingFileItem = ref<StickerCardItem | null>(null);
const dragOverFolderPath = ref<string | null>(null);
const isExternalDragOver = ref(false);

function onFileDragStart(item: StickerCardItem, event: DragEvent) {
  draggingFileItem.value = item;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-lw-sticker-id", item.id);
  }
}
function onFileDragEnd() {
  draggingFileItem.value = null;
  dragOverFolderPath.value = null;
}
function onFolderDragOver(path: string, event: DragEvent) {
  if (!draggingFileItem.value) return;
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  dragOverFolderPath.value = path;
}
function onFolderDragLeave(path: string) {
  if (dragOverFolderPath.value === path) dragOverFolderPath.value = null;
}
async function onDropFileToFolder(targetPath: string, event: DragEvent) {
  const dragged = draggingFileItem.value;
  draggingFileItem.value = null;
  dragOverFolderPath.value = null;
  isExternalDragOver.value = false;
  if (!dragged) {
    await onDrop(event);
    return;
  }
  if (!active() || busy.value) return;
  await dispatch("assign-item", { item: dragged, path: targetPath });
}
function onMainDragOver(event: DragEvent) {
  if (draggingFileItem.value) return;
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  isExternalDragOver.value = true;
}
function onMainDragLeave(event: DragEvent) {
  const current = event.currentTarget as HTMLElement | null;
  const related = event.relatedTarget as Node | null;
  if (!current || !related || !current.contains(related)) {
    isExternalDragOver.value = false;
  }
}

// 文件夹右键菜单
const explorerFolderMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  folder: null as StickerSubFolderCard | null,
  mode: "menu" as "menu" | "rename" | "delete",
  draft: "",
  error: ""
});
const explorerFolderInput = ref<HTMLInputElement | null>(null);
const isExplorerFolderProtected = computed(() => {
  if (!explorerFolderMenu.folder?.path) return true;
  return state.storageKind !== "directory" && explorerFolderMenu.folder.path === "默认";
});
function closeExplorerFolderMenu() {
  explorerFolderMenu.visible = false;
  explorerFolderMenu.folder = null;
  explorerFolderMenu.error = "";
}
const { menuRef: folderMenuRef, style: folderMenuStyle } = useContextMenu({
  visible: () => explorerFolderMenu.visible && active(),
  anchor: () => explorerFolderMenu,
  dismiss: closeExplorerFolderMenu
});
function openExplorerFolderMenu(folder: StickerSubFolderCard, event: MouseEvent) {
  if (!active() || busy.value) return;
  closeContextMenu();
  closeTopMenus();
  Object.assign(explorerFolderMenu, {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    folder: { ...folder },
    mode: "menu",
    draft: folder.name,
    error: ""
  });
}
function openExplorerMenuFolder() {
  const path = explorerFolderMenu.folder?.path;
  closeExplorerFolderMenu();
  if (typeof path === "string") onNavigateToPath(path);
}
function createSubFolderFromMenu() {
  const path = explorerFolderMenu.folder?.path ?? "";
  closeExplorerFolderMenu();
  if (path !== state.activePath) {
    onNavigateToPath(path);
  }
  void openInlineCreateFolder(path);
}
async function startExplorerFolderRename() {
  explorerFolderMenu.mode = "rename";
  explorerFolderMenu.error = "";
  await nextTick();
  explorerFolderInput.value?.focus();
  explorerFolderInput.value?.select();
}
async function submitExplorerFolderMenu() {
  const folder = explorerFolderMenu.folder;
  if (!folder || isExplorerFolderProtected.value || busy.value) return;
  explorerFolderMenu.error = "";
  try {
    if (explorerFolderMenu.mode === "rename") {
      await renameFolder(folder.path, explorerFolderMenu.draft.trim());
    } else if (explorerFolderMenu.mode === "delete") {
      await deleteFolder(folder.path);
    }
    closeExplorerFolderMenu();
  } catch (err: any) {
    explorerFolderMenu.error = err?.message || "操作失败，请重试。";
  }
}

const classificationTarget = ref("__choose__");
async function handleMenuClassify() {
  const item = contextMenu.item, path = classificationTarget.value;
  if (!item || path === "__choose__" || busy.value) return;
  closeContextMenu(); closePreviewModal();
  await dispatch("assign-item", { item, path });
}

async function folderAction(action: "rename-folder" | "delete-folder" | "reorder-folders", payload: unknown) {
  if (!active() || busy.value || state.loading) throw new Error("目录正在读取或保存，请稍后再操作。");
  closeContextMenu(); closePreviewModal();
  folderSaving.value = true;
  try { await controller.dispatch(action, payload); }
  finally { folderSaving.value = false; }
}
function renameFolder(path: string, name: string) { return folderAction("rename-folder", { path, name }); }
function deleteFolder(path: string) { return folderAction("delete-folder", { path }); }

const standalone = !!document.getElementById("vue-sticker-standalone-root");
const isNarrow = ref(false);
const folderList = ref<HTMLElement | null>(null);
watch(() => state.activePath, () => {
  if (folderList.value) folderList.value.scrollTop = 0;
  explorerSearch.value = "";
  selectedItemId.value = null;
  selectedFolderPath.value = null;
  cancelInlineRename();
  cancelInlineFolderRename();
  showInlineCreate.value = false;
  closeTopMenus();
}, { flush: "post" });

const copiedId = ref<string | null>(null), copying = ref(false);
const notice = ref(""), noticeBad = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | undefined, noticeTimer: ReturnType<typeof setTimeout> | undefined;
let detachActions: (() => void) | undefined;

const contextMenu = reactive({ visible: false, x: 0, y: 0, item: null as StickerCardItem | null, isConfirmingDelete: false });
function closeContextMenu() { contextMenu.visible = false; contextMenu.item = null; contextMenu.isConfirmingDelete = false; }
const { menuRef: itemMenuRef, style: itemMenuStyle } = useContextMenu({
  visible: () => contextMenu.visible && active(),
  anchor: () => contextMenu,
  dismiss: closeContextMenu
});

let activePreviewHandle: ImagePreviewHandle | null = null;
function checkNarrow() { isNarrow.value = standalone || document.body.dataset.mode === "sidepanel" || window.innerWidth < 680; }
function showNotice(message: string, bad = false) {
  if (disposed) return;
  notice.value = message; noticeBad.value = bad;
  if (noticeTimer !== undefined) clearTimeout(noticeTimer);
  if (active()) noticeTimer = setTimeout(() => { notice.value = ""; noticeTimer = undefined; }, 3200);
}
function closePreviewModal() {
  activePreviewHandle?.close();
  activePreviewHandle = null;
}
function pause() {
  epoch++; service.pauseReads(); closeContextMenu(); closeExplorerFolderMenu(); closePreviewModal(); closeTopMenus(); cancelInlineRename(); cancelInlineFolderRename();
  if (copyTimer !== undefined) clearTimeout(copyTimer);
  if (noticeTimer !== undefined) clearTimeout(noticeTimer);
  if (searchSyncTimer !== undefined) clearTimeout(searchSyncTimer);
  copyTimer = undefined; noticeTimer = undefined; searchSyncTimer = undefined; copiedId.value = null;
  window.removeEventListener("resize", checkNarrow);
}
const detachPause = props.dockOwned ? onStickersPause(pause) : () => {};
function visibility() {
  pageVisible.value = !document.hidden;
  if (document.hidden) pause();
  else if (props.active) { checkNarrow(); window.addEventListener("resize", checkNarrow); service.activate(); }
}
watch(() => props.active, enabled => {
  if (!enabled) pause();
  else if (pageVisible.value) { checkNarrow(); window.addEventListener("resize", checkNarrow); service.activate(); }
}, { flush: "sync" });
watch(() => state.hasFolder, hasFolder => { if (!hasFolder) { closeContextMenu(); closeExplorerFolderMenu(); closePreviewModal(); closeTopMenus(); } });
onMounted(() => {
  if (props.dockOwned) service.onToast = showNotice;
  service.enableBoardPaging(); detachActions = service.attachBoard(); service.init(); checkNarrow();
  document.addEventListener("visibilitychange", visibility);
  if (active()) window.addEventListener("resize", checkNarrow);
});
onBeforeUnmount(() => {
  disposed = true; pause(); detachPause(); detachActions?.();
  document.removeEventListener("visibilitychange", visibility);
  service.dispose();
});

async function dispatch(action: StickerBoardAction, payload?: unknown): Promise<void> {
  if (!active()) return;
  if (busy.value) { showNotice("操作尚未结束，请稍候。"); return; }
  try { await controller.dispatch(action, payload); }
  catch (error: any) {
    showNotice(error?.message || "操作未完成，请核对后再试。", true);
  }
}

const totalStickersCount = computed(() => {
  return state.folders.find((f) => f.path === "")?.itemCount ?? state.totalCount;
});
watch(navFolderItems, (folders) => {
  emit("folders-change", folders.map((f) => ({ name: f.name, path: f.path, depth: f.depth, itemCount: f.itemCount })));
}, { immediate: true, deep: true });
watch(() => state.activePath, (path) => {
  emit("path-change", path);
}, { immediate: true });
watch(totalStickersCount, (count) => {
  emit("total-change", count);
}, { immediate: true });
watch(() => props.externalPath, (nextPath) => {
  if (typeof nextPath === "string" && nextPath !== state.activePath) {
    void dispatch("select-folder", nextPath);
  }
});
let searchSyncTimer: ReturnType<typeof setTimeout> | undefined;
function syncSearchToService(query: string, immediate = false) {
  if (searchSyncTimer !== undefined) {
    clearTimeout(searchSyncTimer);
    searchSyncTimer = undefined;
  }
  const run = () => {
    searchSyncTimer = undefined;
    if (!active()) return;
    void dispatch("set-search", query);
  };
  if (immediate || !query.trim()) run();
  else searchSyncTimer = setTimeout(run, 120);
}

watch(() => props.externalSearch, (nextSearch) => {
  if (typeof nextSearch === "string" && nextSearch !== explorerSearch.value) {
    explorerSearch.value = nextSearch;
  }
}, { immediate: true });
watch(explorerSearch, (nextSearch) => {
  syncSearchToService(nextSearch);
});
watch(() => props.active, (enabled) => {
  if (enabled) syncSearchToService(explorerSearch.value, true);
});
watch(() => props.refreshSignal, (nextSig, prevSig) => {
  if (nextSig && nextSig !== prevSig) {
    refreshFromBar();
  }
});
function onNavigateToPath(path: string) {
  if (busy.value) return;
  closeContextMenu(); closeExplorerFolderMenu(); closePreviewModal(); closeTopMenus();
  void dispatch("select-folder", path);
}

const fileInput = ref<HTMLInputElement | null>(null);
async function onPickFiles() {
  if (!active() || busy.value) return;
  const target = service.getActiveTargetHandle();
  if (state.storageKind === "directory" && (!target || !await service.ensureHandlePermission(target.handle))) {
    showNotice("图片目录暂不可用，请检查目录授权。", true); return;
  }
  if (active()) fileInput.value?.click();
}
function scrollToGridTop() {
  const pane = document.getElementById("sticker-items");
  if (pane) pane.scrollTo({ top: 0, behavior: "smooth" });
}
function onPrevPage() { void dispatch("prev-page"); scrollToGridTop(); }
function onNextPage() { void dispatch("next-page"); scrollToGridTop(); }

async function saveFiles(files: File[]) {
  if (!active() || busy.value || !files.length) return;
  if (files.length > 50) { showNotice("一次最多导入 50 张，请分批选择。", true); return; }
  const target = service.getActiveTargetHandle();
  if (!target) {
    if (state.storageKind !== "indexeddb") { showNotice("请先重新授权本地图库。", true); return; }
    try {
      await mutation(() => service.saveFilesToIndexedDb(files));
      showNotice(`已导入 ${files.length} 张图片到「${state.activePath || "默认"}」`);
    } catch (err: any) {
      showNotice(err?.message || "保存图片失败，请稍后重试", true);
    }
    return;
  }
  try { await mutation(() => service.saveFilesToDir(target.handle, files, target.name)); }
  catch { showNotice("导入未完成，请核对目录权限。", true); }
}
function onFilesChanged(event: Event) {
  const input = event.target as HTMLInputElement, files = Array.from(input.files || []); input.value = "";
  void saveFiles(files);
}
async function onDrop(event: DragEvent) {
  isExternalDragOver.value = false;
  if (draggingFileItem.value) return;
  const transfer = event.dataTransfer;
  if (!transfer || !active() || busy.value) return;
  const files = Array.from(transfer.files);
  if (files.length) { await saveFiles(files); return; }
  const url = service.extractImageUrlFromTransfer(transfer) || service.droppedUrl(transfer);
  if (!url) { showNotice("未识别到可拖入的图片内容。", true); return; }
  const target = service.getActiveTargetHandle();
  if (!target) {
    if (state.storageKind !== "indexeddb") { showNotice("请先重新授权本地图库。", true); return; }
    try {
      await mutation(() => service.saveUrlToIndexedDb(url));
      showNotice(`已保存网络图片到「${state.activePath || "默认"}」`);
    } catch (err: any) {
      showNotice(err?.message || "读取或保存网络图片失败。", true);
    }
    return;
  }
  try { await mutation(() => service.saveUrlToDir(target.handle, url, target.name)); }
  catch { showNotice("读取或保存失败，请核对目录。", true); }
}
async function onCopyItem(item: StickerCardItem) {
  if (!active() || copying.value || renamingItemId.value === item.id) return;
  copying.value = true;
  const current = epoch;
  try {
    const ok = await service.copyItem(item);
    if (!ok || !active() || current !== epoch) return;
    copiedId.value = item.id;
    showNotice("已复制图片到剪贴板");
    if (copyTimer !== undefined) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copiedId.value = null; copyTimer = undefined; }, 1800);
  } finally { if (!disposed) copying.value = false; }
}
function openItemContextMenu(item: StickerCardItem, event: MouseEvent) {
  event.preventDefault(); event.stopPropagation();
  if (!active()) return;
  closeExplorerFolderMenu();
  closeTopMenus();
  contextMenu.item = item;
  contextMenu.isConfirmingDelete = false;
  classificationTarget.value = "__choose__";
  contextMenu.x = event.clientX;
  contextMenu.y = event.clientY;
  contextMenu.visible = true;
}
function handleMenuCopy() { const item = contextMenu.item; closeContextMenu(); if (item) void onCopyItem(item); }
function handleMenuRename() { const item = contextMenu.item; closeContextMenu(); if (item) void startInlineRename(item); }
async function openPreviewForItem(item: StickerCardItem) {
  closeContextMenu();
  const list = sortedItems.value.length ? sortedItems.value : [item];
  const idx = Math.max(0, list.findIndex((row) => row.id === item.id));
  const gallery = list.map((row) => ({
    source: () => service.readItemBlob(row),
    title: row.file,
  }));
  activePreviewHandle = images.open({
    source: gallery[idx].source,
    title: item.file,
    gallery,
    index: idx,
  });
}
function handleMenuView() {
  const item = contextMenu.item;
  if (item) void openPreviewForItem(item);
}
function handleMenuDelete(event: MouseEvent) {
  event.stopPropagation();
  if (!contextMenu.item || busy.value) return;
  if (state.storageKind !== "directory" && !contextMenu.isConfirmingDelete) { contextMenu.isConfirmingDelete = true; return; }
  const item = contextMenu.item; closeContextMenu(); closePreviewModal();
  if (selectedItemId.value === item.id) selectedItemId.value = null;
  void dispatch("delete-item", item);
}
</script>

<style scoped>
.vue-sticker-board-wrapper {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  outline: none;
}

.win11-explorer {
  width: 100%;
  height: 100%;
  min-height: 460px;
  display: flex;
  flex-direction: column;
  background: var(--panel);
  color: var(--text);
  overflow: hidden;
  user-select: none;
}

/* ==================== 1. Windows 11 命令栏 ==================== */
.win-cmd-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 46px;
  padding: 6px 14px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.win-cmd-group {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-wrap: wrap;
}

.win-cmd-dropdown-wrap {
  position: relative;
  display: inline-flex;
}

.win-cmd-btn {
  height: 32px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  font-weight: 400;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease;
  white-space: nowrap;
}
.win-cmd-btn:hover:not(:disabled) {
  background: var(--hover, rgba(15, 23, 42, 0.05));
}
.win-cmd-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.win-cmd-btn.win-cmd-primary .win-ico {
  color: var(--brand-accent, #0284c7);
}

.win-cmd-icon-btn {
  width: 32px;
  height: 32px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}
.win-cmd-icon-btn:hover:not(:disabled) {
  background: var(--hover, rgba(15, 23, 42, 0.06));
  color: var(--heading);
}
.win-cmd-icon-btn.win-cmd-danger:hover:not(:disabled) {
  color: #ef4444;
  background: rgba(239, 68, 68, 0.08);
}
.win-cmd-icon-btn:disabled {
  opacity: 0.34;
  cursor: default;
}

.win-ico {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.win-caret {
  width: 11px;
  height: 11px;
  opacity: 0.65;
}

.win-cmd-sep {
  width: 1px;
  height: 20px;
  margin: 0 6px;
  background: var(--border);
  flex-shrink: 0;
}

/* 右侧面包屑与搜索框 */
.win-cmd-right {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  min-width: 0;
}

.win-address-crumbs {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px 8px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  max-width: 280px;
  overflow: hidden;
}
.win-crumb-sep {
  color: var(--muted);
  font-size: 12px;
  flex-shrink: 0;
}
.win-crumb-btn {
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  padding: 2px 5px;
  border-radius: 4px;
  cursor: pointer;
  max-width: 110px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.win-crumb-btn:hover {
  background: var(--hover, rgba(15, 23, 42, 0.05));
  color: var(--heading);
}
.win-crumb-btn.current {
  color: var(--heading);
  font-weight: 500;
}

.win-search-box {
  position: relative;
  display: flex;
  align-items: center;
  width: 176px;
}
.win-search-ico {
  position: absolute;
  left: 9px;
  width: 13px;
  height: 13px;
  color: var(--muted);
  pointer-events: none;
}
.win-search-input {
  width: 100%;
  height: 30px;
  padding: 0 10px 0 28px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel);
  color: var(--text);
  font-size: 12px;
  outline: none;
  box-sizing: border-box;
}
.win-search-input:focus {
  border-color: var(--brand-accent, #0284c7);
}

/* 下拉弹出菜单 */
.win-popover-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 90;
  min-width: 168px;
  padding: 4px;
  border-radius: 8px;
  background: var(--panel);
  border: 1px solid var(--border);
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.14);
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.win-popover-scroll {
  max-height: 240px;
  overflow-y: auto;
  min-width: 200px;
}
.win-popover-title {
  padding: 5px 10px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}
.win-popover-item {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  padding: 6px 10px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  cursor: pointer;
}
.win-popover-item:hover {
  background: var(--hover, rgba(15, 23, 42, 0.06));
}
.win-popover-item.active {
  color: var(--brand-accent, #0284c7);
  font-weight: 500;
}
.win-popover-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.win-radio-dot {
  width: 10px;
  font-size: 8px;
  text-align: center;
  color: var(--brand-accent, #0284c7);
  flex-shrink: 0;
}
.win-popover-sep {
  height: 1px;
  margin: 4px 6px;
  background: var(--border);
}

.win-confirm-popover {
  min-width: 224px;
  padding: 10px 12px;
  gap: 8px;
}
.win-confirm-text {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
  word-break: break-all;
}
.win-confirm-sub {
  margin: 0;
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.45;
}
.win-confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
.win-confirm-btn {
  height: 26px;
  padding: 0 10px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  cursor: pointer;
}
.win-confirm-btn.primary {
  background: var(--brand-accent, #0284c7);
  border-color: var(--brand-accent, #0284c7);
  color: #ffffff;
}
.win-confirm-btn.danger {
  background: #ef4444;
  border-color: #ef4444;
  color: #ffffff;
}

/* ==================== 2. 左右分栏主区域 ==================== */
.win-explorer-body {
  flex: 1 1 0%;
  min-height: 0;
  display: grid;
  grid-template-columns: 228px minmax(0, 1fr);
  overflow: hidden;
  background: var(--panel);
}
.win-explorer-body.is-nav-hidden {
  grid-template-columns: minmax(0, 1fr);
}
.win-explorer-body.is-narrow-layout {
  grid-template-columns: 1fr;
  grid-template-rows: auto 1fr;
}
.win-explorer-body.is-narrow-layout.is-nav-hidden {
  grid-template-rows: 1fr;
}

/* 左侧导航栏 */
.win-nav-pane {
  border-right: 1px solid var(--border);
  background: var(--panel);
  overflow-y: auto;
  padding: 14px 12px 18px;
}
.win-explorer-body.is-narrow-layout .win-nav-pane {
  border-right: none;
  border-bottom: 1px solid var(--border);
  max-height: 160px;
}

.win-nav-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.win-nav-item {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 13.5px;
  display: flex;
  align-items: center;
  gap: 11px;
  text-align: left;
  cursor: pointer;
  position: relative;
  transition: background-color 0.12s ease;
}
.win-nav-item:hover {
  background: var(--hover, rgba(15, 23, 42, 0.05));
}
.win-nav-item.active {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.1));
  color: var(--heading);
  font-weight: 500;
}
.win-nav-item.active::before {
  content: "";
  position: absolute;
  left: 2px;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 2px;
  background: var(--brand-accent, #0284c7);
}
.win-nav-item.is-drop-target {
  outline: 1.5px dashed var(--brand-accent, #0284c7);
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.14));
}

.win-nav-folder-ico {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
.win-nav-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.win-nav-count {
  font-size: 11px;
  color: var(--muted);
  flex-shrink: 0;
}
.win-nav-divider {
  height: 1px;
  margin: 6px 10px;
  background: var(--border);
  opacity: 0.7;
}

/* 右侧主文件区 */
.win-main-pane {
  flex: 1 1 0%;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: auto;
  background: var(--panel);
  padding: 6px 14px 16px;
  box-sizing: border-box;
  position: relative;
}
.win-main-pane.is-external-dragging {
  outline: 2px dashed var(--brand-accent, #0284c7);
  outline-offset: -6px;
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.05));
}

/* ==================== 详细信息表格视图（Windows 11 核心样式） ==================== */
.win-details-view {
  width: 100%;
  min-width: 520px;
  display: flex;
  flex-direction: column;
}

.win-details-head {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 152px 116px 88px;
  align-items: center;
  height: 32px;
  position: sticky;
  top: 0;
  z-index: 4;
  background: var(--panel);
  border-bottom: 1px solid var(--border);
  margin-bottom: 4px;
}

.win-col-head {
  height: 24px;
  padding: 0 10px;
  border: none;
  border-right: 1px solid var(--border);
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  text-align: left;
  transition: color 0.12s ease, background-color 0.12s ease;
}
.win-col-head:last-child {
  border-right: none;
}
.win-col-head:hover {
  color: var(--heading);
  background: var(--hover, rgba(15, 23, 42, 0.04));
}
.win-sort-arrow {
  font-size: 10px;
  color: var(--muted);
}

.win-details-row {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 152px 116px 88px;
  align-items: center;
  min-height: 36px;
  border-radius: 5px;
  font-size: 13px;
  color: var(--text);
  cursor: default;
  transition: background-color 0.1s ease;
}
.win-details-row:hover {
  background: var(--hover, rgba(15, 23, 42, 0.04));
}
.win-details-row.selected {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.13));
}
.win-details-row.is-drop-target {
  outline: 1.5px dashed var(--brand-accent, #0284c7);
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.16));
}

.win-cell-name {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 10px;
  min-width: 0;
}
.win-cell-date,
.win-cell-type,
.win-cell-size {
  padding: 4px 10px;
  font-size: 12.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.win-cell-size {
  text-align: right;
}

.win-row-folder-svg {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
}
.win-row-thumb-wrap {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border-radius: 4px;
  overflow: hidden;
  background: var(--surface);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
}
.win-row-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.win-row-thumb-placeholder {
  font-size: 13px;
  opacity: 0.6;
}

.win-name-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--heading);
}
.win-copied-pill {
  flex-shrink: 0;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.14);
  color: #10b981;
  font-weight: 500;
}

.win-inline-input {
  flex: 1;
  min-width: 120px;
  height: 26px;
  padding: 0 7px;
  border: 1.5px solid var(--brand-accent, #0284c7);
  border-radius: 4px;
  background: var(--panel);
  color: var(--heading);
  font-size: 12.5px;
  outline: none;
  box-sizing: border-box;
}
.win-inline-btn {
  height: 26px;
  padding: 0 9px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
  cursor: pointer;
  flex-shrink: 0;
}
.win-inline-btn.primary {
  background: var(--brand-accent, #0284c7);
  border-color: var(--brand-accent, #0284c7);
  color: #ffffff;
}
.win-inline-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

/* ==================== 大图标 / 中图标 视图 ==================== */
.win-grid-create-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  margin-bottom: 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
}

.win-icon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  gap: 10px;
  padding-top: 6px;
}
.win-icon-view.is-medium-icons .win-icon-grid {
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 8px;
}

.win-icon-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: default;
  transition: background-color 0.12s ease, border-color 0.12s ease;
}
.win-icon-tile:hover {
  background: var(--hover, rgba(15, 23, 42, 0.05));
}
.win-icon-tile.selected {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.13));
  border-color: rgba(2, 132, 199, 0.35);
}
.win-icon-tile.is-drop-target {
  outline: 1.5px dashed var(--brand-accent, #0284c7);
}

.win-tile-thumb {
  width: 100%;
  height: 106px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  border-radius: 5px;
  margin-bottom: 6px;
}
.win-icon-view.is-medium-icons .win-tile-thumb {
  height: 74px;
}
.win-tile-thumb img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 4px;
}
.win-tile-folder-svg {
  width: 64px;
  height: 64px;
}
.win-icon-view.is-medium-icons .win-tile-folder-svg {
  width: 48px;
  height: 48px;
}
.win-tile-copied {
  position: absolute;
  bottom: 4px;
  right: 4px;
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.9);
  color: #ffffff;
}
.win-tile-label {
  width: 100%;
  text-align: center;
  font-size: 12px;
  color: var(--heading);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-all;
}
.win-tile-input {
  width: 100%;
  min-width: 0;
  text-align: center;
}

/* ==================== 空状态 ==================== */
.win-empty-state {
  padding: 56px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 6px;
  color: var(--muted);
}
.win-empty-icon {
  font-size: 30px;
  opacity: 0.7;
}
.win-empty-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--heading);
}
.win-empty-sub {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}
.win-empty-action {
  margin-top: 8px;
  height: 30px;
  padding: 0 14px;
  border: none;
  border-radius: 6px;
  background: var(--brand-accent, #0284c7);
  color: #ffffff;
  font-size: 12.5px;
  cursor: pointer;
}

/* ==================== 3. 底部状态栏 ==================== */
.win-status-bar {
  height: 30px;
  padding: 0 14px;
  border-top: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: var(--muted);
  flex-shrink: 0;
}
.win-status-left,
.win-status-right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.win-status-sep {
  opacity: 0.45;
}
.win-status-notice {
  margin-left: 6px;
  color: var(--brand-accent, #0284c7);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.win-status-notice.bad {
  color: #ef4444;
}

.win-pager {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.win-pager-btn {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.win-pager-btn:disabled {
  opacity: 0.35;
  cursor: default;
}
.win-pager-info {
  font-size: 11.5px;
  min-width: 38px;
  text-align: center;
}

.win-quick-views {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.win-qv-btn {
  width: 24px;
  height: 22px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.win-qv-btn.active {
  background: var(--panel);
  border-color: var(--border);
  color: var(--brand-accent, #0284c7);
}

/* ==================== 右键菜单与大图预览 ==================== */
.win-context-menu {
  z-index: 100020;
  min-width: 196px;
  padding: 5px;
  border-radius: 9px;
  background: var(--panel);
  color: var(--text);
  border: 1px solid var(--border);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.win-ctx-item {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 12.5px;
  padding: 7px 10px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  cursor: pointer;
}
.win-ctx-item:hover {
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.11));
  color: var(--brand-accent, #0284c7);
}
.win-ctx-item.danger:hover {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}

.win-ctx-move-box {
  padding: 4px 8px 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.win-ctx-move-label {
  font-size: 11px;
  color: var(--muted);
}
.win-ctx-select {
  height: 28px;
  padding: 0 6px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 12px;
}
.win-ctx-form {
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 210px;
}
.win-ctx-form-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--heading);
}
.win-ctx-err {
  margin: 0;
  font-size: 11.5px;
  color: #ef4444;
}
</style>
