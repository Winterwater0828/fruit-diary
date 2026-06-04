/* ============================================================
   水果记录簿 (Fruit Diary) - 主逻辑脚本
   Phase 2: 水果百科模块 - 搜索、快速入口、信息卡片
   ============================================================ */

// ==========================================================
// 全局状态
// ==========================================================
const APP_STATE = {
  currentYear: new Date().getFullYear(),
  currentMonth: new Date().getMonth() + 1,  // 1-12
  selectedDate: null,          // 'YYYY-MM-DD' 格式
  selectedFruit: null,         // 当前百科查看的水果
  editingFruit: null,          // 正在编辑的记录索引（null=新增模式）
  activeReportTab: 'weekly',
  records: {},                 // { 'YYYY-MM-DD': [{fruitId, fruit, quantity, unit, note}] }
  searchFocused: false,
};

// ==========================================================
// DOM 引用缓存
// ==========================================================
const DOM = {
  // 搜索区 - 快速入口
  quickTags:       document.getElementById('quick-tags'),
  quickTagsCloud:  document.getElementById('quick-tags-cloud'),

  // 搜索区 - 搜索框 & 结果
  searchInput:     document.getElementById('fruit-search'),
  searchBtn:       document.getElementById('search-btn'),
  searchResults:   document.getElementById('search-results'),

  // 搜索区 - 水果详情卡片
  fruitDetail:     document.getElementById('fruit-detail'),
  detailEmoji:     document.getElementById('detail-emoji'),
  detailName:      document.getElementById('detail-name'),
  detailSeason:    document.getElementById('detail-season'),
  detailCaloriesBadge: document.getElementById('detail-calories-badge'),
  detailVarieties:    document.getElementById('detail-varieties'),
  detailOrigins:      document.getElementById('detail-origins'),
  detailNutrients:    document.getElementById('detail-nutrients'),
  detailConflicts:    document.getElementById('detail-conflicts'),
  detailCalories:     document.getElementById('detail-calories'),
  calorieBarFill:     document.getElementById('calorie-bar-fill'),

  // 日历区
  calendarGrid:    document.getElementById('calendar-grid'),
  monthLabel:      document.getElementById('month-label'),
  prevMonthBtn:    document.getElementById('prev-month'),
  nextMonthBtn:    document.getElementById('next-month'),

  // 弹窗 - 记录列表
  modal:           document.getElementById('checkin-modal'),
  modalRecords:    document.getElementById('modal-records'),
  modalRecordsList:document.getElementById('modal-records-list'),
  modalClearAll:   document.getElementById('modal-clear-all'),

  // 弹窗 - 表单
  modalDate:       document.getElementById('modal-date'),
  modalEditingInfo:document.getElementById('modal-editing-info'),
  modalEditingFruit:document.getElementById('modal-editing-fruit'),
  modalFruit:      document.getElementById('modal-fruit'),
  modalQuantity:   document.getElementById('modal-quantity'),
  modalUnit:       document.getElementById('modal-unit'),
  modalNote:       document.getElementById('modal-note'),
  modalSave:       document.getElementById('modal-save'),
  modalDelete:     document.getElementById('modal-delete'),
  modalCancelEdit: document.getElementById('modal-cancel-edit'),
  modalClose:      document.getElementById('modal-close'),
  checkinForm:     document.getElementById('checkin-form'),
  fruitList:       document.getElementById('fruit-list'),

  // 弹窗 - 步进器
  stepperMinus:    document.getElementById('stepper-minus'),
  stepperPlus:     document.getElementById('stepper-plus'),

  // 报表区
  reportTabs:      document.querySelectorAll('.report-tab'),
};

// ==========================================================
// 初始化
// ==========================================================
function init() {
  console.log('🚀 [init] 开始初始化水果记录簿...');
  console.log(`🚀 [init] 浏览器: ${navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Firefox') ? 'Firefox' : navigator.userAgent.includes('Safari') ? 'Safari' : '其他'}`);
  console.log(`🚀 [init] dialog.showModal 支持: ${typeof HTMLDialogElement !== 'undefined' && typeof document.createElement('dialog').showModal === 'function' ? '✅ 是' : '❌ 否 (fallback模式)'}`);

  loadRecords();
  migrateRecords();          // 兼容旧数据格式
  populateFruitDatalist();
  renderQuickTags();
  renderCalendar();
  bindEvents();

  console.log('🍎 [init] 水果记录簿初始化完成！');
  console.log(`   - ${FRUIT_LIBRARY.length} 种水果已加载`);
  console.log(`   - ${Object.keys(APP_STATE.records).length} 天打卡记录`);
  console.log(`   - 当月: ${APP_STATE.currentYear}年${APP_STATE.currentMonth}月`);
  console.log(`   - Chart.js: ${typeof Chart !== 'undefined' ? '✅ v' + (Chart.version || '?') : '❌ 未加载'}`);
}

// ==========================================================
// localStorage 数据管理
// ==========================================================
function loadRecords() {
  try {
    const raw = localStorage.getItem('fruitRecords');
    console.log(`📂 [loadRecords] localStorage 原始数据: ${raw ? raw.length + ' 字符' : '(空)'}`);
    if (raw) {
      APP_STATE.records = JSON.parse(raw);
      const totalEntries = Object.values(APP_STATE.records).flat().length;
      console.log(`📂 [loadRecords] 已加载 ${Object.keys(APP_STATE.records).length} 天记录, 共 ${totalEntries} 条`);
    }
  } catch (e) {
    console.warn('⚠️ 加载打卡记录失败，使用空数据', e);
    APP_STATE.records = {};
  }
}

function saveRecords() {
  try {
    const json = JSON.stringify(APP_STATE.records);
    localStorage.setItem('fruitRecords', json);
    console.log(`💾 [saveRecords] 已保存 ${Object.keys(APP_STATE.records).length} 天记录到 localStorage`);
    console.log(`💾 [saveRecords] 数据大小: ${(json.length / 1024).toFixed(2)} KB`);
  } catch (e) {
    console.error('❌ 保存打卡记录失败', e);
  }
}

function initFruitLibrary() {
  if (!localStorage.getItem('fruitLibrary')) {
    localStorage.setItem('fruitLibrary', JSON.stringify(FRUIT_LIBRARY));
  }
}

function populateFruitDatalist() {
  const names = getFruitNames();
  DOM.fruitList.innerHTML = names.map(name =>
    `<option value="${name}">${name}</option>`
  ).join('');
}

