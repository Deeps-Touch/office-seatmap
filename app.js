/* 工位图鉴 · Office Seatmap
   纯静态、无依赖。姓名保存在当前浏览器的 localStorage，不向任何服务器发送数据。 */
(function () {
  'use strict';

  var TOTAL = 25;
  var MAX_NAME = 16;
  var STORAGE_KEY = 'seatmap.office.v1';

  var GROUPS = [
    { band: 'band-a', seats: [1, 2, 3, 4] },
    { band: 'band-b', seats: [5, 6, 7, 8, 9, 10, 11, 12] },
    { band: 'band-c', seats: [13, 14, 15, 16, 17, 18, 19, 20] },
    { band: 'band-d', seats: [21, 22, 23, 24, 25] }
  ];

  // 岗位：剪辑（蓝）、AI剪辑（紫）、文案（橙）。只用于样式映射，数据里的岗位文字仍以 roster.json 为准
  var ROLE_META = {
    '剪辑': { key: 'edit' },
    'AI剪辑': { key: 'ai' },
    '文案': { key: 'copy' }
  };

  // 仅用于「填入示例」时给示例姓名配上岗位，正式岗位来自 roster.json
  var ROLE_BY_SEAT = {
    1: 'AI剪辑', 2: 'AI剪辑', 3: 'AI剪辑', 4: 'AI剪辑', 5: 'AI剪辑',
    6: '剪辑', 7: '剪辑', 8: '剪辑', 9: 'AI剪辑',
    10: '剪辑', 11: '剪辑', 12: '剪辑', 13: '文案',
    14: '剪辑', 15: '剪辑', 16: '剪辑', 17: '文案',
    18: '剪辑', 19: '剪辑', 20: '剪辑', 21: 'AI剪辑',
    22: '文案', 23: '文案', 24: '文案', 25: '文案'
  };

  // 示例只用于演示版式，留了 7 个空位展示“空位”状态
  var DEMO = {
    1: '林小满', 2: '周予安', 3: '陈一鸣',
    5: '江野', 6: '顾南乔', 7: '许知意',
    9: '唐可可', 10: '陆景行', 11: '夏栀',
    13: '宋清和', 14: '温以宁', 15: '贺川',
    17: '叶知秋', 18: '秦朗', 19: '方既明',
    21: '谢云舒', 22: '何遇', 23: '孟夏'
  };

  // 剪辑制作序号表（本地小工具）：默认 12 位剪辑人员，可增删改名、填序号、复制截图/表格
  var CREW_KEY = 'seatmap.crew.v1';
  var DEFAULT_PROJECT = '启境嘉年华';
  var FALLBACK_CREW = ['袁强', '张子扬', '游志豪', '舒磊', '张瑶斌', '陈礼坤', '张术', '任谌标', '李龙霞', '刘轩', '万丽玲', '雷盈盈'];
  var MAX_CREW_NAME = 16;
  var MAX_CREW_NUM = 30;
  var MAX_PROJECT = 24;

  var state = {
    seats: {},
    roles: {},
    officialCrew: [],
    updatedAt: null,
    storageOk: true,
    remoteSig: ''
  };

  var seatEls = {};
  var searchQuery = '';
  var hoveredSeat = null;
  var editingSeat = null;
  var lastFocused = null;
  var confirmAction = null;
  var confirmReturnFocus = null;
  var helpReturnFocus = null;
  var composing = false;
  var crewState = { project: DEFAULT_PROJECT, rows: [] };
  var crewLoaded = false;
  var crewReturnFocus = null;

  function $(id) { return document.getElementById(id); }

  var el = {
    topCount: $('topCount'),
    topTicks: $('topTicks'),
    savePill: $('savePill'),
    saveText: $('saveText'),
    btnExportTop: $('btnExportTop'),
    btnCrew: $('btnCrew'),
    btnHelp: $('btnHelp'),

    fillCount: $('fillCount'),
    occRing: $('occRing'),
    occPct: $('occPct'),
    tickTrack: $('tickTrack'),
    occNote: $('occNote'),
    btnDemoInline: $('btnDemoInline'),
    searchInput: $('searchInput'),
    searchClear: $('searchClear'),
    rosterMeta: $('rosterMeta'),
    roster: $('roster'),
    rosterMore: $('rosterMore'),
    rosterEmpty: $('rosterEmpty'),

    btnWhy: $('btnWhy'),
    storeBadge: $('storeBadge'),
    storeBadgeText: $('storeBadgeText'),
    storeNoteText: $('storeNoteText'),
    btnExport: $('btnExport'),
    btnImport: $('btnImport'),
    btnShare: $('btnShare'),
    btnCsv: $('btnCsv'),
    btnDemo: $('btnDemo'),
    btnClearAll: $('btnClearAll'),

    stage: $('stage'),
    plan: $('plan'),
    snapshotBanner: $('snapshotBanner'),
    snapshotText: $('snapshotText'),
    btnCloseBanner: $('btnCloseBanner'),
    btnFullscreen: $('btnFullscreen'),
    fullscreenLabel: $('fullscreenLabel'),

    editorLayer: $('editorLayer'),
    editorForm: $('editorForm'),
    editorNo: $('editorNo'),
    editorStatus: $('editorStatus'),
    editorStatusText: $('editorStatusText'),
    editorRole: $('editorRole'),
    editorTitle: $('editorTitle'),
    editorSub: $('editorSub'),
    editorInput: $('editorInput'),
    editorCount: $('editorCount'),
    btnClearSeat: $('btnClearSeat'),
    btnCancelEdit: $('btnCancelEdit'),
    btnSaveNext: $('btnSaveNext'),
    btnSaveSeat: $('btnSaveSeat'),

    helpLayer: $('helpLayer'),
    crewLayer: $('crewLayer'),
    crewCard: $('crewCard'),
    crewProject: $('crewProject'),
    crewMeasure: $('crewMeasure'),
    crewTitlePrefix: $('crewTitlePrefix'),
    crewBody: $('crewBody'),
    crewCount: $('crewCount'),
    btnCrewShot: $('btnCrewShot'),
    btnCrewTable: $('btnCrewTable'),
    btnCrewAdd: $('btnCrewAdd'),
    btnCrewReset: $('btnCrewReset'),
    btnCrewDownload: $('btnCrewDownload'),
    confirmLayer: $('confirmLayer'),
    confirmTitle: $('confirmTitle'),
    confirmMessage: $('confirmMessage'),
    confirmCancel: $('confirmCancel'),
    confirmOk: $('confirmOk'),

    fileInput: $('fileInput'),
    toastStack: $('toastStack'),
    searchKbd: document.querySelector('.search-box kbd')
  };

  /* ── 小工具 ─────────────────────────────────────────────────────────── */

  function padSeat(n) { return String(n).padStart(2, '0'); }
  function pad2(n) { return String(n).padStart(2, '0'); }

  function cleanName(value) {
    return Array.from(String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .replace(/\s+/g, ' '))
      .slice(0, MAX_NAME)
      .join('')
      .trim();
  }

  function cleanCrewText(value, max) {
    return Array.from(String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim())
      .slice(0, max)
      .join('')
      .trim();
  }

  function sanitizeCrewNames(raw) {
    if (!Array.isArray(raw)) return [];
    var out = [];
    raw.forEach(function (v) {
      if (typeof v === 'string') {
        var name = cleanName(v);
        if (name) out.push(name);
      }
    });
    return out.slice(0, TOTAL);
  }

  function crewFromRoster(seatsObj, rolesObj) {
    var out = [];
    for (var n = 1; n <= TOTAL; n++) {
      if (rolesObj[n] === '剪辑' && seatsObj[n]) out.push(seatsObj[n]);
    }
    return out;
  }

  function sanitizeSeats(raw) {
    var out = {};
    var count = 0;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { seats: out, count: count };
    for (var n = 1; n <= TOTAL; n++) {
      var v = raw[n];
      if (typeof v !== 'string') {
        var sv = raw[String(n)];
        if (typeof sv === 'string') v = sv; else continue;
      }
      var name = cleanName(v);
      if (name) {
        out[n] = name;
        count++;
      }
    }
    return { seats: out, count: count };
  }

  function orderedSeats() {
    var out = {};
    for (var n = 1; n <= TOTAL; n++) {
      if (state.seats[n]) out[n] = state.seats[n];
    }
    return out;
  }

  function roleKey(role) {
    var meta = ROLE_META[role];
    return meta ? meta.key : '';
  }

  function sanitizeRoles(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (var n = 1; n <= TOTAL; n++) {
      var v = raw[n];
      if (typeof v !== 'string') {
        var sv = raw[String(n)];
        if (typeof sv === 'string') v = sv; else continue;
      }
      v = v.trim();
      if (ROLE_META[v]) out[n] = v;
    }
    return out;
  }

  function orderedRolesFrom(rolesObj) {
    var out = {};
    for (var n = 1; n <= TOTAL; n++) {
      if (rolesObj[n]) out[n] = rolesObj[n];
    }
    return out;
  }

  function orderedRoles() { return orderedRolesFrom(state.roles); }

  function filledCount() { return Object.keys(state.seats).length; }

  function fmtSaved(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var now = new Date();
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (d.toDateString() === now.toDateString()) return '已保存 · ' + hm;
    return '已保存 · ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
  }

  function dateStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function toast(message, type) {
    if (!el.toastStack) return;
    while (el.toastStack.children.length >= 3) el.toastStack.firstElementChild.remove();
    var node = document.createElement('div');
    node.className = 'toast' + (type === 'error' ? ' is-error' : '');
    node.textContent = message;
    el.toastStack.appendChild(node);
    window.setTimeout(function () {
      node.classList.add('is-out');
      window.setTimeout(function () { node.remove(); }, 220);
    }, type === 'error' ? 4200 : 3000);
  }

  function isTypingTarget(target) {
    if (!target) return false;
    var tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  /* ── 本地存储 ───────────────────────────────────────────────────────── */

  function loadFromStorage() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.seats = {};
        state.roles = {};
        state.officialCrew = [];
        state.updatedAt = null;
        state.remoteSig = '';
        return;
      }
      var data = JSON.parse(raw);
      var parsed = sanitizeSeats(data && data.seats ? data.seats : data);
      state.seats = parsed.seats;
      state.roles = sanitizeRoles(data && data.roles ? data.roles : null);
      state.officialCrew = sanitizeCrewNames(data && data.officialCrew);
      state.updatedAt = Number(data && data.updatedAt) || null;
      state.remoteSig = (data && typeof data.remoteSig === 'string') ? data.remoteSig : '';
      if (!state.updatedAt && parsed.count) state.updatedAt = Date.now();
      state.storageOk = true;
    } catch (err) {
      if (err && err.name === 'SyntaxError') {
        state.seats = {};
        state.roles = {};
        state.officialCrew = [];
        state.updatedAt = null;
        state.remoteSig = '';
      } else {
        state.storageOk = false;
      }
    }
  }

  function persist() {
    state.updatedAt = Date.now();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        v: 1,
        updatedAt: state.updatedAt,
        remoteSig: state.remoteSig || '',
        seats: orderedSeats(),
        roles: orderedRoles(),
        officialCrew: state.officialCrew || []
      }));
      state.storageOk = true;
    } catch (err) {
      var wasOk = state.storageOk;
      state.storageOk = false;
      if (wasOk) toast('浏览器本地存储不可用，改动只在本次打开有效。请用「导出备份」保存。', 'error');
    }
  }

  /* ── 公开名单（GitHub 仓库里的 roster.json） ───────────────────────── */

  function rosterSignature(version, seatsObj, rolesObj) {
    var ordered = {};
    for (var n = 1; n <= TOTAL; n++) {
      if (seatsObj[n]) ordered[n] = seatsObj[n];
    }
    return String(version) + '|' + JSON.stringify(ordered) + '|' + JSON.stringify(orderedRolesFrom(rolesObj || {}));
  }

  function updateStoreNote(hasOfficial, version, count) {
    if (hasOfficial) {
      var vLabel = version > 0 ? ' v' + version : '';
      el.storeBadge.classList.add('is-synced');
      el.storeBadgeText.textContent = '仓库名单' + vLabel;
      el.storeBadge.title = '公开名单来自 GitHub 仓库的 roster.json，每次打开自动读取最新版本';
      el.storeNoteText.textContent = '公开名单来自 GitHub 仓库（' + vLabel.trim() + (vLabel ? '，' : '') + count + ' 个工位）。你的手动修改先存在本机，下次官方更新时会覆盖。';
    } else {
      el.storeBadge.classList.remove('is-synced');
      el.storeBadgeText.textContent = '仅本机';
      el.storeBadge.removeAttribute('title');
      el.storeNoteText.textContent = '姓名只保存在当前浏览器，不会自动同步到其他电脑。';
    }
  }

  function syncPublishedRoster(options) {
    options = options || {};
    if (window.location.protocol === 'file:' || typeof window.fetch !== 'function') return;
    fetch('roster.json?t=' + Date.now(), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) return;
      var version = Number(data.version) || 0;
      var parsed = sanitizeSeats(data.seats);
      var roles = sanitizeRoles(data.roles);
      // 仓库里还是空白占位名单（version 0 且没人名）时，不覆盖大家在本机手填的内容
      if (version <= 0 && parsed.count === 0) {
        if (!options.baselineOnly) updateStoreNote(false, 0, 0);
        return;
      }
      var sig = rosterSignature(version, parsed.seats, roles);

      // 正在看分享快照时：只记下当前官方版本号，不覆盖快照；
      // 这样刷新后仍是快照，等官方发布下一版才会被新官方名单覆盖。
      if (options.baselineOnly) {
        if (sig !== state.remoteSig) {
          state.remoteSig = sig;
          persist();
        }
        return;
      }

      updateStoreNote(true, version, parsed.count);
      if (sig !== state.remoteSig) {
        state.seats = parsed.seats;
        state.roles = roles;
        var officialCrew = crewFromRoster(parsed.seats, roles);
        if (officialCrew.length) state.officialCrew = officialCrew;
        state.remoteSig = sig;
        persist();
        renderAll();
        toast('已同步公开名单' + (version > 0 ? '（v' + version + '）' : '') + '：' + parsed.count + ' 个工位');
      }
    }).catch(function () {
      // 离线、本地文件或名单文件暂时不可用时，安静回退到本机数据
    });
  }

  /* ── 构建工位与刻度 ─────────────────────────────────────────────────── */

  function buildTicks() {
    for (var i = 0; i < TOTAL; i++) {
      el.tickTrack.appendChild(document.createElement('i'));
      el.topTicks.appendChild(document.createElement('i'));
    }
  }

  function buildSeats() {
    GROUPS.forEach(function (group) {
      var band = el.plan.querySelector('.' + group.band);
      if (!band) return;
      group.seats.forEach(function (n) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seat';
        btn.dataset.seat = String(n);
        btn.innerHTML =
          '<span class="seat-top">' +
            '<span class="seat-id">' +
              '<svg class="seat-mon" viewBox="0 0 20 15" fill="none" aria-hidden="true">' +
                '<rect class="scr" x="1.5" y="1.5" width="17" height="10" rx="2.2" stroke="currentColor" stroke-width="1.7"/>' +
                '<path d="M10 11.5V14M6.5 14h7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
              '</svg>' +
              '<span class="seat-no">' + padSeat(n) + '</span>' +
            '</span>' +
            '<span class="led" aria-hidden="true"></span>' +
            '<span class="seat-role" aria-hidden="true"></span>' +
          '</span>' +
          '<span class="seat-name is-empty">空位</span>' +
          '<span class="seat-sub">点击登记</span>';
        band.appendChild(btn);
        seatEls[n] = btn;
      });
    });
  }

  /* ── 渲染 ───────────────────────────────────────────────────────────── */

  function renderSeat(n) {
    var btn = seatEls[n];
    if (!btn) return;
    var name = state.seats[n] || '';
    var role = name ? (state.roles[n] || '') : '';
    var rk = roleKey(role);

    btn.classList.toggle('is-filled', !!name);
    btn.classList.remove('role-edit', 'role-ai', 'role-copy');
    btn.classList.toggle('has-role', !!rk);
    if (rk) btn.classList.add('role-' + rk);

    var roleEl = btn.querySelector('.seat-role');
    if (roleEl) roleEl.textContent = rk ? role : '';

    var nameEl = btn.querySelector('.seat-name');
    var subEl = btn.querySelector('.seat-sub');
    var len = Array.from(name).length;
    var cls = 'seat-name';
    if (name) {
      if (len > 8) cls += ' len-small';
      else if (len > 4) cls += ' len-mid';
    } else {
      cls += ' is-empty';
    }
    nameEl.className = cls;
    nameEl.textContent = name || '空位';
    subEl.textContent = name ? '点击改名' : '点击登记';

    var roleText = rk ? ' · ' + role : '';
    btn.title = '工位 ' + padSeat(n) + (name ? ' · ' + name + roleText : ' · 空位') + '（点击' + (name ? '改名' : '登记') + '）';
    btn.setAttribute('aria-label', '工位 ' + padSeat(n) + '，' + (name || '空位') + (rk ? '，' + role : '') + '，点击' + (name ? '修改' : '登记') + '姓名');
  }

  function buildRoster() {
    setHoverSeat(null);
    var prevScroll = el.roster.scrollTop;
    var frag = document.createDocumentFragment();
    for (var n = 1; n <= TOTAL; n++) {
      var name = state.seats[n] || '';
      var role = name ? (state.roles[n] || '') : '';
      var rk = roleKey(role);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'roster-item ' + (name ? 'is-filled' : 'is-empty') + (rk ? ' role-' + rk : '');
      btn.dataset.seat = String(n);

      var no = document.createElement('span');
      no.className = 'r-no';
      no.textContent = padSeat(n);

      var nm = document.createElement('span');
      nm.className = 'r-name';
      nm.textContent = name || '空位';

      var dot = document.createElement('span');
      dot.className = 'r-dot';
      dot.setAttribute('aria-hidden', 'true');

      btn.append(no, nm, dot);
      btn.title = '工位 ' + padSeat(n) + (name ? ' · ' + name + (rk ? ' · ' + role : '') : ' · 空位');
      btn.setAttribute('aria-label', '工位 ' + padSeat(n) + '，' + (name || '空位') + (rk ? '，' + role : '') + '，点击' + (name ? '修改' : '登记'));
      frag.appendChild(btn);
    }
    el.roster.replaceChildren(frag);
    el.roster.scrollTop = prevScroll;
  }

  function updateStats() {
    var filled = filledCount();
    var pct = Math.round(filled / TOTAL * 100);

    el.fillCount.textContent = String(filled);
    el.occPct.textContent = pct + '%';
    el.occRing.style.setProperty('--p', String(pct));
    el.topCount.textContent = String(filled);

    for (var n = 1; n <= TOTAL; n++) {
      var on = !!state.seats[n];
      var tick = el.tickTrack.children[n - 1];
      var topTick = el.topTicks.children[n - 1];
      if (tick) tick.classList.toggle('on', on);
      if (topTick) topTick.classList.toggle('on', on);
    }

    if (filled === 0) el.occNote.textContent = '还有 ' + TOTAL + ' 个空位，等名字亮起来。';
    else if (filled === TOTAL) el.occNote.textContent = '全员已登记，' + TOTAL + ' 个工位都有名字了。';
    else el.occNote.textContent = '还有 ' + (TOTAL - filled) + ' 个空位待登记，点图上任意工位继续。';

    el.btnDemoInline.hidden = filled !== 0;
    el.btnClearAll.disabled = filled === 0;

    el.savePill.classList.remove('is-empty', 'is-error');
    if (!state.storageOk) {
      el.savePill.classList.add('is-error');
      el.saveText.textContent = '仅本次有效';
      el.savePill.title = '浏览器本地存储不可用，请导出备份';
    } else if (!state.updatedAt) {
      el.savePill.classList.add('is-empty');
      el.saveText.textContent = '尚未登记';
      el.savePill.title = '还没有登记任何姓名';
    } else {
      el.saveText.textContent = fmtSaved(state.updatedAt);
      el.savePill.title = '已自动保存到当前浏览器（仅本机可见）';
    }
  }

  function applySearch() {
    var raw = searchQuery;
    var q = raw.trim().toLowerCase();
    var isSeatQuery = /^\d{1,2}$/.test(q);
    var matched = 0;

    el.roster.querySelectorAll('.roster-item').forEach(function (item) {
      var n = Number(item.dataset.seat);
      var name = (state.seats[n] || '').toLowerCase();
      var role = name ? (state.roles[n] || '').toLowerCase() : '';
      var seatHit = isSeatQuery && (String(n) === q || padSeat(n) === q);
      var hit = !q || name.indexOf(q) !== -1 || role.indexOf(q) !== -1 || seatHit;
      item.hidden = !hit;
      item.classList.toggle('is-match', !!q && hit);
      if (hit) matched++;
    });

    for (var n = 1; n <= TOTAL; n++) {
      var btn = seatEls[n];
      var name = (state.seats[n] || '').toLowerCase();
      var role = name ? (state.roles[n] || '').toLowerCase() : '';
      var seatHit = isSeatQuery && (String(n) === q || padSeat(n) === q);
      var hit = !q || name.indexOf(q) !== -1 || role.indexOf(q) !== -1 || seatHit;
      btn.classList.toggle('is-match', !!q && hit);
      btn.classList.toggle('is-dim', !!q && !hit);
    }

    // 一个都没匹配到时，不把整张图压暗，只提示“没找到”
    if (q && matched === 0) {
      for (var k = 1; k <= TOTAL; k++) seatEls[k].classList.remove('is-dim');
    }

    if (q) el.rosterMeta.textContent = '匹配 ' + matched + ' / ' + TOTAL;
    else el.rosterMeta.textContent = filledCount() ? '已登记 ' + filledCount() + ' / ' + TOTAL : TOTAL + ' 个工位';

    el.rosterEmpty.hidden = !(q && matched === 0);
    el.searchClear.hidden = raw.length === 0;
    if (el.searchKbd) el.searchKbd.hidden = raw.length > 0;

    var expanded = el.roster.classList.contains('is-expanded');
    var scrollable = el.roster.scrollHeight > el.roster.clientHeight + 1;
    if (q) {
      el.rosterMore.hidden = true;
    } else if (expanded) {
      el.rosterMore.hidden = false;
      el.rosterMore.innerHTML = '收起名录 <span aria-hidden="true">↑</span>';
      el.rosterMore.setAttribute('aria-expanded', 'true');
    } else if (scrollable) {
      el.rosterMore.hidden = false;
      el.rosterMore.innerHTML = '展开全部 ' + TOTAL + ' 个工位 <span aria-hidden="true">↓</span>';
      el.rosterMore.setAttribute('aria-expanded', 'false');
    } else {
      el.rosterMore.hidden = true;
    }
  }

  function renderAll() {
    for (var n = 1; n <= TOTAL; n++) renderSeat(n);
    buildRoster();
    updateStats();
    applySearch();
  }

  /* ── 悬停联动 ───────────────────────────────────────────────────────── */

  function setHoverSeat(seat) {
    if (hoveredSeat === seat) return;
    if (hoveredSeat) {
      var prevBtn = seatEls[hoveredSeat];
      if (prevBtn) prevBtn.classList.remove('is-hover');
      var prevItem = el.roster.querySelector('.roster-item[data-seat="' + hoveredSeat + '"]');
      if (prevItem) prevItem.classList.remove('is-hover');
    }
    hoveredSeat = seat;
    if (seat) {
      var btn = seatEls[seat];
      if (btn) btn.classList.add('is-hover');
      var item = el.roster.querySelector('.roster-item[data-seat="' + seat + '"]');
      if (item) item.classList.add('is-hover');
    }
  }

  /* ── 弹窗通用 ───────────────────────────────────────────────────────── */

  function anyModalOpen() {
    return !el.editorLayer.hidden || !el.helpLayer.hidden || !el.crewLayer.hidden || !el.confirmLayer.hidden;
  }

  function topModalLayer() {
    if (!el.confirmLayer.hidden) return el.confirmLayer;
    if (!el.crewLayer.hidden) return el.crewLayer;
    if (!el.helpLayer.hidden) return el.helpLayer;
    if (!el.editorLayer.hidden) return el.editorLayer;
    return null;
  }

  function focusableIn(layer) {
    var nodes = layer.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    return Array.prototype.filter.call(nodes, function (node) {
      return node.offsetParent !== null || node === document.activeElement;
    });
  }

  function trapTab(e) {
    var layer = topModalLayer();
    if (!layer) return;
    var list = focusableIn(layer);
    if (!list.length) { e.preventDefault(); return; }
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    if (!layer.contains(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    } else if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function syncBodyLock() {
    document.body.classList.toggle('modal-open', anyModalOpen());
  }

  function restoreFocus(target) {
    if (target && target.isConnected && typeof target.focus === 'function') {
      target.focus({ preventScroll: true });
    }
  }

  function openHelp() {
    helpReturnFocus = document.activeElement;
    el.helpLayer.hidden = false;
    syncBodyLock();
    var x = el.helpLayer.querySelector('.modal-x');
    if (x) x.focus({ preventScroll: true });
  }

  function closeHelp() {
    if (el.helpLayer.hidden) return;
    el.helpLayer.hidden = true;
    syncBodyLock();
    restoreFocus(helpReturnFocus);
    helpReturnFocus = null;
  }

  function openConfirm(opts) {
    el.confirmTitle.textContent = opts.title || '确认操作';
    el.confirmMessage.textContent = opts.message || '';
    el.confirmOk.textContent = opts.confirmText || '确定';
    el.confirmCancel.textContent = opts.cancelText || '取消';
    el.confirmOk.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
    confirmAction = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;
    confirmReturnFocus = document.activeElement;
    el.confirmLayer.hidden = false;
    syncBodyLock();
    window.requestAnimationFrame(function () {
      el.confirmCancel.focus({ preventScroll: true });
    });
  }

  function closeConfirm(restore) {
    if (el.confirmLayer.hidden) return;
    el.confirmLayer.hidden = true;
    confirmAction = null;
    syncBodyLock();
    if (restore !== false) restoreFocus(confirmReturnFocus);
    confirmReturnFocus = null;
  }

  /* ── 改名字弹窗 ─────────────────────────────────────────────────────── */

  function nextSeat(seat) { return seat >= TOTAL ? 1 : seat + 1; }

  function openEditor(seat, opts) {
    opts = opts || {};
    setHoverSeat(null);
    if (!opts.keepLastFocus) lastFocused = document.activeElement;
    if (editingSeat && seatEls[editingSeat]) seatEls[editingSeat].classList.remove('is-editing');

    editingSeat = seat;
    var name = state.seats[seat] || '';
    seatEls[seat].classList.add('is-editing');

    el.editorNo.textContent = 'NO. ' + padSeat(seat);
    el.editorTitle.textContent = name
      ? '修改 ' + padSeat(seat) + ' 号工位的名字'
      : '给 ' + padSeat(seat) + ' 号工位填个名字';
    el.editorSub.textContent = name
      ? '当前登记为「' + name + '」。输入新名字后按 Enter 保存；想收回工位，可以点左下角「清空此工位」。'
      : '这台电脑是谁在用？填好名字后按 Enter 保存，也可以点「保存并下一个」连续登记。';
    el.editorStatus.classList.toggle('is-filled', !!name);
    el.editorStatusText.textContent = name ? '已登记 · 点击可改名' : '空位 · 等待登记';

    var role = name ? (state.roles[seat] || '') : '';
    var rk = roleKey(role);
    el.editorRole.className = 'editor-role' + (rk ? ' role-' + rk : '');
    el.editorRole.textContent = rk ? role : '';
    el.editorRole.hidden = !rk;

    el.editorInput.value = name;
    el.editorCount.textContent = String(Array.from(name).length);
    el.btnClearSeat.disabled = !name;

    el.editorLayer.hidden = false;
    el.editorLayer.style.zIndex = '';
    syncBodyLock();

    window.requestAnimationFrame(function () {
      el.editorInput.focus({ preventScroll: true });
      el.editorInput.select();
    });
  }

  function closeEditor(restore) {
    if (el.editorLayer.hidden) return;
    if (editingSeat && seatEls[editingSeat]) seatEls[editingSeat].classList.remove('is-editing');
    editingSeat = null;
    el.editorLayer.hidden = true;
    syncBodyLock();
    if (restore !== false) restoreFocus(lastFocused);
    lastFocused = null;
  }

  function saveEditor(goNext) {
    if (editingSeat == null) return;
    var seat = editingSeat;
    var prev = state.seats[seat] || '';
    var value = cleanName(el.editorInput.value);

    if (value === prev) {
      if (goNext) {
        openEditor(nextSeat(seat), { keepLastFocus: true });
      } else {
        closeEditor();
      }
      return;
    }

    if (value) {
      state.seats[seat] = value;
    } else {
      delete state.seats[seat];
      delete state.roles[seat];
    }

    persist();
    renderAll();

    if (goNext) {
      openEditor(nextSeat(seat), { keepLastFocus: true });
      return;
    }

    closeEditor();
    if (!value) toast('已清空 ' + padSeat(seat) + ' 号工位');
    else if (prev) toast('已把 ' + padSeat(seat) + ' 号工位改为「' + value + '」');
    else toast('已登记 ' + padSeat(seat) + ' 号工位：' + value);
  }

  function clearEditingSeat() {
    if (editingSeat == null) return;
    var seat = editingSeat;
    if (!state.seats[seat]) return;
    delete state.seats[seat];
    delete state.roles[seat];
    persist();
    renderAll();
    closeEditor();
    toast('已清空 ' + padSeat(seat) + ' 号工位');
  }

  /* ── 导入 / 导出 ────────────────────────────────────────────────────── */

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function exportJSON() {
    var filled = filledCount();
    var payload = {
      app: '工位图鉴',
      version: 1,
      exportedAt: new Date().toISOString(),
      total: TOTAL,
      filled: filled,
      seats: orderedSeats(),
      roles: orderedRoles()
    };
    downloadFile('工位名单_' + dateStamp() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast(filled ? '已导出 JSON 备份（' + filled + ' 个姓名）' : '已导出空白备份');
  }

  function csvCell(value) {
    var s = String(value == null ? '' : value);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportCSV() {
    var rows = [['工位号', '姓名', '岗位', '状态']];
    for (var n = 1; n <= TOTAL; n++) {
      var name = state.seats[n] || '';
      var role = name ? (state.roles[n] || '') : '';
      rows.push([padSeat(n), name, role, name ? '已登记' : '空位']);
    }
    var csv = '\uFEFF' + rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
    downloadFile('工位名单_' + dateStamp() + '.csv', csv, 'text/csv;charset=utf-8');
    toast('已导出 CSV 名单，可直接用 Excel 打开');
  }

  function applyImportedSeats(seats, count, roles) {
    state.seats = seats;
    state.roles = roles || {};
    persist();
    renderAll();
    toast(count ? '已导入 ' + count + ' 个工位姓名' : '已导入空白名单');
  }

  function handleImportFile(file) {
    if (!file) return;
    if (file.size > 512 * 1024) {
      toast('文件太大了，不像是工位备份文件。', 'error');
      return;
    }
    file.text().then(function (text) {
      var data;
      try {
        data = JSON.parse(String(text).replace(/^\uFEFF/, ''));
      } catch (err) {
        toast('读取失败：这不是有效的 JSON 备份文件。', 'error');
        return;
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        toast('文件内容不是工位备份格式。', 'error');
        return;
      }
      var hasSeatsObject = !!(data.seats && typeof data.seats === 'object' && !Array.isArray(data.seats));
      var rawSeats = hasSeatsObject ? data.seats : data;
      var looksLikeMap = !!rawSeats && typeof rawSeats === 'object' && !Array.isArray(rawSeats);
      var hasSeatKey = looksLikeMap && Object.keys(rawSeats).some(function (k) {
        return /^\d+$/.test(k) && Number(k) >= 1 && Number(k) <= TOTAL;
      });
      if (!hasSeatsObject && !hasSeatKey) {
        toast('没有在文件里找到 1–' + TOTAL + ' 号工位数据。', 'error');
        return;
      }

      var parsed = sanitizeSeats(rawSeats);
      var parsedRoles = sanitizeRoles(data.roles);
      var before = filledCount();
      var apply = function () { applyImportedSeats(parsed.seats, parsed.count, parsedRoles); };

      if (before > 0) {
        openConfirm({
          title: '导入并覆盖当前名单？',
          message: '备份文件里有 ' + parsed.count + ' 个姓名，导入后会替换当前已登记的 ' + before + ' 个名字。',
          confirmText: '覆盖导入',
          danger: true,
          onConfirm: apply
        });
      } else {
        apply();
      }
    }).catch(function () {
      toast('读取文件失败，请重试。', 'error');
    });
  }

  /* ── 分享快照（只读数据打包进链接，打开即载入） ────────────────────── */

  function encodeSnapshot() {
    var payload = { v: 1, t: Date.now(), s: orderedSeats(), r: orderedRoles() };
    var bytes = new TextEncoder().encode(JSON.stringify(payload));
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function readSnapshotFromHash() {
    var hash = window.location.hash || '';
    if (!hash) return null;
    if (hash.indexOf('#snap=') !== 0) return null;
    var token = hash.slice(6);
    if (!/^[A-Za-z0-9_-]+$/.test(token)) return undefined;
    try {
      var b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var payload = JSON.parse(new TextDecoder().decode(bytes));
      var raw = payload && payload.s ? payload.s : (payload && payload.seats ? payload.seats : null);
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
      var rawRoles = payload && payload.r ? payload.r : (payload && payload.roles ? payload.roles : null);
      return { seats: sanitizeSeats(raw).seats, roles: sanitizeRoles(rawRoles) };
    } catch (err) {
      return undefined;
    }
  }

  function clearHash() {
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch (err) {
      try { window.location.hash = ''; } catch (e2) { /* ignore */ }
    }
  }

  function showSnapshotBanner(count) {
    el.snapshotText.textContent = '已载入分享快照（' + count + ' 个已登记工位）。快照不会自动更新，之后你的修改只保存在本机。';
    el.snapshotBanner.hidden = false;
  }

  function applySnapshotFromHash(options) {
    options = options || {};
    var snapshot = readSnapshotFromHash();
    if (snapshot && typeof snapshot === 'object') {
      state.seats = snapshot.seats;
      state.roles = snapshot.roles;
      persist();
      clearHash();
      showSnapshotBanner(Object.keys(snapshot.seats).length);
      renderAll();
      if (!options.quiet) toast('已载入分享快照');
      return true;
    }
    if (snapshot === undefined) {
      clearHash();
      if (options.quiet) {
        window.setTimeout(function () { toast('分享链接无效或已损坏，已忽略。', 'error'); }, 600);
      } else {
        toast('分享链接无效或已损坏，已忽略。', 'error');
      }
    }
    return false;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    return ok;
  }

  function shareSnapshot() {
    var filled = filledCount();
    if (!filled) {
      toast('还没有登记任何姓名，先填几个再分享吧。', 'error');
      return;
    }
    if (window.location.protocol === 'file:' || !window.location.origin || window.location.origin === 'null') {
      toast('请先通过网址打开本页（如 GitHub Pages），再复制分享快照。', 'error');
      return;
    }
    var link = window.location.origin + window.location.pathname + '#snap=' + encodeSnapshot();
    copyText(link).then(function (ok) {
      if (ok) {
        toast('分享快照链接已复制（含 ' + filled + ' 个工位），对方打开即可看到当前名单。');
      } else {
        window.prompt('自动复制失败，请手动复制下面的分享快照链接：', link);
      }
    });
  }

  /* ── 示例 / 清空 ────────────────────────────────────────────────────── */

  function applyDemo() {
    var demo = {};
    var demoRoles = {};
    Object.keys(DEMO).forEach(function (k) {
      demo[k] = DEMO[k];
      if (ROLE_BY_SEAT[k]) demoRoles[k] = ROLE_BY_SEAT[k];
    });
    state.seats = demo;
    state.roles = demoRoles;
    persist();
    renderAll();
    toast('已填入 18 个示例姓名，点击任意工位就能改成真实姓名。');
  }

  function requestDemo() {
    var before = filledCount();
    if (before === 0) { applyDemo(); return; }
    openConfirm({
      title: '用示例姓名替换当前名单？',
      message: '当前已登记的 ' + before + ' 个名字会被示例姓名覆盖，原有内容不会保留。',
      confirmText: '替换为示例',
      danger: true,
      onConfirm: applyDemo
    });
  }

  function clearAll() {
    var before = filledCount();
    if (!before) return;
    openConfirm({
      title: '清空全部 ' + TOTAL + ' 个工位？',
      message: '当前已登记的 ' + before + ' 个姓名都会从本机浏览器中移除，此操作不可撤销。建议先点「导出备份」留一份。',
      confirmText: '全部清空',
      danger: true,
      onConfirm: function () {
        state.seats = {};
        state.roles = {};
        persist();
        renderAll();
        toast('已清空全部工位，可以重新开始登记了。');
      }
    });
  }

  /* ── 剪辑制作序号表（可编辑 + 截图复制 + 表格复制） ─────────────────── */

  function defaultCrewNames() {
    return (state.officialCrew && state.officialCrew.length) ? state.officialCrew.slice() : FALLBACK_CREW.slice();
  }

  function defaultCrewRows() {
    return defaultCrewNames().map(function (name) { return { name: name, num: '' }; });
  }

  function loadCrewState() {
    if (crewLoaded) return;
    crewLoaded = true;
    try {
      var raw = window.localStorage.getItem(CREW_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && typeof data === 'object' && Array.isArray(data.rows)) {
          crewState.project = typeof data.project === 'string'
            ? Array.from(data.project.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ')).slice(0, MAX_PROJECT).join('').trim()
            : DEFAULT_PROJECT;
          crewState.rows = data.rows.map(function (r) {
            return { name: cleanCrewText(r && r.name, MAX_CREW_NAME), num: cleanCrewText(r && r.num, MAX_CREW_NUM) };
          });
          return;
        }
      }
    } catch (err) { /* 存储不可用或数据损坏时使用默认表 */ }
    crewState.project = DEFAULT_PROJECT;
    crewState.rows = defaultCrewRows();
  }

  function saveCrewState() {
    try {
      window.localStorage.setItem(CREW_KEY, JSON.stringify({ v: 1, project: crewState.project, rows: crewState.rows }));
    } catch (err) { /* 本地存储不可用时，当前页面仍可正常编辑和复制 */ }
  }

  function crewProjectText() { return cleanCrewText(crewState.project, MAX_PROJECT); }

  function collectCrewRows() {
    var out = [];
    crewState.rows.forEach(function (r) {
      var name = cleanCrewText(r.name, MAX_CREW_NAME);
      if (name) out.push({ name: name, num: cleanCrewText(r.num, MAX_CREW_NUM) });
    });
    return out;
  }

  function isDefaultCrew() {
    var defaults = defaultCrewNames();
    if (crewState.rows.length !== defaults.length) return false;
    for (var i = 0; i < defaults.length; i++) {
      if (cleanCrewText(crewState.rows[i].name, MAX_CREW_NAME) !== defaults[i]) return false;
      if (cleanCrewText(crewState.rows[i].num, MAX_CREW_NUM) !== '') return false;
    }
    return true;
  }

  function autoSizeCrewProject() {
    if (!el.crewProject || !el.crewMeasure) return;
    var val = el.crewProject.value;
    el.crewMeasure.textContent = val || '项目名称';
    var cell = el.crewProject.closest('.crew-title-cell');
    var cellW = cell ? cell.clientWidth : 600;
    var pad = 22;
    if (cell) {
      var cs = window.getComputedStyle(cell);
      pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + 2;
    }
    var prefixW = el.crewTitlePrefix ? el.crewTitlePrefix.getBoundingClientRect().width : 0;
    var maxW = Math.max(56, cellW - pad - prefixW);
    var w = Math.ceil(el.crewMeasure.getBoundingClientRect().width) + 14;
    el.crewProject.style.width = Math.max(36, Math.min(w, maxW)) + 'px';
  }

  function updateCrewMeta() {
    var valid = collectCrewRows().length;
    var totalRows = crewState.rows.length;
    if (!valid) el.crewCount.textContent = '还没有填写人员';
    else el.crewCount.textContent = '共 ' + valid + ' 人' + (valid < totalRows ? '（另有 ' + (totalRows - valid) + ' 行未填姓名）' : '');
    var none = valid === 0;
    el.btnCrewShot.disabled = none;
    el.btnCrewTable.disabled = none;
    el.btnCrewDownload.disabled = none;
    el.btnCrewReset.textContent = '恢复默认 ' + defaultCrewNames().length + ' 人';
    el.btnCrewReset.disabled = isDefaultCrew();
  }

  function applyCrewFocus(focus) {
    if (!focus) return;
    if (focus.type === 'add') {
      var inputs = el.crewBody.querySelectorAll('.crew-name-input');
      var last = inputs[inputs.length - 1];
      if (last) { last.focus(); if (last.scrollIntoView) last.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if (focus.index < 0) { el.btnCrewAdd.focus(); return; }
    var tr = el.crewBody.querySelector('tr[data-index="' + focus.index + '"]');
    if (!tr) return;
    var target = null;
    if (focus.action) target = tr.querySelector('.crew-row-btn[data-action="' + focus.action + '"]:not([disabled])');
    if (!target) target = tr.querySelector('.crew-name-input') || tr.querySelector('.crew-row-btn');
    if (target) { target.focus(); if (target.scrollIntoView) target.scrollIntoView({ block: 'nearest' }); }
  }

  function renderCrewRows(focus) {
    var frag = document.createDocumentFragment();
    if (!crewState.rows.length) {
      var trEmpty = document.createElement('tr');
      trEmpty.innerHTML = '<td class="crew-cell crew-empty-cell" colspan="2">还没有人员，点上方「添加人员」</td><td class="crew-tools-cell"></td>';
      frag.appendChild(trEmpty);
    } else {
      crewState.rows.forEach(function (row, idx) {
        var tr = document.createElement('tr');
        tr.dataset.index = String(idx);

        var tdName = document.createElement('td');
        tdName.className = 'crew-cell';
        var nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'crew-input crew-name-input';
        nameInput.value = row.name;
        nameInput.maxLength = MAX_CREW_NAME;
        nameInput.placeholder = '姓名';
        nameInput.autocomplete = 'off';
        nameInput.spellcheck = false;
        nameInput.setAttribute('aria-label', '第 ' + (idx + 1) + ' 行人员姓名');
        tdName.appendChild(nameInput);

        var tdNum = document.createElement('td');
        tdNum.className = 'crew-cell';
        var numInput = document.createElement('input');
        numInput.type = 'text';
        numInput.className = 'crew-input crew-num-input';
        numInput.value = row.num;
        numInput.maxLength = MAX_CREW_NUM;
        numInput.placeholder = '填序号';
        numInput.autocomplete = 'off';
        numInput.spellcheck = false;
        numInput.setAttribute('aria-label', '第 ' + (idx + 1) + ' 行制作序号');
        tdNum.appendChild(numInput);

        var tdTools = document.createElement('td');
        tdTools.className = 'crew-tools-cell';
        var tools = document.createElement('div');
        tools.className = 'crew-tools';
        [['up', '↑', '上移'], ['down', '↓', '下移'], ['del', '×', '删除']].forEach(function (def) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'crew-row-btn' + (def[0] === 'del' ? ' btn-del' : '');
          b.dataset.action = def[0];
          b.dataset.index = String(idx);
          b.textContent = def[1];
          b.title = def[2] + '第 ' + (idx + 1) + ' 行';
          b.setAttribute('aria-label', def[2] + '第 ' + (idx + 1) + ' 行');
          if (def[0] === 'up' && idx === 0) b.disabled = true;
          if (def[0] === 'down' && idx === crewState.rows.length - 1) b.disabled = true;
          tools.appendChild(b);
        });
        tdTools.appendChild(tools);

        tr.append(tdName, tdNum, tdTools);
        frag.appendChild(tr);
      });
    }
    el.crewBody.replaceChildren(frag);
    updateCrewMeta();
    applyCrewFocus(focus);
  }

  function addCrewRow() {
    crewState.rows.push({ name: '', num: '' });
    saveCrewState();
    renderCrewRows({ type: 'add' });
  }

  function requestCrewReset() {
    if (isDefaultCrew()) return;
    var defaults = defaultCrewNames();
    openConfirm({
      title: '恢复默认 ' + defaults.length + ' 位剪辑人员？',
      message: '会恢复默认的 ' + defaults.length + ' 个剪辑人名，并清空当前所有制作序号；项目名称「' + (crewProjectText() || '未命名项目') + '」保持不变。',
      confirmText: '恢复默认',
      danger: true,
      onConfirm: function () {
        crewState.rows = defaultCrewRows();
        saveCrewState();
        renderCrewRows();
        autoSizeCrewProject();
        window.requestAnimationFrame(function () { if (el.crewCard) el.crewCard.focus({ preventScroll: true }); });
        toast('已恢复默认 ' + defaults.length + ' 位剪辑人员，制作序号已清空。');
      }
    });
  }

  function openCrew() {
    loadCrewState();
    crewReturnFocus = document.activeElement;
    while (el.toastStack.firstChild) el.toastStack.firstChild.remove();
    el.crewLayer.hidden = false;
    el.crewProject.value = crewState.project;
    renderCrewRows();
    syncBodyLock();
    autoSizeCrewProject();
    window.requestAnimationFrame(function () {
      autoSizeCrewProject();
      if (el.crewCard) el.crewCard.focus({ preventScroll: true });
    });
  }

  function closeCrew() {
    if (el.crewLayer.hidden) return;
    crewState.project = cleanCrewText(el.crewProject.value, MAX_PROJECT);
    crewState.rows.forEach(function (r) {
      r.name = cleanCrewText(r.name, MAX_CREW_NAME);
      r.num = cleanCrewText(r.num, MAX_CREW_NUM);
    });
    saveCrewState();
    el.crewLayer.hidden = true;
    syncBodyLock();
    restoreFocus(crewReturnFocus);
    crewReturnFocus = null;
  }

  function escapeHtmlCrew(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildCrewTableHtml(project, rows) {
    var cell = 'border:1px solid #889b8a;background:#cce8cf;color:#000;text-align:center;vertical-align:middle;padding:9px 10px;';
    var html = '<table style="border-collapse:collapse;table-layout:fixed;width:700px;background:#cce8cf;color:#000;font-family:\'Microsoft YaHei\',\'PingFang SC\',sans-serif;">';
    html += '<colgroup><col style="width:30%"><col></colgroup>';
    html += '<tr><td colspan="2" style="' + cell + 'font-size:26px;font-weight:800;line-height:1.4;">项目：' + escapeHtmlCrew(project) + '</td></tr>';
    html += '<tr><td style="' + cell + 'font-size:21px;font-weight:800;line-height:1.4;">人员</td><td style="' + cell + 'font-size:21px;font-weight:800;line-height:1.4;">制作序号</td></tr>';
    rows.forEach(function (r) {
      html += '<tr><td style="' + cell + 'font-size:20px;font-weight:600;line-height:1.5;">' + escapeHtmlCrew(r.name) + '</td><td style="' + cell + 'font-size:20px;font-weight:600;line-height:1.5;">' + escapeHtmlCrew(r.num) + '</td></tr>';
    });
    html += '</table>';
    return html;
  }

  function crewTableTsv(project, rows) {
    var lines = ['项目：' + project, '人员\t制作序号'];
    rows.forEach(function (r) { lines.push(r.name + '\t' + r.num); });
    return lines.join('\r\n');
  }

  function legacyCopyCrewHtml(html) {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-9999px;top:0;white-space:normal;';
    box.innerHTML = html;
    document.body.appendChild(box);
    var sel = window.getSelection();
    var range = document.createRange();
    range.selectNodeContents(box);
    sel.removeAllRanges();
    sel.addRange(range);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    sel.removeAllRanges();
    box.remove();
    return ok;
  }

  function copyCrewTable() {
    var rows = collectCrewRows();
    if (!rows.length) { toast('表格里还没有人名，先填一个吧。', 'error'); return; }
    var project = crewProjectText();
    var html = buildCrewTableHtml(project, rows);
    var text = crewTableTsv(project, rows);
    var done = function () { toast('表格已复制（' + rows.length + ' 人），可直接粘贴到 Excel、文档或微信。'); };
    var fallback = function () {
      if (legacyCopyCrewHtml(html)) { done(); return; }
      copyText(text).then(function (ok) {
        if (ok) done();
        else window.prompt('自动复制失败，请手动复制下面的表格文本：', text);
      });
    };
    if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem && window.isSecureContext) {
      try {
        navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' })
        })]).then(done).catch(fallback);
      } catch (err) {
        fallback();
      }
    } else {
      fallback();
    }
  }

  function crewFitText(ctx, text, maxWidth, start, min, weight, family) {
    var size = start;
    for (; size >= min; size--) {
      ctx.font = weight + ' ' + size + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth) return text;
    }
    ctx.font = weight + ' ' + min + 'px ' + family;
    var chars = Array.from(text);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
    if (ctx.measureText(chars.join('') + '…').width > maxWidth) return chars.join('');
    return chars.join('') + '…';
  }

  function renderCrewCanvas(rows) {
    var project = crewProjectText();
    var W = 760;
    var col1 = 216;
    var titleH = 78;
    var headH = 66;
    var rowH = 68;
    var dataRows = Math.max(rows.length, 1);
    var H = titleH + headH + dataRows * rowH;
    var scale = 2;
    var canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    var ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    var family = '"Microsoft YaHei","PingFang SC","Noto Sans SC","Hiragino Sans GB",sans-serif';
    var bg = '#cce8cf';
    var line = '#889b8a';
    var ink = '#000000';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;

    var ys = [0.5, titleH + 0.5, titleH + headH + 0.5];
    for (var i = 0; i <= dataRows; i++) ys.push(titleH + headH + i * rowH + 0.5);
    ys = ys.filter(function (y) { return y <= H - 0.5; });
    ys.push(H - 0.5);
    ys.forEach(function (y) {
      ctx.beginPath();
      ctx.moveTo(0.5, y);
      ctx.lineTo(W - 0.5, y);
      ctx.stroke();
    });
    [0.5, col1 + 0.5, W - 0.5].forEach(function (x) {
      ctx.beginPath();
      ctx.moveTo(x, 0.5);
      ctx.lineTo(x, H - 0.5);
      ctx.stroke();
    });

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var titleText = crewFitText(ctx, '项目：' + project, W - 40, 40, 22, '800', family);
    ctx.fillText(titleText, W / 2, titleH / 2 + 1);

    var h1 = crewFitText(ctx, '人员', col1 - 20, 34, 20, '800', family);
    ctx.fillText(h1, col1 / 2, titleH + headH / 2 + 1);
    var h2 = crewFitText(ctx, '制作序号', W - col1 - 20, 34, 20, '800', family);
    ctx.fillText(h2, col1 + (W - col1) / 2, titleH + headH / 2 + 1);

    if (!rows.length) {
      var emptyText = crewFitText(ctx, '暂无人员', W - 40, 30, 18, '600', family);
      ctx.fillText(emptyText, W / 2, titleH + headH + rowH / 2 + 1);
    } else {
      rows.forEach(function (r, idx) {
        var cy = titleH + headH + idx * rowH + rowH / 2 + 1;
        var nm = crewFitText(ctx, r.name, col1 - 26, 33, 16, '700', family);
        ctx.fillText(nm, col1 / 2, cy);
        if (r.num) {
          var num = crewFitText(ctx, r.num, W - col1 - 26, 33, 16, '600', family);
          ctx.fillText(num, col1 + (W - col1) / 2, cy);
        }
      });
    }
    return canvas;
  }

  function crewPngName() {
    var project = (crewProjectText() || '项目').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '');
    return '剪辑制作序号表_' + (project || '项目') + '_' + dateStamp() + '.png';
  }

  function downloadCrewBlob(blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = crewPngName();
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function copyCrewScreenshot() {
    var rows = collectCrewRows();
    if (!rows.length) { toast('表格里还没有人名，先填一个吧。', 'error'); return; }
    var canvas = renderCrewCanvas(rows);
    canvas.toBlob(function (blob) {
      if (!blob) { toast('生成截图失败，请重试。', 'error'); return; }
      if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem && window.isSecureContext) {
        var item = {};
        item['image/png'] = blob;
        navigator.clipboard.write([new ClipboardItem(item)]).then(function () {
          toast('截图已复制（' + rows.length + ' 人），去群里直接粘贴即可。');
        }).catch(function () {
          downloadCrewBlob(blob);
          toast('浏览器不允许直接复制图片，已改为下载 PNG，可手动发到群里。', 'error');
        });
      } else {
        downloadCrewBlob(blob);
        toast('当前环境不支持直接复制图片，已下载 PNG 图片。', 'error');
      }
    }, 'image/png');
  }

  function downloadCrewImage() {
    var rows = collectCrewRows();
    if (!rows.length) { toast('表格里还没有人名，先填一个吧。', 'error'); return; }
    var canvas = renderCrewCanvas(rows);
    canvas.toBlob(function (blob) {
      if (!blob) { toast('生成图片失败，请重试。', 'error'); return; }
      downloadCrewBlob(blob);
      toast('已下载图片：' + crewPngName());
    }, 'image/png');
  }

  /* ── 全屏展示 ───────────────────────────────────────────────────────── */

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
      return;
    }
    var fn = el.stage.requestFullscreen || el.stage.webkitRequestFullscreen;
    if (!fn) {
      toast('当前浏览器不支持全屏展示，可以按 F11 全屏。', 'error');
      return;
    }
    try {
      var p = fn.call(el.stage);
      if (p && typeof p.catch === 'function') {
        p.catch(function () { toast('无法进入全屏，请检查浏览器权限。', 'error'); });
      }
    } catch (err) {
      toast('无法进入全屏，请检查浏览器权限。', 'error');
    }
  }

  function updateFullscreenLabel() {
    var on = document.fullscreenElement === el.stage;
    el.fullscreenLabel.textContent = on ? '退出全屏' : '全屏展示';
    el.btnFullscreen.setAttribute('aria-label', on ? '退出全屏' : '全屏展示');
  }

  /* ── 绑定事件 ───────────────────────────────────────────────────────── */

  function bindEvents() {
    // 平面图 / 名录点击改名字
    el.plan.addEventListener('click', function (e) {
      var btn = e.target.closest('.seat');
      if (!btn) return;
      openEditor(Number(btn.dataset.seat));
    });

    el.roster.addEventListener('click', function (e) {
      var item = e.target.closest('.roster-item');
      if (!item) return;
      openEditor(Number(item.dataset.seat));
    });

    // 悬停时平面图与名录互相对应
    el.plan.addEventListener('pointerover', function (e) {
      var btn = e.target.closest('.seat');
      if (btn) setHoverSeat(Number(btn.dataset.seat));
    });
    el.plan.addEventListener('pointerleave', function () { setHoverSeat(null); });

    el.roster.addEventListener('pointerover', function (e) {
      var item = e.target.closest('.roster-item');
      if (item) setHoverSeat(Number(item.dataset.seat));
    });
    el.roster.addEventListener('pointerleave', function () { setHoverSeat(null); });

    // 搜索
    el.searchInput.addEventListener('input', function () {
      searchQuery = el.searchInput.value;
      applySearch();
    });
    el.searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el.searchInput.value) {
        e.preventDefault();
        e.stopPropagation();
        el.searchInput.value = '';
        searchQuery = '';
        applySearch();
      }
    });
    el.searchClear.addEventListener('click', function () {
      el.searchInput.value = '';
      searchQuery = '';
      applySearch();
      el.searchInput.focus();
    });

    // 改名字弹窗
    el.editorForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (composing) return;
      saveEditor(false);
    });
    el.editorInput.addEventListener('compositionstart', function () { composing = true; });
    el.editorInput.addEventListener('compositionend', function () { composing = false; });
    el.editorInput.addEventListener('keydown', function (e) {
      // 中文输入法选字时的回车不能触发保存
      if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
    });
    el.editorInput.addEventListener('input', function () {
      el.editorCount.textContent = String(Array.from(el.editorInput.value).length);
    });
    el.btnClearSeat.addEventListener('click', clearEditingSeat);
    el.btnCancelEdit.addEventListener('click', function () { closeEditor(); });
    el.btnSaveNext.addEventListener('click', function () { saveEditor(true); });
    el.editorLayer.querySelectorAll('[data-close-editor]').forEach(function (node) {
      node.addEventListener('click', function () { closeEditor(); });
    });

    // 数据工具
    el.btnExportTop.addEventListener('click', exportJSON);
    el.btnExport.addEventListener('click', exportJSON);
    el.btnCsv.addEventListener('click', exportCSV);
    el.btnImport.addEventListener('click', function () { el.fileInput.click(); });
    el.fileInput.addEventListener('change', function () {
      var file = el.fileInput.files && el.fileInput.files[0];
      el.fileInput.value = '';
      handleImportFile(file);
    });
    el.btnShare.addEventListener('click', shareSnapshot);
    el.btnDemo.addEventListener('click', requestDemo);
    el.btnDemoInline.addEventListener('click', requestDemo);
    el.btnClearAll.addEventListener('click', clearAll);
    el.rosterMore.addEventListener('click', function () {
      var expanded = el.roster.classList.toggle('is-expanded');
      if (expanded) el.roster.scrollTop = 0;
      applySearch();
    });
    el.btnCloseBanner.addEventListener('click', function () { el.snapshotBanner.hidden = true; });

    // 剪辑制作序号表
    el.btnCrew.addEventListener('click', openCrew);
    el.crewLayer.querySelectorAll('[data-close-crew]').forEach(function (node) {
      node.addEventListener('click', closeCrew);
    });
    el.crewProject.addEventListener('input', function () {
      crewState.project = el.crewProject.value;
      autoSizeCrewProject();
      saveCrewState();
    });
    el.crewBody.addEventListener('input', function (e) {
      var tr = e.target.closest('tr[data-index]');
      if (!tr) return;
      var idx = Number(tr.dataset.index);
      if (!crewState.rows[idx]) return;
      if (e.target.classList.contains('crew-name-input')) crewState.rows[idx].name = e.target.value;
      else if (e.target.classList.contains('crew-num-input')) crewState.rows[idx].num = e.target.value;
      else return;
      saveCrewState();
      updateCrewMeta();
    });
    el.crewBody.addEventListener('click', function (e) {
      var btn = e.target.closest('.crew-row-btn');
      if (!btn) return;
      var idx = Number(btn.dataset.index);
      var action = btn.dataset.action;
      if (!crewState.rows[idx]) return;
      if (action === 'del') {
        crewState.rows.splice(idx, 1);
        saveCrewState();
        renderCrewRows({ index: Math.min(idx, crewState.rows.length - 1) });
      } else if (action === 'up' && idx > 0) {
        var prev = crewState.rows[idx - 1];
        crewState.rows[idx - 1] = crewState.rows[idx];
        crewState.rows[idx] = prev;
        saveCrewState();
        renderCrewRows({ index: idx - 1, action: idx - 1 > 0 ? 'up' : 'down' });
      } else if (action === 'down' && idx < crewState.rows.length - 1) {
        var next = crewState.rows[idx + 1];
        crewState.rows[idx + 1] = crewState.rows[idx];
        crewState.rows[idx] = next;
        saveCrewState();
        renderCrewRows({ index: idx + 1, action: idx + 1 < crewState.rows.length - 1 ? 'down' : 'up' });
      }
    });
    el.crewBody.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var input = e.target.closest('.crew-input');
      if (!input) return;
      e.preventDefault();
      var tr = input.closest('tr[data-index]');
      if (!tr) return;
      var idx = Number(tr.dataset.index);
      if (input.classList.contains('crew-name-input')) {
        var numInput = tr.querySelector('.crew-num-input');
        if (numInput) numInput.focus();
      } else {
        var rowEls = el.crewBody.querySelectorAll('tr[data-index]');
        var nextRow = rowEls[idx + 1];
        if (nextRow) {
          var nextName = nextRow.querySelector('.crew-name-input');
          if (nextName) nextName.focus();
        } else {
          addCrewRow();
        }
      }
    });
    el.btnCrewAdd.addEventListener('click', addCrewRow);
    el.btnCrewReset.addEventListener('click', requestCrewReset);
    el.btnCrewTable.addEventListener('click', copyCrewTable);
    el.btnCrewShot.addEventListener('click', copyCrewScreenshot);
    el.btnCrewDownload.addEventListener('click', downloadCrewImage);
    window.addEventListener('resize', function () {
      if (!el.crewLayer.hidden) autoSizeCrewProject();
    });

    // 数据说明
    el.btnHelp.addEventListener('click', openHelp);
    el.btnWhy.addEventListener('click', openHelp);
    el.helpLayer.querySelectorAll('[data-close-help]').forEach(function (node) {
      node.addEventListener('click', closeHelp);
    });

    // 确认弹窗
    el.confirmCancel.addEventListener('click', function () { closeConfirm(true); });
    el.confirmOk.addEventListener('click', function () {
      var action = confirmAction;
      closeConfirm(false);
      if (action) action();
    });
    el.confirmLayer.querySelectorAll('[data-close-confirm]').forEach(function (node) {
      node.addEventListener('click', function () { closeConfirm(true); });
    });

    // 全屏
    el.btnFullscreen.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFullscreenLabel);
    document.addEventListener('webkitfullscreenchange', updateFullscreenLabel);

    // 全局键盘：Tab 在弹窗内循环；Esc 关弹窗；/ 聚焦搜索
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { trapTab(e); return; }
      if (e.key === 'Escape') {
        if (!el.confirmLayer.hidden) { e.preventDefault(); closeConfirm(true); return; }
        if (!el.crewLayer.hidden) { e.preventDefault(); closeCrew(); return; }
        if (!el.helpLayer.hidden) { e.preventDefault(); closeHelp(); return; }
        if (!el.editorLayer.hidden) { e.preventDefault(); closeEditor(); return; }
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !anyModalOpen() && !isTypingTarget(e.target)) {
        e.preventDefault();
        el.searchInput.focus();
        el.searchInput.select();
      }
    });

    // 同一浏览器多标签页之间同步（不同电脑/浏览器之间仍然不会同步）
    window.addEventListener('storage', function (e) {
      if (e.key !== STORAGE_KEY) return;
      loadFromStorage();
      renderAll();
    });

    // 页面已经打开时，把分享快照链接粘贴到地址栏（只改变 hash）也能直接载入
    window.addEventListener('hashchange', function () {
      if (/^#snap=/.test(window.location.hash)) applySnapshotFromHash({});
    });
  }

  /* ── 启动 ───────────────────────────────────────────────────────────── */

  function init() {
    buildTicks();
    buildSeats();
    loadFromStorage();

    var loadedSnapshot = applySnapshotFromHash({ quiet: true });
    renderAll();
    bindEvents();
    updateFullscreenLabel();

    // 普通打开：同步仓库公开名单；打开的是分享快照：只记录官方版本基线，不覆盖快照
    syncPublishedRoster({ baselineOnly: loadedSnapshot });

    if (loadedSnapshot) window.setTimeout(function () { toast('已载入分享快照'); }, 350);
  }

  init();
})();