// ==========================================================
// 快速入口：水果 emoji 标签云
// ==========================================================

/**
 * 选取热门水果（前8种 + 按季节推荐）
 */
function getPopularFruits() {
  // 取前8种作为热门快速入口
  return FRUIT_LIBRARY.slice(0, 8);
}

function renderQuickTags() {
  const popular = getPopularFruits();
  DOM.quickTagsCloud.innerHTML = popular.map(fruit => `
    <button class="quick-tag" data-fruit-id="${fruit.id}" type="button"
            aria-label="查看${fruit.name}详情">
      <span class="quick-tag-emoji">${fruit.emoji}</span>
      <span class="quick-tag-name">${fruit.name}</span>
    </button>
  `).join('');

  // 绑定点击事件
  DOM.quickTagsCloud.querySelectorAll('.quick-tag').forEach(tag => {
    tag.addEventListener('click', () => {
      const fruit = getFruitById(tag.dataset.fruitId);
      if (fruit) {
        DOM.searchInput.value = fruit.name;
        showFruitDetail(fruit);
        // 滚动到详情卡片
        DOM.fruitDetail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  });
}

// ==========================================================
// 搜索交互（增强版）
// ==========================================================

function handleSearch() {
  const query = DOM.searchInput.value.trim();

  // 无输入 → 显示快速入口，隐藏搜索结果和详情
  if (!query) {
    showQuickTags();
    hideSearchResults();
    hideFruitDetail();
    APP_STATE.selectedFruit = null;
    return;
  }

  // 有输入 → 隐藏快速入口，显示搜索结果
  hideQuickTags();
  const results = searchFruits(query);

  if (results.length === 0) {
    showSearchEmpty(query);
    hideFruitDetail();
    APP_STATE.selectedFruit = null;
    return;
  }

  // 渲染搜索结果
  renderSearchResults(results, query);

  // 单一精确匹配 → 自动展示详情
  if (results.length === 1 && results[0].name === query) {
    showFruitDetail(results[0]);
  }
}

/**
 * 渲染搜索结果列表（带高亮）
 */
function renderSearchResults(results, query) {
  DOM.searchResults.classList.remove('hidden');

  const highlightText = (text, q) => {
    if (!q) return escapeHTML(text);
    const escaped = escapeHTML(text);
    const qEscaped = escapeHTML(q);
    // 简单高亮：不区分大小写替换
    const regex = new RegExp(`(${qEscaped.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return escaped.replace(regex, '<mark class="search-highlight">$1</mark>');
  };

  DOM.searchResults.innerHTML = `
    <div class="search-results-header">
      <span>🔍 找到 <strong>${results.length}</strong> 种水果</span>
    </div>
    ${results.map(fruit => `
      <div class="search-result-item" role="option" data-fruit-id="${fruit.id}" tabindex="0">
        <span class="search-result-emoji">${fruit.emoji}</span>
        <div class="search-result-info">
          <span class="search-result-name">${highlightText(fruit.name, query)}</span>
          <span class="search-result-meta">
            ${fruit.origins.slice(0, 2).join('·')} · 🔥${fruit.calories}kcal
          </span>
        </div>
        <span class="search-result-arrow">›</span>
      </div>
    `).join('')}
  `;

  // 绑定点击
  DOM.searchResults.querySelectorAll('.search-result-item').forEach(item => {
    item.addEventListener('click', () => {
      const fruit = getFruitById(item.dataset.fruitId);
      if (fruit) {
        DOM.searchInput.value = fruit.name;
        showFruitDetail(fruit);

        // 高亮选中项
        DOM.searchResults.querySelectorAll('.search-result-item').forEach(el =>
          el.classList.remove('active'));
        item.classList.add('active');

        DOM.fruitDetail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        item.click();
      }
    });
  });

  // 键盘导航：上下键切换选中
  let navIndex = -1;
  DOM.searchResults.addEventListener('keydown', function navHandler(e) {
    const items = DOM.searchResults.querySelectorAll('.search-result-item');
    if (items.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      navIndex = Math.min(navIndex + 1, items.length - 1);
      items.forEach(el => el.classList.remove('active'));
      items[navIndex].classList.add('active');
      items[navIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      navIndex = Math.max(navIndex - 1, 0);
      items.forEach(el => el.classList.remove('active'));
      items[navIndex].classList.add('active');
      items[navIndex].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && navIndex >= 0) {
      e.preventDefault();
      items[navIndex].click();
    }
  });
}

function showSearchEmpty(query) {
  DOM.searchResults.classList.remove('hidden');
  DOM.searchResults.innerHTML = `
    <div class="search-empty">
      <span class="search-empty-icon">😿</span>
      <p class="search-empty-text">未找到「<strong>${escapeHTML(query)}</strong>」的相关水果</p>
    </div>
  `;
}

function showQuickTags() {
  DOM.quickTags.classList.remove('hidden');
}

function hideQuickTags() {
  DOM.quickTags.classList.add('hidden');
}

function showSearchResults() {
  DOM.searchResults.classList.remove('hidden');
}

function hideSearchResults() {
  DOM.searchResults.classList.add('hidden');
}

// ==========================================================
// 水果详情卡片（增强版）
// ==========================================================

function showFruitDetail(fruit) {
  APP_STATE.selectedFruit = fruit;

  // Hero 区域
  DOM.detailEmoji.textContent = fruit.emoji;
  DOM.detailName.textContent = fruit.name;

  // 季节徽章
  const seasonText = fruit.season.join('、');
  DOM.detailSeason.textContent = `🌿 ${seasonText} 应季`;
  DOM.detailSeason.style.display = 'inline-block';

  // 热量徽章
  DOM.detailCaloriesBadge.textContent = `🔥 ${fruit.calories} kcal/100g`;
  DOM.detailCaloriesBadge.style.display = 'inline-block';

  // 信息行
  DOM.detailVarieties.textContent = fruit.varieties.join('、');
  DOM.detailOrigins.textContent = fruit.origins.join('、');

  // 营养标签云
  DOM.detailNutrients.innerHTML = fruit.nutrients.map(n =>
    `<span class="nutrient-tag">${n}</span>`
  ).join('');

  // 禁忌
  DOM.detailConflicts.textContent = fruit.conflicts.join('；');

  // 热量条 (以250kcal为满格参考线)
  const maxCalories = 250;
  const percent = Math.min((fruit.calories / maxCalories) * 100, 100);
  DOM.calorieBarFill.style.width = `${percent}%`;
  DOM.detailCalories.textContent = `${fruit.calories} kcal / 100g`;

  // 显示卡片
  DOM.fruitDetail.classList.remove('hidden');
  hideSearchResults();
  DOM.quickTags.classList.add('hidden');
}

function hideFruitDetail() {
  DOM.fruitDetail.classList.add('hidden');
  APP_STATE.selectedFruit = null;
  // 恢复快速入口
  if (!DOM.searchInput.value.trim()) {
    showQuickTags();
  }
}

// ==========================================================
// 日期工具函数
// ==========================================================
function formatDateStr(year, month, day) {
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatDateCN(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${y}年${parseInt(m)}月${parseInt(d)}日`;
}

// ==========================================================
// 智能单位推荐
// ==========================================================

/**
 * 根据水果类型返回推荐单位
 */
const FRUIT_UNIT_MAP = {
  blueberry: '颗', cherry: '颗', grape: '颗', strawberry: '颗',
  apple: '个', banana: '个', orange: '个', kiwi: '个',
  mango: '个', peach: '个', pear: '个', lemon: '个',
  persimmon: '个', pomegranate: '个', mangosteen: '个',
  dragonfruit: '个', coconut: '个', pineapple: '个',
  watermelon: '片', cantaloupe: '片',
};

function getDefaultUnit(fruitName) {
  const fruit = getFruitByName(fruitName);
  if (!fruit) return '个';
  return FRUIT_UNIT_MAP[fruit.id] || '个';
}

// ==========================================================
// 热量换算引擎
// ==========================================================

/**
 * 杯装水果的参考重量（g）：果汁/果切约 150g
 */
const CUP_WEIGHT = 150;

/**
 * 将 数量 + 单位 换算为克数
 * @param {object} fruit - 水果对象（含 averageWeight）
 * @param {number} quantity - 数量
 * @param {string} unit - 单位：个/颗/片/杯/克(g)/g
 * @returns {number} 克数
 */
function convertToGrams(fruit, quantity, unit) {
  if (!fruit) return 0;

  // 兜底：如果水果没有 averageWeight，给一个默认值
  const avgW = fruit.averageWeight || 150;

  switch (unit) {
    case '个':
      // 1个水果的标准重量
      return quantity * avgW;

    case '颗':
      // 小颗粒水果：蓝莓2g、葡萄10g、樱桃8g、草莓20g
      // 使用 averageWeight 直接作为每颗重量
      return quantity * avgW;

    case '片':
      // 瓜类切片：西瓜≈200g、哈密瓜≈200g、菠萝≈150g
      return quantity * avgW;

    case '杯':
      // 杯装（果汁/果切）：统一 150g
      return quantity * CUP_WEIGHT;

    case 'g':
    case '克(g)':
      // 直接按克数
      return quantity;

    default:
      // 未知单位 → 退化为 averageWeight
      console.warn(`⚠️ [convertToGrams] 未知单位 "${unit}"，退化为 avgWeight`);
      return quantity * avgW;
  }
}

/**
 * 计算单条打卡记录的热量，并输出调试日志
 * @param {object} fruit - 水果对象
 * @param {number} quantity - 数量
 * @param {string} unit - 单位
 * @returns {number} 热量(kcal)
 */
function calculateRecordCalories(fruit, quantity, unit) {
  if (!fruit) return 0;

  const grams = convertToGrams(fruit, quantity, unit);
  const caloriesPer100g = fruit.calories;
  const calories = (grams / 100) * caloriesPer100g;

  // 调试日志：显示完整计算过程
  console.log(
    `🔥 [热量] ${fruit.emoji} ${fruit.name} — ` +
    `${quantity}${unit} = ${grams}g × ${caloriesPer100g}kcal/100g = ${calories.toFixed(1)}kcal`
  );

  return calories;
}

// ==========================================================
// 数据迁移：为旧记录补充 fruitId
// ==========================================================
function migrateRecords() {
  let migrated = false;
  for (const dateStr of Object.keys(APP_STATE.records)) {
    const records = APP_STATE.records[dateStr];
    for (const r of records) {
      if (!r.fruitId && r.fruit) {
        const fruit = getFruitByName(r.fruit);
        r.fruitId = fruit ? fruit.id : r.fruit.toLowerCase();
        migrated = true;
      }
    }
  }
  if (migrated) {
    saveRecords();
    console.log('🔄 已迁移旧数据格式，补充 fruitId 字段');
  }
}

// ==========================================================
// 日历生成（增强版）
// ==========================================================
function renderCalendar() {
  const { currentYear, currentMonth } = APP_STATE;
  const year = currentYear;
  const month = currentMonth;

  DOM.monthLabel.textContent = `${year}年 ${month}月`;

  const firstDay = new Date(year, month - 1, 1).getDay();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month, 0).getDate();

  const today = new Date();
  const todayStr = formatDateStr(today.getFullYear(), today.getMonth() + 1, today.getDate());

  let html = '';

  // 前置空白格
  for (let i = 0; i < startOffset; i++) {
    html += '<div class="calendar-cell empty" aria-hidden="true"></div>';
  }

  // 本月日期格
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatDateStr(year, month, day);
    const records = APP_STATE.records[dateStr];
    const hasRecord = records && records.length > 0;

    let cellClass = 'calendar-cell';
    if (dateStr === todayStr) cellClass += ' today';
    if (hasRecord) cellClass += ' has-record';

    // 水果 emoji 展示 + 数量角标
    let emojiHtml = '';
    let badgeHtml = '';
    if (hasRecord) {
      // 取第一条记录的水果 emoji 作为主图标
      const firstFruit = getFruitByName(records[0].fruit);
      const mainEmoji = firstFruit ? firstFruit.emoji : '🍎';
      emojiHtml = `<div class="calendar-fruit-icons">${mainEmoji}</div>`;

      // 多条记录或多种水果时显示角标
      const uniqueCount = new Set(records.map(r => r.fruit)).size;
      if (records.length > 1 || uniqueCount > 1) {
        badgeHtml = `<span class="calendar-record-count">${records.length}</span>`;
      }
    }

    html += `
      <div class="${cellClass}" role="gridcell" data-date="${dateStr}" tabindex="0"
           aria-label="${month}月${day}日${hasRecord ? '，已打卡' + records.length + '次' : ''}">
        <span class="calendar-day-number">${day}</span>
        ${emojiHtml}
        ${badgeHtml}
      </div>`;
  }

  DOM.calendarGrid.innerHTML = html;

  // 统计有记录的日期数
  const recordDates = Object.keys(APP_STATE.records).filter(d => d.startsWith(`${year}-${String(month).padStart(2, '0')}`));
  console.log(`📅 [renderCalendar] ${year}年${month}月 — ${daysInMonth}天, ${recordDates.length}天有打卡记录`);

  // 绑定点击事件
  DOM.calendarGrid.querySelectorAll('.calendar-cell:not(.empty)').forEach(cell => {
    cell.addEventListener('click', () => {
      console.log(`🖱️ [calendar] 点击日期: ${cell.dataset.date}`);
      openCheckinModal(cell.dataset.date);
    });
    cell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cell.click();
      }
    });
  });
}

// ==========================================================
// 月份切换
// ==========================================================
function goToPrevMonth() {
  if (APP_STATE.currentMonth === 1) {
    APP_STATE.currentMonth = 12;
    APP_STATE.currentYear--;
  } else {
    APP_STATE.currentMonth--;
  }
  renderCalendar();
}

function goToNextMonth() {
  if (APP_STATE.currentMonth === 12) {
    APP_STATE.currentMonth = 1;
    APP_STATE.currentYear++;
  } else {
    APP_STATE.currentMonth++;
  }
  renderCalendar();
}

// ==========================================================
// 打卡弹窗（Phase 3 增强版）
// ==========================================================

/**
 * 打开打卡弹窗
 * - 无记录日期：进入新增模式
 * - 有记录日期：显示已有记录列表，可点击编辑或新增
 */
function openCheckinModal(dateStr) {
  console.log(`🔔 [openCheckinModal] 打开日期: ${dateStr}`);
  console.log(`🔔 [openCheckinModal] 当天记录:`, APP_STATE.records[dateStr] || '(无)');

  APP_STATE.selectedDate = dateStr;
  APP_STATE.editingFruit = null;

  // 重置新增表单
  DOM.modalDate.textContent = formatDateCN(dateStr);
  DOM.modalFruit.value = '';
  DOM.modalQuantity.value = '1';
  DOM.modalUnit.value = '个';
  DOM.modalNote.value = '';
  DOM.modalSave.textContent = '✅ 保存记录';
  DOM.modalDelete.classList.add('hidden');
  DOM.modalCancelEdit.classList.add('hidden');
  DOM.modalEditingInfo.classList.add('hidden');

  // 渲染当天已有记录列表
  renderModalRecords(dateStr);

  // 移除 hidden class（之前错误地用了 removeAttribute）
  DOM.modal.classList.remove('hidden');

  // 尝试原生 showModal()；不支持则降级为 class-based 展示
  const supportsDialog = (typeof HTMLDialogElement !== 'undefined'
                       && typeof DOM.modal.showModal === 'function');

  if (supportsDialog) {
    console.log('🔔 [openCheckinModal] 使用原生 dialog.showModal()');
    DOM.modal.showModal();
  } else {
    console.log('🔔 [openCheckinModal] 降级为 class fallback 模式');
    DOM.modal.classList.add('fallback-show');
  }

  // 聚焦到水果输入框
  setTimeout(() => DOM.modalFruit.focus(), 100);
  console.log('✅ [openCheckinModal] 弹窗已打开');
}

/**
 * 渲染弹窗中的已有记录列表
 */
function renderModalRecords(dateStr) {
  const records = APP_STATE.records[dateStr];
  DOM.modalRecordsList.innerHTML = '';

  if (!records || records.length === 0) {
    console.log(`📋 [renderModalRecords] ${dateStr} 无记录`);
    DOM.modalRecords.classList.add('hidden');
    DOM.modalClearAll.classList.add('hidden');
    return;
  }

  console.log(`📋 [renderModalRecords] ${dateStr} 有 ${records.length} 条记录:`, records.map(r => r.fruit).join(', '));
  DOM.modalRecords.classList.remove('hidden');
  DOM.modalClearAll.classList.remove('hidden');

  // 按记录顺序渲染
  DOM.modalRecordsList.innerHTML = records.map((r, i) => {
    const fruit = getFruitByName(r.fruit);
    const emoji = fruit ? fruit.emoji : '🍎';
    const noteHtml = r.note ? `<span class="modal-record-note">"${escapeHTML(r.note)}"</span>` : '';
    return `
      <li class="modal-record-item" data-record-index="${i}" tabindex="0"
          aria-label="编辑${r.fruit}记录">
        <span class="modal-record-emoji">${emoji}</span>
        <span class="modal-record-info">
          <span class="modal-record-name">${r.fruit}</span>
          <span class="modal-record-detail">${r.quantity}${r.unit}</span>
          ${noteHtml}
        </span>
        <span class="modal-record-edit">✏️</span>
      </li>
    `;
  }).join('');

  // 绑定点击：编辑该条记录
  DOM.modalRecordsList.querySelectorAll('.modal-record-item').forEach(item => {
    item.addEventListener('click', () => {
      editRecord(parseInt(item.dataset.recordIndex));
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        item.click();
      }
    });
  });
}

/**
 * 编辑已有记录：将数据回填到表单
 */
function editRecord(index) {
  const dateStr = APP_STATE.selectedDate;
  const records = APP_STATE.records[dateStr];
  if (!records || index < 0 || index >= records.length) return;

  const record = records[index];
  APP_STATE.editingFruit = index;

  // 回填表单
  DOM.modalFruit.value = record.fruit;
  DOM.modalQuantity.value = record.quantity;
  DOM.modalUnit.value = record.unit;
  DOM.modalNote.value = record.note || '';

  // 显示编辑状态
  DOM.modalDelete.classList.remove('hidden');
  DOM.modalCancelEdit.classList.remove('hidden');
  DOM.modalEditingInfo.classList.remove('hidden');
  DOM.modalEditingFruit.textContent = record.fruit;
  DOM.modalSave.textContent = '💾 更新记录';

  // 滚动到表单
  DOM.checkinForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  DOM.modalFruit.focus();
}

/**
 * 取消编辑，回到新增模式
 */
function cancelEdit() {
  APP_STATE.editingFruit = null;
  DOM.modalFruit.value = '';
  DOM.modalQuantity.value = '1';
  DOM.modalUnit.value = '个';
  DOM.modalNote.value = '';
  DOM.modalDelete.classList.add('hidden');
  DOM.modalCancelEdit.classList.add('hidden');
  DOM.modalEditingInfo.classList.add('hidden');
  DOM.modalSave.textContent = '✅ 保存记录';
  DOM.modalFruit.focus();
}

/**
 * 关闭弹窗
 */
function closeCheckinModal() {
  console.log('🔔 [closeCheckinModal] 关闭弹窗');

  // 原生 dialog.close()
  if (typeof DOM.modal.close === 'function') {
    DOM.modal.close();
  }

  // 移除所有显示相关的 class
  DOM.modal.classList.add('hidden');
  DOM.modal.classList.remove('fallback-show');

  APP_STATE.selectedDate = null;
  APP_STATE.editingFruit = null;

  console.log('✅ [closeCheckinModal] 弹窗已关闭');
}

/**
 * 提交打卡记录（新增 / 更新）
 */
function handleCheckinSubmit(e) {
  e.preventDefault();
  console.log('🔔 [handleCheckinSubmit] 表单提交');

  const fruitName = DOM.modalFruit.value.trim();
  const quantity = parseFloat(DOM.modalQuantity.value);
  const unit = DOM.modalUnit.value;
  const note = DOM.modalNote.value.trim();

  console.log(`🔔 [handleCheckinSubmit] 数据: fruit="${fruitName}", qty=${quantity}, unit="${unit}", note="${note}"`);
  console.log(`🔔 [handleCheckinSubmit] 编辑模式: ${APP_STATE.editingFruit !== null ? `索引=${APP_STATE.editingFruit}` : '否(新增)'}`);

  // === 验证 ===
  if (!fruitName) {
    console.warn('⚠️ [handleCheckinSubmit] 验证失败: 水果名称为空');
    showToast('请选择或输入水果名称 🍎', 'warning');
    DOM.modalFruit.focus();
    return;
  }
  if (!getFruitByName(fruitName)) {
    console.warn(`⚠️ [handleCheckinSubmit] 验证: "${fruitName}" 不在水果库中`);
    if (!confirm(`「${fruitName}」不在水果库中，仍要记录吗？`)) {
      DOM.modalFruit.focus();
      return;
    }
  }
  if (isNaN(quantity) || quantity <= 0) {
    console.warn('⚠️ [handleCheckinSubmit] 验证失败: 数量无效');
    showToast('请输入有效数量（大于0）', 'warning');
    DOM.modalQuantity.focus();
    return;
  }

  const dateStr = APP_STATE.selectedDate;
  if (!dateStr) {
    console.error('❌ [handleCheckinSubmit] selectedDate 为空');
    return;
  }

  // === 构建记录对象 ===
  const fruit = getFruitByName(fruitName);
  const record = {
    fruitId: fruit ? fruit.id : fruitName.toLowerCase().replace(/\s+/g, '-'),
    fruit: fruitName,
    quantity,
    unit,
    note
  };
  console.log('🔔 [handleCheckinSubmit] 构建记录:', record);

  // 确保当天数组存在
  if (!APP_STATE.records[dateStr]) {
    APP_STATE.records[dateStr] = [];
    console.log(`🔔 [handleCheckinSubmit] 创建新日期条目: ${dateStr}`);
  }

  const records = APP_STATE.records[dateStr];

  // === 编辑模式：更新指定记录 ===
  if (APP_STATE.editingFruit !== null) {
    const idx = APP_STATE.editingFruit;
    records[idx] = record;
    console.log(`📝 [handleCheckinSubmit] 更新记录 [${idx}]: ${dateStr} ${fruitName} x${quantity}${unit}`);
  }
  // === 新增模式 ===
  else {
    const sameIdx = records.findIndex(r => r.fruit === fruitName);
    if (sameIdx >= 0) {
      records[sameIdx] = record;
      console.log(`📝 [handleCheckinSubmit] 合并记录: ${dateStr} ${fruitName} x${quantity}${unit}`);
    } else {
      records.push(record);
      console.log(`✅ [handleCheckinSubmit] 新增记录: ${dateStr} ${fruitName} x${quantity}${unit}`);
    }
  }

  console.log(`🔔 [handleCheckinSubmit] 当天记录数: ${APP_STATE.records[dateStr].length}`);

  saveRecords();
  closeCheckinModal();
  renderCalendar();
  updateReports();

  console.log('✅ [handleCheckinSubmit] 完成：保存→关闭→重新渲染');
}

/**
 * 删除单条记录（编辑模式下的删除按钮）
 */
function handleCheckinDelete() {
  const dateStr = APP_STATE.selectedDate;
  if (!dateStr) return;

  const records = APP_STATE.records[dateStr];
  if (!records) return;

  // 编辑模式 → 删除指定记录
  if (APP_STATE.editingFruit !== null) {
    const idx = APP_STATE.editingFruit;
    const target = records[idx];
    if (!target) return;

    if (!confirm(`确定删除 ${formatDateCN(dateStr)} 的「${target.fruit}」记录？`)) return;

    records.splice(idx, 1);
    if (records.length === 0) {
      delete APP_STATE.records[dateStr];
    }
    console.log(`🗑️ 已删除: ${dateStr} [${idx}] ${target.fruit}`);
  }
  // 新增模式 → 按水果名称删除
  else {
    const fruitName = DOM.modalFruit.value.trim();
    if (!fruitName) return;

    if (!confirm(`确定删除 ${formatDateCN(dateStr)} 的全部「${fruitName}」记录？`)) return;

    APP_STATE.records[dateStr] = records.filter(r => r.fruit !== fruitName);
    if (APP_STATE.records[dateStr].length === 0) {
      delete APP_STATE.records[dateStr];
    }
    console.log(`🗑️ 已删除: ${dateStr} 所有「${fruitName}」`);
  }

  saveRecords();
  closeCheckinModal();
  renderCalendar();
  updateReports();
}

/**
 * 清空当天的全部打卡记录
 */
function handleClearAllRecords() {
  const dateStr = APP_STATE.selectedDate;
  if (!dateStr) return;

  const recordCount = (APP_STATE.records[dateStr] || []).length;
  if (recordCount === 0) return;

  console.log(`🔔 [clearAll] 请求清空 ${dateStr} 的 ${recordCount} 条记录`);
  if (!confirm(`确定清空 ${formatDateCN(dateStr)} 的全部 ${recordCount} 条打卡记录？此操作不可恢复！`)) return;

  delete APP_STATE.records[dateStr];
  saveRecords();
  closeCheckinModal();
  renderCalendar();
  updateReports();
  console.log(`🗑️ [clearAll] 已清空: ${dateStr} 的全部记录`);
}

// ==========================================================
// 报表 Tab 切换
// ==========================================================
function switchReportTab(tabName) {
  console.log(`📊 [switchReportTab] 切换到: ${tabName}`);
  APP_STATE.activeReportTab = tabName;

  DOM.reportTabs.forEach(tab => {
    const isActive = tab.dataset.tab === tabName;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive);
  });

  document.querySelectorAll('.report-content').forEach(panel => {
    panel.classList.remove('active');
  });
  const targetPanel = document.getElementById(`${tabName}-report`);
  if (targetPanel) {
    targetPanel.classList.add('active');
  }

  updateReports();
}

// ==========================================================
// 图表实例管理（防止内存泄漏）
// ==========================================================
let chartInstances = {};   // { 'weekly-top': Chart, 'weekly-cal': Chart, ... }

function destroyChart(key) {
  if (chartInstances[key]) {
    chartInstances[key].destroy();
    delete chartInstances[key];
  }
}

function destroyAllCharts() {
  Object.keys(chartInstances).forEach(key => destroyChart(key));
}

// ==========================================================
// 报表更新入口
// ==========================================================
function updateReports() {
  console.log('📊 [updateReports] 当前tab:', APP_STATE.activeReportTab);
  if (APP_STATE.activeReportTab === 'weekly') {
    updateWeeklyReport();
  } else {
    updateMonthlyReport();
  }
}

// ==========================================================
// 周报
// ==========================================================
function updateWeeklyReport() {
  console.log('📊 [updateWeeklyReport] ===== 开始计算周报 =====');

  const stats = calculateWeeklyStats();

  // --- 更新统计卡片 ---
  setText('weekly-days', stats.days);
  setText('weekly-types', stats.types);
  setText('weekly-calories', stats.calories);
  setText('weekly-streak', stats.streak);

  console.log('📊 [updateWeeklyReport] 统计结果:', {
    '打卡天数': stats.days,
    '水果种类': stats.types,
    '总热量(kcal)': stats.calories,
    '连续打卡': stats.streak,
    '本周日期范围': `${stats.weekStart} ~ ${stats.weekEnd}`,
    '每日数据': stats.dailyData,
    '水果排行TOP3': stats.topFruits,
  });

  // --- 渲染图表 ---
  renderWeeklyCharts(stats);
}

function renderWeeklyCharts(stats) {
  // Chart.js 未加载时的降级处理
  if (typeof Chart === 'undefined') {
    console.warn('⚠️ [renderWeeklyCharts] Chart.js 未加载，跳过图表渲染');
    return;
  }

  const hasData = stats.days > 0;

  // --- 水果TOP3 柱状图 ---
  const topContainer = document.getElementById('weekly-top-chart').parentElement;
  destroyChart('weekly-top');

  if (!hasData || stats.topFruits.length === 0) {
    showChartEmpty(topContainer, '暂无打卡数据\n快去记录今天的水果吧 🍎');
  } else {
    hideChartEmpty(topContainer);
    const topCtx = document.getElementById('weekly-top-chart').getContext('2d');
    const labels = stats.topFruits.map(f => f.name);
    const values = stats.topFruits.map(f => f.count);
    const bgColors = [
      'rgba(255, 182, 193, 0.7)', 'rgba(152, 251, 152, 0.7)',
      'rgba(255, 229, 180, 0.7)',
    ];

    chartInstances['weekly-top'] = new Chart(topCtx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: '食用次数',
          data: values,
          backgroundColor: bgColors.slice(0, labels.length),
          borderColor: bgColors.slice(0, labels.length).map(c => c.replace('0.7', '1')),
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.raw} 次`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, precision: 0 },
            grid: { color: 'rgba(240, 224, 208, 0.5)' }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
    console.log('📊 [renderWeeklyCharts] TOP3柱状图已渲染:', labels, values);
  }

  // --- 每日热量趋势 折线图 ---
  const calContainer = document.getElementById('weekly-calories-chart').parentElement;
  destroyChart('weekly-cal');

  if (!hasData) {
    showChartEmpty(calContainer, '暂无热量数据');
  } else {
    hideChartEmpty(calContainer);
    const calCtx = document.getElementById('weekly-calories-chart').getContext('2d');
    const dayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const calData = stats.dailyData.map(d => d.calories);

    chartInstances['weekly-cal'] = new Chart(calCtx, {
      type: 'line',
      data: {
        labels: dayLabels,
        datasets: [{
          label: '热量 (kcal)',
          data: calData,
          borderColor: 'rgba(255, 154, 174, 1)',
          backgroundColor: 'rgba(255, 182, 193, 0.15)',
          borderWidth: 3,
          pointBackgroundColor: calData.map(v => v > 0 ? 'rgba(255, 154, 174, 1)' : 'rgba(200,200,200,1)'),
          pointRadius: calData.map(v => v > 0 ? 5 : 3),
          pointHoverRadius: 7,
          fill: true,
          tension: 0.35,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.raw} kcal`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(240, 224, 208, 0.5)' },
            title: { display: true, text: 'kcal' }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
    console.log('📊 [renderWeeklyCharts] 每日热量折线图已渲染:', dayLabels, calData);
  }
}

// ==========================================================
// 月报
// ==========================================================
function updateMonthlyReport() {
  console.log('📊 [updateMonthlyReport] ===== 开始计算月报 =====');

  const stats = calculateMonthlyStats();

  setText('monthly-days', stats.days);
  setText('monthly-types', stats.types);
  setText('monthly-calories', stats.calories);
  setText('monthly-trend', stats.trend);

  console.log('📊 [updateMonthlyReport] 统计结果:', {
    '打卡天数': stats.days,
    '水果种类': stats.types,
    '总热量(kcal)': stats.calories,
    '环比趋势': stats.trend,
    '水果频次': stats.fruitFrequency,
  });

  renderMonthlyCharts(stats);
}

function renderMonthlyCharts(stats) {
  if (typeof Chart === 'undefined') {
    console.warn('⚠️ [renderMonthlyCharts] Chart.js 未加载，跳过图表渲染');
    return;
  }

  const hasData = stats.days > 0;

  // --- 水果频次 饼图 ---
  const pieContainer = document.getElementById('monthly-pie-chart').parentElement;
  destroyChart('monthly-pie');

  if (!hasData || stats.fruitFrequency.length === 0) {
    showChartEmpty(pieContainer, '暂无打卡数据\n快去记录吧 🍎');
  } else {
    hideChartEmpty(pieContainer);
    const pieCtx = document.getElementById('monthly-pie-chart').getContext('2d');
    const labels = stats.fruitFrequency.map(f => f.name);
    const values = stats.fruitFrequency.map(f => f.count);
    const colors = [
      'rgba(255, 182, 193, 0.75)', 'rgba(152, 251, 152, 0.75)',
      'rgba(255, 229, 180, 0.75)', 'rgba(255, 160, 122, 0.75)',
      'rgba(135, 206, 250, 0.75)', 'rgba(221, 160, 221, 0.75)',
      'rgba(255, 215, 0, 0.75)',   'rgba(144, 238, 144, 0.75)',
    ];

    chartInstances['monthly-pie'] = new Chart(pieCtx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors.slice(0, labels.length),
          borderColor: '#fff',
          borderWidth: 2,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 16, usePointStyle: true, pointStyleWidth: 10 }
          }
        }
      }
    });
    console.log('📊 [renderMonthlyCharts] 饼图已渲染:', labels, values);
  }

  // --- 营养雷达图 ---
  const radarContainer = document.getElementById('monthly-radar-chart').parentElement;
  destroyChart('monthly-radar');

  if (!hasData) {
    showChartEmpty(radarContainer, '暂无营养数据');
  } else {
    hideChartEmpty(radarContainer);
    const radarCtx = document.getElementById('monthly-radar-chart').getContext('2d');
    const nutrientTotals = stats.nutrientTotals;
    const nutrientLabels = Object.keys(nutrientTotals);
    const nutrientValues = Object.values(nutrientTotals);

    chartInstances['monthly-radar'] = new Chart(radarCtx, {
      type: 'radar',
      data: {
        labels: nutrientLabels.slice(0, 6),
        datasets: [{
          label: '营养摄入次数',
          data: nutrientValues.slice(0, 6),
          backgroundColor: 'rgba(152, 251, 152, 0.2)',
          borderColor: 'rgba(152, 200, 152, 1)',
          borderWidth: 2,
          pointBackgroundColor: 'rgba(152, 200, 152, 1)',
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            ticks: { stepSize: 1, precision: 0, display: false }
          }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
    console.log('📊 [renderMonthlyCharts] 雷达图已渲染:', nutrientLabels.slice(0,6), nutrientValues.slice(0,6));
  }
}

// ==========================================================
// 图表空状态
// ==========================================================
function showChartEmpty(container, message) {
  // 隐藏 canvas
  const canvas = container.querySelector('canvas');
  if (canvas) canvas.style.display = 'none';

  // 显示空状态消息（避免重复创建）
  let emptyEl = container.querySelector('.chart-empty');
  if (!emptyEl) {
    emptyEl = document.createElement('div');
    emptyEl.className = 'chart-empty';
    container.appendChild(emptyEl);
  }
  emptyEl.textContent = message;
  emptyEl.style.display = 'flex';
}

function hideChartEmpty(container) {
  const canvas = container.querySelector('canvas');
  if (canvas) canvas.style.display = '';

  const emptyEl = container.querySelector('.chart-empty');
  if (emptyEl) emptyEl.style.display = 'none';
}

// ==========================================================
// 统计计算
// ==========================================================

/**
 * 计算本周统计数据
 */
function calculateWeeklyStats() {
  const now = new Date();
  const dayOfWeek = now.getDay();   // 0=周日
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const weekStart = formatDateStr(monday.getFullYear(), monday.getMonth() + 1, monday.getDate());
  const weekEnd   = formatDateStr(sunday.getFullYear(), sunday.getMonth() + 1, sunday.getDate());

  console.log(`📊 [calculateWeeklyStats] 本周范围: ${weekStart} ~ ${weekEnd}`);

  let days = 0;
  let fruitCountMap = {};    // { '苹果': 次数 }
  let totalCalories = 0;
  let streak = 0;
  let dailyData = [];        // [{ dateStr, calories, records }]

  // 遍历周一到周日
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = formatDateStr(d.getFullYear(), d.getMonth() + 1, d.getDate());
    const records = APP_STATE.records[dateStr];
    let dayCalories = 0;

    if (records && records.length > 0) {
      days++;
      console.log(`📊   ${dateStr}: ${records.length}条记录 → ${records.map(r => `${r.fruit}x${r.quantity}${r.unit}`).join(', ')}`);
      records.forEach(r => {
        fruitCountMap[r.fruit] = (fruitCountMap[r.fruit] || 0) + 1;
        const fruit = getFruitByName(r.fruit);
        if (fruit) {
          const cal = calculateRecordCalories(fruit, r.quantity, r.unit);
          totalCalories += cal;
          dayCalories += cal;
        }
      });
    }
    dailyData.push({ dateStr, calories: Math.round(dayCalories), recordCount: records ? records.length : 0 });
  }

  // TOP3 排行
  const topFruits = Object.entries(fruitCountMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));

  console.log(`📊 [calculateWeeklyStats] TOP3: ${topFruits.map(f => `${f.name}(${f.count}次)`).join(', ') || '(无)'}`);

  // 连续打卡天数（从今天往前数）
  let checkDate = new Date(now);
  while (true) {
    const ds = formatDateStr(checkDate.getFullYear(), checkDate.getMonth() + 1, checkDate.getDate());
    const recs = APP_STATE.records[ds];
    if (recs && recs.length > 0) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  const totalRecords = Object.values(fruitCountMap).reduce((s, c) => s + c, 0);
  console.log(`📊 [calculateWeeklyStats] 汇总: ${days}天打卡, ${Object.keys(fruitCountMap).length}种水果, ${totalRecords}条记录, ${Math.round(totalCalories)}kcal, 连续${streak}天`);

  return {
    days,
    types: Object.keys(fruitCountMap).length,
    calories: Math.round(totalCalories),
    streak,
    weekStart,
    weekEnd,
    dailyData,
    topFruits,
    fruitCountMap,
    totalRecords,
  };
}

/**
 * 计算本月统计数据
 */
function calculateMonthlyStats() {
  const year = APP_STATE.currentYear;
  const month = APP_STATE.currentMonth;

  console.log(`📊 [calculateMonthlyStats] 本月: ${year}年${month}月`);

  let days = 0;
  let fruitCountMap = {};
  let totalCalories = 0;
  let nutrientTotals = {};   // { '维生素C': 出现次数 }

  const daysInMonth = new Date(year, month, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatDateStr(year, month, day);
    const records = APP_STATE.records[dateStr];

    if (records && records.length > 0) {
      days++;
      records.forEach(r => {
        fruitCountMap[r.fruit] = (fruitCountMap[r.fruit] || 0) + 1;
        const fruit = getFruitByName(r.fruit);
        if (fruit) {
          totalCalories += calculateRecordCalories(fruit, r.quantity, r.unit);

          // 统计营养成分出现次数（用于雷达图）
          fruit.nutrients.forEach(n => {
            const key = n.length > 5 ? n.replace(/（.*）/, '').trim() : n;
            nutrientTotals[key] = (nutrientTotals[key] || 0) + 1;
          });
        }
      });
    }
  }

  // 水果频次排行
  const fruitFrequency = Object.entries(fruitCountMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count }));

  // 环比上月（简化：比较记录天数）
  let trend = '-';
  if (month === 1) {
    // 跨年对比（暂简化为 - ）
  } else {
    const prevDaysInMonth = new Date(year, month - 1, 0).getDate();
    let prevDays = 0;
    for (let day = 1; day <= prevDaysInMonth; day++) {
      const dateStr = formatDateStr(year, month - 1, day);
      if (APP_STATE.records[dateStr] && APP_STATE.records[dateStr].length > 0) {
        prevDays++;
      }
    }
    if (prevDays > 0) {
      const pct = Math.round(((days - prevDays) / prevDays) * 100);
      trend = pct >= 0 ? `↑ ${pct}%` : `↓ ${Math.abs(pct)}%`;
    } else if (days > 0) {
      trend = '🆕 新增';
    }
  }

  // 营养排序（取TOP6用于雷达图）
  const sortedNutrients = Object.entries(nutrientTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const nutrientTotalsSorted = Object.fromEntries(sortedNutrients);

  console.log(`📊 [calculateMonthlyStats] 汇总: ${days}天, ${Object.keys(fruitCountMap).length}种水果, ${fruitFrequency.length}种有记录, ${Math.round(totalCalories)}kcal, 趋势:${trend}`);

  return {
    days,
    types: Object.keys(fruitCountMap).length,
    calories: Math.round(totalCalories),
    trend,
    fruitFrequency,
    nutrientTotals: nutrientTotalsSorted,
  };
}

/**
 * 安全设置文本内容
 */
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

// ==========================================================
// 事件绑定
// ==========================================================
function bindEvents() {
  // ------ 搜索 ------
  DOM.searchInput.addEventListener('input', debounce(handleSearch, 250));
  DOM.searchBtn.addEventListener('click', handleSearch);
  DOM.searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  });

  // ------ 月份切换 ------
  DOM.prevMonthBtn.addEventListener('click', goToPrevMonth);
  DOM.nextMonthBtn.addEventListener('click', goToNextMonth);

  // 键盘 ← → 切换月份（焦点不在输入框时）
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft') goToPrevMonth();
    if (e.key === 'ArrowRight') goToNextMonth();
  });

  // ------ 弹窗：打开/关闭 ------
  DOM.modalClose.addEventListener('click', closeCheckinModal);

  // 点击遮罩关闭（仅 fallback 模式，原生 dialog 由浏览器处理）
  DOM.modal.addEventListener('click', (e) => {
    if (e.target === DOM.modal && DOM.modal.classList.contains('fallback-show')) {
      console.log('🖱️ [modal] 点击遮罩关闭');
      closeCheckinModal();
    }
  });

  // ESC 关闭（原生 dialog 会自动处理；这里做兜底）
  DOM.modal.addEventListener('cancel', (e) => {
    // dialog 的 cancel 事件（Esc 触发）—— 允许关闭但先记录
    console.log('⌨️ [modal] dialog cancel 事件 (Esc)');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !DOM.modal.classList.contains('hidden')) {
      console.log('⌨️ [modal] Esc 关闭');
      // 原生 dialog.showModal 会自动处理，这里处理 fallback 模式
      if (DOM.modal.classList.contains('fallback-show')) {
        e.preventDefault();
        closeCheckinModal();
      }
    }
  });

  // ------ 弹窗：表单提交 ------
  DOM.checkinForm.addEventListener('submit', handleCheckinSubmit);

  // ------ 弹窗：删除 / 清空 ------
  DOM.modalDelete.addEventListener('click', handleCheckinDelete);
  DOM.modalClearAll.addEventListener('click', handleClearAllRecords);

  // ------ 弹窗：取消编辑 ------
  DOM.modalCancelEdit.addEventListener('click', cancelEdit);

  // ------ 弹窗：数量步进器 ------
  DOM.stepperMinus.addEventListener('click', () => {
    const input = DOM.modalQuantity;
    const val = parseFloat(input.value) || 0;
    if (val > 0.1) {
      input.value = (Math.round((val - 0.5) * 10) / 10).toFixed(1);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  DOM.stepperPlus.addEventListener('click', () => {
    const input = DOM.modalQuantity;
    const val = parseFloat(input.value) || 0;
    input.value = (Math.round((val + 0.5) * 10) / 10).toFixed(1);
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // ------ 弹窗：水果选择 → 智能推荐单位 ------
  DOM.modalFruit.addEventListener('input', () => {
    const fruitName = DOM.modalFruit.value.trim();
    if (fruitName && getFruitByName(fruitName)) {
      const defaultUnit = getDefaultUnit(fruitName);
      // 仅在新增模式（非编辑）时自动切换单位
      if (APP_STATE.editingFruit === null) {
        DOM.modalUnit.value = defaultUnit;
      }
    }
  });
  DOM.modalFruit.addEventListener('change', () => {
    // 用户从 datalist 选择后也触发一次
    const fruitName = DOM.modalFruit.value.trim();
    if (fruitName && getFruitByName(fruitName) && APP_STATE.editingFruit === null) {
      DOM.modalUnit.value = getDefaultUnit(fruitName);
    }
  });

  // ------ 报表 Tab 切换 ------
  DOM.reportTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      switchReportTab(tab.dataset.tab);
    });
  });

  // ------ 初始报表 ------
  updateReports();
}

// ==========================================================
// 工具函数
// ==========================================================

/**
 * 防抖
 */
function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * HTML 转义
 */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * 轻量 Toast 提示（避免使用 alert）
 */
function showToast(message, type = 'info') {
  // 移除已有 toast
  const existing = document.querySelector('.app-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `app-toast toast-${type}`;
  toast.textContent = message;
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);

  // 触发动画
  requestAnimationFrame(() => toast.classList.add('show'));

  // 2.5秒后自动消失
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ==========================================================
// 启动应用
// ==========================================================
document.addEventListener('DOMContentLoaded', () => {
  initFruitLibrary();
  init();
});
