// ============================================================================
// YUNYUN 焼小籠包製造日報 — メインUIレンダリング・ピッカー・モーダル・PWA制御
// ============================================================================

let curSec = 's5';
let hlTempId = null;
let toastTimer = null;

// ========== トースト通知 ==========
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ========== シート・セクション遷移ヘルパー ==========
function closeAllSheets() {
  if (typeof tp !== 'undefined' && tp.open) {
    tp.open = false;
    hlTempId = null;
    const bg = document.getElementById('tp-bg');
    const sh = document.getElementById('tp-sheet');
    if (bg) bg.classList.remove('open');
    if (sh) sh.classList.remove('open');
  }
  if (typeof kp !== 'undefined' && kp.open) {
    kp.open = false;
    const bg = document.getElementById('kp-bg');
    const sh = document.getElementById('kp-sheet');
    if (bg) bg.classList.remove('open');
    if (sh) sh.classList.remove('open');
  }
}

function goSec(secId) {
  closeAllSheets();
  curSec = secId;
  render();
  const mainEl = document.getElementById('main');
  if (mainEl) mainEl.scrollTop = 0;
}

// ========== モーダル開閉 ==========
function openModal(id) {
  closeAllSheets();
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

// ========== 起動時 日時入力モーダル ==========
let startState = {
  date: TODAY_STR,
  start: '8時30分',
  end: ''
};

function openStartupModal() {
  const d = D();
  startState = {
    date: store.curDate || TODAY_STR,
    start: d.s1.start || '8時30分',
    end: d.s1.end || ''
  };
  renderStartupModal();
  openModal('m-start');
}

function selectStartDate(dt) {
  startState.date = dt;
  const ex = store.days[dt];
  if (ex) {
    startState.start = ex.s1.start || '8時30分';
    startState.end = ex.s1.end || '';
  } else {
    startState.start = '8時30分';
    startState.end = '';
  }
  renderStartupModal();
}

function renderStartupModal() {
  const existing = store.days[startState.date];
  const yest = addDaysYMD(TODAY_STR, -1);
  const tom = addDaysYMD(TODAY_STR, 1);

  document.getElementById('m-start-inner').innerHTML = `
    <div class="m-head">
      <strong>📅 本日の日報を開始（日時入力）</strong>
      <button class="h-badge log" onclick="closeModal('m-start')">✕</button>
    </div>
    <div class="m-body" style="display:flex;flex-direction:column;gap:12px">
      <div class="info-box" style="background:#eff6ff;border-color:#93c5fd;color:#1e3a8a">
        作業を開始する<strong>製造日</strong>と<strong>開始・終了時間</strong>を確認してください。<br>
        間違えた場合も上部ヘッダーの日付からいつでも修正できます。
      </div>

      <div class="field">
        <label>製造日クイック選択</label>
        <div class="pills">
          <button class="pill blue num ${startState.date === yest ? 'active' : ''}" onclick="selectStartDate('${yest}')">昨日 (${yest.slice(5)})</button>
          <button class="pill blue num ${startState.date === TODAY_STR ? 'active' : ''}" onclick="selectStartDate('${TODAY_STR}')">今日 (${TODAY_STR.slice(5)})</button>
          <button class="pill blue num ${startState.date === tom ? 'active' : ''}" onclick="selectStartDate('${tom}')">明日 (${tom.slice(5)})</button>
        </div>
      </div>

      <div class="field">
        <label>カレンダーから製造日を選択</label>
        <input type="date" class="inp num" value="${esc(startState.date)}" onchange="selectStartDate(this.value)">
      </div>

      <div class="info-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <strong class="num">${fmtFullDate(startState.date)}</strong>
        ${existing
          ? (existing.sheetRec
            ? `<span class="badge b-ok">✓ 記録済データあり（開いて確認・編集）</span>`
            : `<span class="badge b-blue">📝 入力途中データあり（続きから再開）</span>`)
          : `<span class="badge b-warn">✨ 新規日報を作成します</span>`}
      </div>

      <div class="grid-2">
        <div class="field">
          <label>開始時間（10分刻み）</label>
          <select class="sel num" onchange="startState.start=this.value">
            ${TIME_OPTS.map((t) => `<option value="${t}" ${startState.start === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>終了時間（後から入力可）</label>
          <select class="sel num" onchange="startState.end=this.value">
            <option value="" ${!startState.end ? 'selected' : ''}>（未入力）</option>
            ${TIME_OPTS.map((t) => `<option value="${t}" ${startState.end === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>
    <div class="m-foot" style="justify-content:space-between">
      <button class="btn" onclick="closeModal('m-start');openLogOverlay()">📂 過去ログを見る</button>
      <button class="btn primary" onclick="confirmStartupModal()">この日時で日報を開始 →</button>
    </div>
  `;
}

function confirmStartupModal() {
  if (!startState.date) return toast('製造日を選択してください');
  if (!store.days[startState.date]) {
    store.days[startState.date] = makeBlankDay(startState.date, startState.start, startState.end);
  } else {
    store.days[startState.date].s1.start = startState.start;
    store.days[startState.date].s1.end = startState.end;
  }
  store.curDate = startState.date;
  save();
  closeModal('m-start');
  render();
  toast(`${fmtFullDate(startState.date)} の日報を開きました`);
}

// ========== 日時修正モーダル（1: データ移動 / 2: 別の日へ切替） ==========
let editDtState = {
  mode: 'move', // 'move' | 'switch'
  targetDate: TODAY_STR,
  confirmOverwrite: false
};

function openEditDtModal() {
  editDtState = {
    mode: 'move',
    targetDate: store.curDate,
    confirmOverwrite: false
  };
  renderEditDtModal();
  openModal('m-editdt');
}

function renderEditDtModal() {
  const cur = store.curDate;
  const tgt = editDtState.targetDate;
  const sameDate = tgt === cur;
  const targetExists = !sameDate && Boolean(store.days[tgt]);
  const savedDates = sortedDates();

  document.getElementById('m-editdt-inner').innerHTML = `
    <div class="m-head">
      <strong>📅 製造日の修正・日付切替</strong>
      <button class="h-badge log" onclick="closeModal('m-editdt')">✕</button>
    </div>
    <div class="m-body" style="display:flex;flex-direction:column;gap:11px">
      <div class="seg" style="margin-bottom:0">
        <button class="${editDtState.mode === 'move' ? 'active' : ''}" onclick="editDtState.mode='move';editDtState.confirmOverwrite=false;renderEditDtModal()">① 日付ミス修正（データ移動）</button>
        <button class="${editDtState.mode === 'switch' ? 'active' : ''}" onclick="editDtState.mode='switch';editDtState.confirmOverwrite=false;renderEditDtModal()">② 別の日付を開く（切替）</button>
      </div>

      ${editDtState.mode === 'move' ? `
        <div class="info-box">
          現在開いている <strong class="num">${fmtFullDate(cur)}</strong> の入力データを、正しい製造日へそのまま移動します。
        </div>
        <div class="field">
          <label>移動先の正しい製造日</label>
          <input type="date" class="inp num" value="${esc(tgt)}" onchange="editDtState.targetDate=this.value;editDtState.confirmOverwrite=false;renderEditDtModal()">
        </div>
        ${targetExists ? `
          <div class="info-box" style="background:var(--err-bg);border-color:var(--err-bd);color:var(--err-ink)">
            <strong>⚠ 移動先（${fmtFullDate(tgt)}）には既に日報データが存在します。</strong><br>
            このまま実行すると移動先の既存データが上書きされます。よろしいですか？
            <div style="margin-top:8px">
              <button class="pill ng ${editDtState.confirmOverwrite ? 'active' : ''}" style="min-height:40px" onclick="editDtState.confirmOverwrite=!editDtState.confirmOverwrite;renderEditDtModal()">
                ${editDtState.confirmOverwrite ? '✓ 上書きに同意しました' : '上書きを許可する（確認チェック）'}
              </button>
            </div>
          </div>
        ` : ''}
      ` : `
        <div class="info-box">
          現在のデータ（<span class="num">${cur}</span>）は保存したまま、別の日付の日報に切り替えます。
        </div>
        <div class="field">
          <label>保存済みの日付から切替</label>
          <div class="pills">
            ${savedDates.map((dt) => `<button class="pill blue num ${tgt === dt ? 'active' : ''}" style="min-height:38px;padding:0 10px;font-size:12.5px" onclick="editDtState.targetDate='${dt}';renderEditDtModal()">${dt}</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <label>またはカレンダーで任意の日付を指定</label>
          <input type="date" class="inp num" value="${esc(tgt)}" onchange="editDtState.targetDate=this.value;renderEditDtModal()">
        </div>
      `}
    </div>
    <div class="m-foot">
      <button class="btn" onclick="closeModal('m-editdt')">キャンセル</button>
      ${editDtState.mode === 'move'
        ? `<button class="btn ${targetExists ? 'danger' : 'primary'}" ${sameDate || !tgt || (targetExists && !editDtState.confirmOverwrite) ? 'disabled' : ''} onclick="execMoveDate()">
            ${targetExists ? '既存データを上書きして移動' : 'この日付へデータを移動'}
          </button>`
        : `<button class="btn primary" ${!tgt ? 'disabled' : ''} onclick="execSwitchDate()">この日付の日報を開く</button>`}
    </div>
  `;
}

function execMoveDate() {
  const from = store.curDate;
  const to = editDtState.targetDate;
  if (!to || from === to) return;
  const moving = normalizeDay(JSON.parse(JSON.stringify(store.days[from])), to);
  moving.date = to;
  store.days[to] = moving;
  delete store.days[from];
  store.curDate = to;
  save();
  closeModal('m-editdt');
  render();
  toast(`日報データを ${fmtFullDate(to)} へ移動しました`);
}

function execSwitchDate() {
  const to = editDtState.targetDate;
  if (!to) return;
  if (!store.days[to]) {
    store.days[to] = makeBlankDay(to);
  }
  store.curDate = to;
  save();
  closeModal('m-editdt');
  render();
  toast(`${fmtFullDate(to)} の日報に切り替えました`);
}

// ========== 専用温度ピッカー（手打ち完全不可） ==========
let tp = {
  open: false,
  mode: 'storage', // 'storage' | 'blast'
  per: 'm',
  idx: 0,
  blastIdx: 0,
  blastField: 'preTemp'
};

function openStorageTempPicker(per, idx) {
  closeKp();
  tp = { open: true, mode: 'storage', per, idx, blastIdx: 0, blastField: 'preTemp' };
  hlTempId = TEMP_DEFS[idx] ? TEMP_DEFS[idx].id : null;
  document.getElementById('tp-bg').classList.add('open');
  renderTp();
}

function openBlastTempPicker(blastIdx, blastField) {
  closeKp();
  tp = { open: true, mode: 'blast', per: 'm', idx: 0, blastIdx, blastField };
  hlTempId = null;
  document.getElementById('tp-bg').classList.add('open');
  renderTp();
}

function closeTp() {
  tp.open = false;
  hlTempId = null;
  document.getElementById('tp-bg').classList.remove('open');
  document.getElementById('tp-sheet').classList.remove('open');
  render();
}

function pickTpVal(val) {
  const d = D();
  if (tp.mode === 'storage') {
    const it = TEMP_DEFS[tp.idx];
    if (!it) return;
    d.s5[tp.per][it.id] = val;
    save();
    if (val !== null && store.ui.tpCont && tp.idx < TEMP_DEFS.length - 1) {
      tp.idx++;
      hlTempId = TEMP_DEFS[tp.idx].id;
      render();
      return;
    }
    closeTp();
    return;
  }

  // blast chiller
  const row = d.s8[tp.blastIdx];
  if (!row) return;
  row[tp.blastField] = val;
  save();
  if (val !== null && store.ui.tpCont && tp.blastField === 'preTemp') {
    tp.blastField = 'postTemp';
    render();
    return;
  }
  closeTp();
}

function renderTp() {
  const el = document.getElementById('tp-sheet');
  el.className = `sheet-panel ${tp.open ? 'open' : ''}`;
  if (!tp.open) return;

  const d = D();
  let title = '';
  let rangeBadge = '';
  let curVal = null;
  let values = [];
  let chipClassFn = () => 'z-ok';

  if (tp.mode === 'storage') {
    const it = TEMP_DEFS[tp.idx];
    const perLbl = tp.per === 'm' ? '朝' : '夕';
    title = `${it.grp}｜${it.name}（${perLbl}）`;
    curVal = d.s5[tp.per][it.id];
    if (it.kind === 'fridge') {
      rangeBadge = '🔒 冷蔵庫専用：0℃〜10℃のみ選択可（手打ち不可）';
      for (let v = 0; v <= 10; v++) values.push(v);
      chipClassFn = (v) => (v <= 5 ? 'z-cool' : 'z-ok');
    } else {
      rangeBadge = '🔒 冷凍庫専用：-22℃〜-15℃のみ選択可（手打ち不可）';
      for (let v = -22; v <= -15; v++) values.push(v);
      chipClassFn = (v) => (v <= -18 ? 'z-cool' : 'z-ok');
    }
  } else {
    const fldLbl = tp.blastField === 'preTemp' ? '開始前温度' : '終了後温度';
    title = `⑧ ブラスト凍結 ${tp.blastIdx + 1}回目｜${fldLbl}`;
    rangeBadge = '🔒 ブラスト専用：-40℃〜-20℃のみ選択可（手打ち不可）';
    curVal = d.s8[tp.blastIdx] ? d.s8[tp.blastIdx][tp.blastField] : null;
    for (let v = -40; v <= -20; v++) values.push(v);
    chipClassFn = (v) => (v <= -30 ? 'z-cool' : 'z-ok');
  }

  const curTxt = (curVal === null || curVal === undefined || curVal === '') ? '未入力' : `${curVal}℃`;

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
      <div>
        <div style="font-size:15px;font-weight:900">${esc(title)}</div>
        <div style="font-size:11.5px;font-weight:800;color:var(--ink-sub);margin-top:2px">${rangeBadge}</div>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <button class="pill blue ${store.ui.tpCont ? 'active' : ''}" style="min-height:36px;padding:0 10px;font-size:12px" onclick="store.ui.tpCont=!store.ui.tpCont;save();renderTp()">
          連続入力: ${store.ui.tpCont ? 'ON' : 'OFF'}
        </button>
        <button onclick="closeTp()" style="border:none;background:#e2e8f0;border-radius:8px;padding:6px 11px;font-weight:900;cursor:pointer">✕</button>
      </div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;background:#f1f5f9;border-radius:10px;padding:7px 12px;margin-bottom:10px">
      <span style="font-size:12.5px;font-weight:800;color:var(--ink-sub)">現在の選択値（他の温度帯は選択不可）</span>
      <strong class="num" style="font-size:20px;color:var(--active)">${curTxt}</strong>
    </div>

    <div class="tp-grid" style="grid-template-columns:repeat(${values.length <= 8 ? 4 : values.length <= 12 ? 6 : 7}, 1fr)">
      ${values.map((v) => `
        <button class="tp-chip num ${chipClassFn(v)} ${Number(curVal) === v && curVal !== null && curVal !== '' ? 'selected' : ''}" onclick="pickTpVal(${v})">
          ${v}℃
        </button>
      `).join('')}
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:11px">
      <button class="btn" style="min-height:42px;font-size:13px" onclick="pickTpVal(null)">未入力に戻す</button>
      ${tp.mode === 'storage' ? `
        <div style="display:flex;gap:6px">
          <button class="btn" style="min-height:42px;font-size:13px" ${tp.idx <= 0 ? 'disabled' : ''} onclick="tp.idx--;hlTempId=TEMP_DEFS[tp.idx].id;render()">← 前の機器</button>
          <button class="btn primary" style="min-height:42px;font-size:13px" ${tp.idx >= TEMP_DEFS.length - 1 ? 'disabled' : ''} onclick="tp.idx++;hlTempId=TEMP_DEFS[tp.idx].id;render()">次の機器 →</button>
        </div>
      ` : `<button class="btn primary" style="min-height:42px;font-size:13px" onclick="closeTp()">閉じる</button>`}
    </div>
  `;
}

// ========== 専用キッチンテンキー（数値・時刻用） ==========
let kp = {
  open: false,
  kind: 'num',
  label: '',
  val: '',
  unit: '',
  onCommit: null,
  onNext: null
};

function openKp(cfg) {
  closeTp();
  kp = {
    open: true,
    kind: cfg.kind || 'num',
    label: cfg.label || '',
    val: cfg.val === null || cfg.val === undefined ? '' : String(cfg.val),
    unit: cfg.unit || '',
    onCommit: cfg.onCommit || null,
    onNext: cfg.onNext || null
  };
  document.getElementById('kp-bg').classList.add('open');
  renderKp();
}

function closeKp() {
  kp.open = false;
  document.getElementById('kp-bg').classList.remove('open');
  document.getElementById('kp-sheet').classList.remove('open');
}

function kpTap(ch) {
  if (ch === 'C') {
    kp.val = '';
  } else if (ch === 'BS') {
    kp.val = kp.val.slice(0, -1);
  } else if (ch === 'NEG') {
    kp.val = kp.val.startsWith('-') ? kp.val.slice(1) : (kp.val ? '-' + kp.val : '-');
  } else if (ch === '.') {
    if (!kp.val.includes('.')) kp.val = (kp.val || '0') + '.';
  } else {
    kp.val = kp.val === '0' ? ch : kp.val + ch;
  }
  renderKp();
}

function kpDelta(delta) {
  if (kp.kind === 'time') {
    const base = parseHM(kp.val);
    const curMin = base === null ? parseHM(nowHMJp()) : base;
    kp.val = fmtHMJp(curMin + delta);
  } else {
    const n = Number(kp.val || 0);
    kp.val = String(Math.round((n + delta) * 10) / 10);
  }
  renderKp();
}

function kpNow() {
  kp.val = nowHMJp();
  renderKp();
}

function kpApply(goNext) {
  const v = kp.kind === 'time' ? kp.val : (kp.val === '' ? null : Number(kp.val));
  if (kp.onCommit) kp.onCommit(v);
  save();
  render();
  if (goNext && kp.onNext) kp.onNext();
  else closeKp();
}

function setKpAlign(a) {
  store.ui.kpAlign = a;
  save();
  renderKp();
}

function renderKp() {
  const el = document.getElementById('kp-sheet');
  el.className = `sheet-panel ${kp.open ? 'open' : ''} ${store.ui.kpAlign === 'left' ? 'left' : store.ui.kpAlign === 'right' ? 'right' : ''}`;
  if (!kp.open) return;

  const q = kp.kind === 'time'
    ? `<button class="pill blue" onclick="kpNow()">現在時刻</button><button class="pill" onclick="kpDelta(-10)">-10分</button><button class="pill" onclick="kpDelta(10)">+10分</button><button class="pill ok active" onclick="kpDelta(100)">+100分</button>`
    : `<button class="pill" onclick="kpDelta(-50)">-50</button><button class="pill" onclick="kpDelta(-10)">-10</button><button class="pill" onclick="kpDelta(-1)">-1</button><button class="pill" onclick="kpDelta(1)">+1</button><button class="pill" onclick="kpDelta(10)">+10</button><button class="pill" onclick="kpDelta(50)">+50</button><button class="pill" onclick="kpDelta(100)">+100</button>`;

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:7px">
      <strong style="font-size:13px">${esc(kp.label)}</strong>
      <div style="display:flex;gap:4px">
        ${['left', 'full', 'right'].map((a) => `<button onclick="setKpAlign('${a}')" style="border:1px solid #cbd5e1;border-radius:6px;padding:3px 7px;font-size:11px;font-weight:800;cursor:pointer;background:${store.ui.kpAlign === a ? '#0f172a' : '#fff'};color:${store.ui.kpAlign === a ? '#fff' : '#0f172a'}">${a === 'left' ? '左寄せ' : a === 'right' ? '右寄せ' : 'フル幅'}</button>`).join('')}
        <button onclick="closeKp()" style="border:none;background:#e2e8f0;border-radius:6px;padding:3px 9px;font-weight:900;cursor:pointer">✕</button>
      </div>
    </div>
    <div class="kp-val num"><span>${esc(kp.val || '未入力')} ${esc(kp.unit || '')}</span></div>
    <div class="kp-quick">${q}</div>
    ${kp.kind === 'time'
      ? `<div class="grid-2"><button class="kp-key" onclick="kpApply(false)">決定</button><button class="kp-key go" style="grid-column:span 1" onclick="kpApply(true)">決定 → 閉じる</button></div>`
      : `<div class="kp-grid">
          <button class="kp-key" onclick="kpTap('7')">7</button><button class="kp-key" onclick="kpTap('8')">8</button><button class="kp-key" onclick="kpTap('9')">9</button><button class="kp-key sub" onclick="kpTap('BS')">⌫</button>
          <button class="kp-key" onclick="kpTap('4')">4</button><button class="kp-key" onclick="kpTap('5')">5</button><button class="kp-key" onclick="kpTap('6')">6</button><button class="kp-key sub" onclick="kpTap('NEG')">±</button>
          <button class="kp-key" onclick="kpTap('1')">1</button><button class="kp-key" onclick="kpTap('2')">2</button><button class="kp-key" onclick="kpTap('3')">3</button><button class="kp-key sub" onclick="kpTap('C')">C</button>
          <button class="kp-key" onclick="kpTap('0')">0</button><button class="kp-key" onclick="kpTap('.')">.</button><button class="kp-key go" onclick="kpApply(true)">決定</button>
        </div>`}`;
}

// ========== 実施者選択モーダル ==========
let staffCb = null;
function pickStaff(cur, cb) {
  staffCb = cb;
  document.getElementById('m-staff-body').innerHTML = `
    <div class="pills">
      ${STAFF.map((name) => `<button class="pill blue ${cur === name ? 'active' : ''}" style="min-width:96px;flex:1" onclick="chooseStaff('${esc(name)}')">${esc(name)}</button>`).join('')}
    </div>`;
  openModal('m-staff');
}

function chooseStaff(name) {
  closeModal('m-staff');
  if (staffCb) staffCb(name);
  staffCb = null;
}

// ========== 責任者確認＆スプレッドシート記録モーダル ==========
let mgrState = {
  staff: '高見',
  sending: false,
  error: ''
};

function openManagerModal() {
  const sum = getSummaryCounts(D());
  if (!sum.allOk) {
    toast('未完了の項目があります。全項目OKにしてください');
    return;
  }
  mgrState.staff = (D().sheetRec && D().sheetRec.staff) || '高見';
  mgrState.sending = false;
  mgrState.error = '';
  renderManagerModal();
  openModal('m-manager');
}

function renderManagerModal() {
  const d = D();
  const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
  const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
  const inv = Number(d.s3.f1) + Number(d.s3.f2);
  const gasLive = isGasConfigured();

  document.getElementById('m-manager-inner').innerHTML = `
    <div class="m-head">
      <strong>✅ 責任者確認 ＆ スプレッドシート記録</strong>
      <button class="h-badge log" ${mgrState.sending ? 'disabled' : ''} onclick="closeModal('m-manager')">✕</button>
    </div>
    <div class="m-body" style="display:flex;flex-direction:column;gap:12px">
      <div class="info-box" style="background:var(--ok-bg);border-color:var(--ok-bd);color:var(--ok-ink)">
        <strong>✓ 全チェック項目 OK（未入力0・異常0）</strong><br>
        対象日：<span class="num">${fmtFullDate(d.date)}</span>（稼働 ${workDur(d)}）<br>
        餡 ${anKg}kg ／ 皮 ${kwKg}kg ／ 冷凍在庫計 ${inv.toLocaleString()}個
      </div>

      <div class="field">
        <label>責任者を選択</label>
        <div class="pills">
          ${STAFF.map((name) => `<button class="pill ok ${mgrState.staff === name ? 'active' : ''}" style="min-width:86px;flex:1" ${mgrState.sending ? 'disabled' : ''} onclick="mgrState.staff='${esc(name)}';renderManagerModal()">${esc(name)}</button>`).join('')}
        </div>
      </div>

      <div class="info-box" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span>送信モード：</span>
        ${gasLive
          ? `<span class="badge b-ok">🔗 GAS本番連携（スプレッドシートへ実送信）</span>`
          : `<span class="badge b-warn">🧪 モック動作（GAS URL未設定・ローカル記録）</span>`}
      </div>

      ${mgrState.error ? `
        <div class="info-box" style="background:var(--err-bg);border-color:var(--err-bd);color:var(--err-ink)">
          <strong>送信エラー：</strong>${esc(mgrState.error)}<br>
          <span style="font-size:11.5px">オフラインの場合は入力データは端末に自動保存されています。通信復帰後に再度送信してください。</span>
        </div>
      ` : ''}
    </div>
    <div class="m-foot">
      <button class="btn" ${mgrState.sending ? 'disabled' : ''} onclick="closeModal('m-manager')">キャンセル</button>
      <button class="btn ok" ${mgrState.sending ? 'disabled' : ''} onclick="execSheetRecord()">
        ${mgrState.sending ? '⏳ スプレッドシートへ送信中...' : `✅ ${esc(mgrState.staff)} で確定・記録する`}
      </button>
    </div>
  `;
}

async function execSheetRecord() {
  mgrState.sending = true;
  mgrState.error = '';
  renderManagerModal();
  const d = D();

  try {
    const res = await saveRecordToGas(d, mgrState.staff);
    d.finalOk = true;
    d.finalAt = nowHHMM();
    d.sheetRec = {
      at: res.savedAt,
      staff: mgrState.staff,
      sheetName: res.sheetName,
      rowNum: res.rowNum,
      mode: res.mode
    };
    mgrState.sending = false;
    save();
    closeModal('m-manager');
    render();
    toast(`${res.mode}が完了しました（責任者：${mgrState.staff}）`);
  } catch (err) {
    mgrState.sending = false;
    mgrState.error = err.message || String(err);
    renderManagerModal();
  }
}

// ========== 過去ログ一覧 ＆ 詳細ビューオーバーレイ ==========
let logState = {
  open: false,
  filter: 'all', // 'all' | 'recorded' | 'ready' | 'todo' | 'err'
  query: '',
  detailDate: null
};

function openLogOverlay() {
  logState.open = true;
  logState.detailDate = null;
  document.getElementById('log-overlay').classList.add('open');
  renderLogOverlay();
}

function closeLogOverlay() {
  logState.open = false;
  logState.detailDate = null;
  document.getElementById('log-overlay').classList.remove('open');
}

function editLogDate(dt) {
  store.curDate = dt;
  save();
  closeLogOverlay();
  render();
  toast(`${fmtFullDate(dt)} を編集モードで開きました`);
}

function renderLogOverlay() {
  const el = document.getElementById('log-overlay');
  if (!logState.open) return;

  // 詳細プレビュー
  if (logState.detailDate && store.days[logState.detailDate]) {
    const d = store.days[logState.detailDate];
    const sum = getSummaryCounts(d);
    const ti = getTempIssues(d);
    const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
    const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
    const inv = Number(d.s3.f1) + Number(d.s3.f2);
    const trays = d.blastSkip ? 0 : d.s8.reduce((s, r) => s + Number(r.trays || 0), 0);
    const fmtT = (v) => (v === null || v === undefined || v === '') ? '未' : `${v}℃`;

    el.innerHTML = `
      <div class="m-head">
        <div style="display:flex;align-items:center;gap:8px">
          <button class="h-badge log" onclick="logState.detailDate=null;renderLogOverlay()">← 一覧へ</button>
          <strong class="num">${fmtFullDate(d.date)}</strong>
        </div>
        <button class="h-badge log" onclick="closeLogOverlay()">✕</button>
      </div>
      <div style="flex:1;overflow-y:auto;padding:12px">
        <div class="card">
          <div class="card-title">
            <span>サマリー＆確認ステータス</span>
            ${d.sheetRec
              ? `<span class="badge b-ok">✓ 記録済（${esc(d.sheetRec.staff)} / ${esc(d.sheetRec.at)}）</span>`
              : sum.allOk
                ? `<span class="badge b-blue">完了OK（未記録）</span>`
                : `<span class="badge b-warn">未完了（残${sum.incomplete.length}項目）</span>`}
          </div>
          <div class="kv-row"><span>① 稼働時間</span><strong class="num">${esc(d.s1.start || '未')} 〜 ${esc(d.s1.end || '未')}（${workDur(d)}）</strong></div>
          <div class="kv-row"><span>② 製造数</span><strong class="num">餡 ${anKg}kg / 皮 ${kwKg}kg / スープ ${d.s2.soup}ℓ</strong></div>
          <div class="kv-row"><span>③ 在庫・廃棄・移動</span><strong class="num">1F:${d.s3.f1} / 2F:${d.s3.f2}（計${inv.toLocaleString()}個）・廃棄 ${d.s3.waste}個・ルクア ${d.s3.lucua}個</strong></div>
          <div class="kv-row"><span>④ 試食</span><strong>製品 朝:${d.s4a.morning.eval}(${esc(d.s4a.morning.staff)}) / 夕:${d.s4a.evening.eval}(${esc(d.s4a.evening.staff)}) ・ 餡 ${d.s4b.length}回</strong></div>
          <div class="kv-row"><span>⑤ 庫内温度</span><strong>異常 ${ti.errs.length}件 / 未入力 ${ti.empties.length}件（2F朝 ${d.s5.roomM}℃・${d.s5.humM}%）</strong></div>
          <div class="kv-row"><span>⑥ HACCP</span><strong>一般衛生:${d.s6a.every((x) => x.val === '○') ? '全○' : '☓あり'} ／ 重要管理:${d.s6b.every((x) => x.val === '○') ? '全○' : '☓あり'}</strong></div>
          <div class="kv-row"><span>⑦⑧⑨ ブラスト・検食</span><strong>${d.blastSkip ? '対象外（冷凍しない）' : `${d.s8.length}回・計${trays}段（${(trays * 50).toLocaleString()}個）・検食 ${d.s9.done ? 'OK' : '未'}`}</strong></div>
          <div class="kv-row"><span>⑩⑪ 皮・餡・スープ</span><strong>皮 ${d.s10.length}回 ／ 餡投入 ${d.s11a.length}回 ／ スープ ${d.s11b.size}ℓ(${d.s11b.ok ? 'OK' : '未'})</strong></div>
          <div class="kv-row"><span>⑫⑬⑭ 明日製造・タレ・油</span><strong class="num">明日餡 ${d.s12.an10 * 10 + d.s12.an5 * 5}kg ／ タレ ${d.s13.batches.filter((b) => b.ok).length}/${d.s13.batches.length} ／ 油 ${d.s14.batches.filter((b) => b.ok).length}/${d.s14.batches.length}</strong></div>
        </div>

        <div class="card">
          <div class="card-title"><span>⑤ 庫内温度 16箇所詳細（朝 / 夕）</span></div>
          <div class="tbl-wrap">
            <table class="dt num">
              <thead><tr><th>区分</th><th>機器名</th><th>朝 (${esc(d.s5.mTime)})</th><th>夕 (${esc(d.s5.eTime)})</th></tr></thead>
              <tbody>
                ${TEMP_DEFS.map((it) => `<tr><td>${it.grp}</td><td>${it.name}</td><td>${fmtT(d.s5.m[it.id])}</td><td>${fmtT(d.s5.e[it.id])}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="m-foot" style="justify-content:space-between">
        <button class="btn" onclick="openExportModal('day','${d.date}')">📤 この日をCSV/PDF出力</button>
        <button class="btn primary" onclick="editLogDate('${d.date}')">✏️ この日を編集する</button>
      </div>
    `;
    return;
  }

  // 一覧ビュー
  const allDates = sortedDates();
  const q = logState.query.trim().toLowerCase();
  const filtered = allDates.filter((dt) => {
    const d = store.days[dt];
    const sum = getSummaryCounts(d);
    if (q) {
      const hay = `${dt} ${d.s3.memo || ''} ${d.s12.memo || ''} ${d.sheetRec ? d.sheetRec.staff : ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (logState.filter === 'recorded' && !d.sheetRec) return false;
    if (logState.filter === 'ready' && (d.sheetRec || !sum.allOk)) return false;
    if (logState.filter === 'todo' && (d.sheetRec || sum.allOk)) return false;
    if (logState.filter === 'err' && sum.errTotal === 0) return false;
    return true;
  });

  el.innerHTML = `
    <div class="m-head">
      <strong>📂 過去ログ一覧（全${allDates.length}日分）</strong>
      <div style="display:flex;gap:6px">
        ${isGasConfigured() ? `<button class="h-badge sync-on" ${gasSyncState.busy ? 'disabled' : ''} onclick="syncFromGas(false)">${gasSyncState.busy ? '同期中...' : '🔄 GAS同期'}</button>` : ''}
        <button class="h-badge out" onclick="openExportModal('range')">📤 CSV/PDF出力</button>
        <button class="h-badge log" onclick="closeLogOverlay()">✕ 閉じる</button>
      </div>
    </div>
    <div style="padding:10px 12px;background:#fff;border-bottom:1.5px solid var(--line);display:flex;flex-direction:column;gap:8px">
      <div class="pills">
        ${[
          ['all', 'すべて'],
          ['recorded', '記録済'],
          ['ready', '完了OK'],
          ['todo', '未完了'],
          ['err', '異常あり']
        ].map(([k, lbl]) => `<button class="pill blue ${logState.filter === k ? 'active' : ''}" style="min-height:38px;padding:0 11px;font-size:12.5px" onclick="logState.filter='${k}';renderLogOverlay()">${lbl}</button>`).join('')}
      </div>
      <input class="inp" style="min-height:42px;font-size:14px" placeholder="日付 (例: 2026-12) や確認者・メモで検索..." value="${esc(logState.query)}" oninput="logState.query=this.value;renderLogOverlay()">
    </div>
    <div style="flex:1;overflow-y:auto;padding:12px">
      ${filtered.length === 0
        ? `<div class="info-box" style="text-align:center;padding:24px">該当する過去ログがありません。</div>`
        : filtered.map((dt) => {
          const d = store.days[dt];
          const sum = getSummaryCounts(d);
          const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
          const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
          const inv = Number(d.s3.f1) + Number(d.s3.f2);
          const stBadge = d.sheetRec
            ? `<span class="badge b-ok">✓ 記録済 (${esc(d.sheetRec.staff)})</span>`
            : sum.errTotal > 0
              ? `<span class="badge b-err">! 異常 ${sum.errTotal}</span>`
              : sum.allOk
                ? `<span class="badge b-blue">✓ 完了OK</span>`
                : `<span class="badge b-warn">未入力 ${sum.missTotal || sum.incomplete.length}</span>`;
          return `
            <div class="log-card ${dt === store.curDate ? 'is-cur' : ''}" onclick="logState.detailDate='${dt}';renderLogOverlay()">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
                <strong class="num" style="font-size:15px">${fmtFullDate(dt)} ${dt === store.curDate ? '<span class="badge b-blue">表示中</span>' : ''}</strong>
                ${stBadge}
              </div>
              <div class="num" style="font-size:12.5px;color:var(--ink-sub);display:flex;gap:12px;flex-wrap:wrap">
                <span>稼働: ${workDur(d)}</span>
                <span>餡 ${anKg}kg / 皮 ${kwKg}kg</span>
                <span>在庫 ${inv.toLocaleString()}個</span>
                <span>完了 ${sum.ok}/${sum.total}</span>
              </div>
            </div>`;
        }).join('')}
    </div>
  `;
}

// ========== ジャンプ補助 ==========
function jumpFirstErr() {
  const secs = [...BASE_SECS, ...store.customFields.map((f) => ({ id: 'c_' + f.id }))];
  const hit = secs.find((s) => secState(s.id).err > 0);
  if (hit) {
    curSec = hit.id;
    render();
    toast('異常がある項目へ移動しました');
  }
}

function jumpFirstMiss() {
  const secs = [...BASE_SECS, ...store.customFields.map((f) => ({ id: 'c_' + f.id }))];
  const hit = secs.find((s) => secState(s.id).st !== 'ok');
  if (hit) {
    curSec = hit.id;
    render();
    if (hit.id === 's5') {
      const ti = getTempIssues(D());
      if (ti.empties.length) {
        store.ui.tempPer = ti.empties[0].per;
        save();
        render();
      }
    }
  }
}

// ========== 各項目コンテンツ描画 ==========
function stp(label, val, onDec, onInc, onTap) {
  return `<div class="field"><label>${label}</label><div class="stepper"><button onclick="${onDec}">−</button><div class="st-v num" ${onTap ? `onclick="${onTap}"` : ''}>${val}</div><button onclick="${onInc}">＋</button></div></div>`;
}

function renderBatchSection(kind) {
  const d = D();
  const isTare = kind === 's13';
  const title = isTare ? '⑬ タレ仕込み（明日の製造量連動）' : '⑭ 油仕込み（明日の製造量連動）';
  const anKg = d.s12.an10 * 10 + d.s12.an5 * 5;
  const batches = d[kind].batches || [];
  const okCount = batches.filter((b) => b.ok).length;
  const r10 = isTare ? TARE_RECIPE_10 : OIL_RECIPE_10;
  const r5 = isTare ? TARE_RECIPE_5 : OIL_RECIPE_5;

  return `
    <div class="card">
      <div class="card-title">
        <span>${title}</span>
        <span class="badge ${batches.length === 0 || okCount === batches.length ? 'b-ok' : 'b-warn'} num">
          ${batches.length === 0 ? '確認不要（0回）' : `確認 ${okCount} / ${batches.length} 回`}
        </span>
      </div>
      <div class="info-box" style="margin-bottom:11px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span>明日の製造量：<strong class="num">${anKg}kg</strong>（10kg×${d.s12.an10}回 ＋ 5kg×${d.s12.an5}回 ＝ 計${batches.length}回）</span>
        <button class="pill blue" style="min-height:36px;padding:0 11px;font-size:12px" onclick="curSec='s12';render()">⑫明日の製造を変更</button>
      </div>
      ${batches.length === 0 ? `
        <div class="info-box" style="background:var(--ok-bg);border-color:var(--ok-bd);color:var(--ok-ink);font-weight:800;text-align:center;padding:18px">
          ✓ 明日の製造なし（0kg）のため、確認不要（自動OK）です。
        </div>
      ` : `
        ${batches.map((b, i) => `
          <div class="batch-row ${b.ok ? 'is-ok' : 'is-todo'}">
            <div>
              <div style="font-size:16px;font-weight:900;margin-bottom:3px">${i + 1}回目 <span class="badge b-blue num">${b.size}kg用</span></div>
              <div style="font-size:12px;color:var(--ink-sub)">
                ${b.ok ? `確認済：${esc(b.staff || '先谷')}（${esc(b.time || '--:--')}）` : '1回につき1確認が必要です'}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              ${b.ok ? `<button class="pill" style="min-height:44px;padding:0 10px;font-size:12px" onclick="pickStaff('${esc(b.staff || '先谷')}',s=>setVal(x=>x.${kind}.batches[${i}].staff=s))">${esc(b.staff || '先谷')} ▾</button>` : ''}
              <button class="batch-check-btn" onclick="toggleBatchOk('${kind}',${i})">
                ${b.ok ? '✓ 確認OK' : '未確認 → OK'}
              </button>
            </div>
          </div>
        `).join('')}
        <div style="display:flex;gap:8px;margin-top:8px">
          <button class="btn ok" style="flex:1" onclick="setVal(x=>x.${kind}.batches.forEach(b=>{b.ok=true;b.staff=b.staff||'先谷';b.time=b.time||nowHHMM();}))">すべて確認OKにする</button>
          <button class="btn" onclick="setVal(x=>x.${kind}.batches.forEach(b=>{b.ok=false;b.time='';}))">全解除</button>
        </div>
      `}
    </div>
    <div class="card">
      <div class="card-title"><span>配合表（10kg用 ／ 5kg用）</span></div>
      <div class="grid-2">
        <div>
          <div style="font-size:12.5px;font-weight:900;color:var(--active);margin-bottom:6px">10kg用（1回あたり）</div>
          ${r10.map((x) => `<div style="padding:5px 8px;border-bottom:1px solid var(--line-light);display:flex;justify-content:space-between;font-size:13px"><span>${x[0]}</span><strong class="num">${x[1]}</strong></div>`).join('')}
        </div>
        <div>
          <div style="font-size:12.5px;font-weight:900;color:#059669;margin-bottom:6px">5kg用（1回あたり）</div>
          ${r5.map((x) => `<div style="padding:5px 8px;border-bottom:1px solid var(--line-light);display:flex;justify-content:space-between;font-size:13px"><span>${x[0]}</span><strong class="num">${x[1]}</strong></div>`).join('')}
        </div>
      </div>
    </div>`;
}

function renderBody() {
  const d = D();

  if (curSec === 's1') {
    return `<div class="card">
      <div class="card-title">
        <span>① 製造日・稼働時間</span>
        <div style="display:flex;gap:6px;align-items:center">
          <span class="badge b-blue num">稼働 ${workDur()}</span>
          <button class="pill blue active" style="min-height:38px;padding:0 12px;font-size:12.5px" onclick="openEditDtModal()">📅 日時を修正する</button>
        </div>
      </div>
      <div class="info-box" style="margin-bottom:10px">
        現在の製造日：<strong class="num" style="font-size:15px">${fmtFullDate(d.date)}</strong>（日付を間違えた場合は「日時を修正する」からデータをそのまま移動できます）
      </div>
      <div class="grid-2">
        <div class="field"><label>開始時間</label>
          <select class="sel num" onchange="setVal(x=>x.s1.start=this.value)">
            ${TIME_OPTS.map((t) => `<option value="${t}" ${d.s1.start === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>終了時間</label>
          <select class="sel num" onchange="setVal(x=>x.s1.end=this.value)">
            <option value="" ${!d.s1.end ? 'selected' : ''}>（未入力）</option>
            ${TIME_OPTS.map((t) => `<option value="${t}" ${d.s1.end === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>`;
  }

  if (curSec === 's2') {
    const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
    const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
    return `<div class="card">
      <div class="card-title"><span>② 製造数</span><span class="badge b-ok num">餡 ${anKg}kg / 皮 ${kwKg}kg</span></div>
      <div class="grid-2" style="margin-bottom:10px">
        ${stp('餡 10kg回数', d.s2.an10, 'setVal(x=>x.s2.an10=Math.max(0,x.s2.an10-1))', 'setVal(x=>x.s2.an10++)', "openKp({kind:'num',label:'餡10kg回数',val:D().s2.an10,unit:'回',onCommit:v=>D().s2.an10=Math.max(0,Number(v||0))})")}
        ${stp('餡 5kg回数',  d.s2.an5,  'setVal(x=>x.s2.an5=Math.max(0,x.s2.an5-1))',   'setVal(x=>x.s2.an5++)',  "openKp({kind:'num',label:'餡5kg回数',val:D().s2.an5,unit:'回',onCommit:v=>D().s2.an5=Math.max(0,Number(v||0))})")}
        ${stp('皮 12kg回数', d.s2.kawa12, 'setVal(x=>x.s2.kawa12=Math.max(0,x.s2.kawa12-1))', 'setVal(x=>x.s2.kawa12++)', "openKp({kind:'num',label:'皮12kg回数',val:D().s2.kawa12,unit:'回',onCommit:v=>D().s2.kawa12=Math.max(0,Number(v||0))})")}
        ${stp('皮 6kg回数',  d.s2.kawa6,  'setVal(x=>x.s2.kawa6=Math.max(0,x.s2.kawa6-1))',   'setVal(x=>x.s2.kawa6++)',  "openKp({kind:'num',label:'皮6kg回数',val:D().s2.kawa6,unit:'回',onCommit:v=>D().s2.kawa6=Math.max(0,Number(v||0))})")}
      </div>
      <div class="field"><label>スープ容量</label>
        <div class="pills">${[60, 40, 20].map((sz) => `<button class="pill blue num ${d.s2.soup === sz ? 'active' : ''}" onclick="setVal(x=>x.s2.soup=${sz})">${sz}ℓ</button>`).join('')}</div>
      </div>
    </div>`;
  }

  if (curSec === 's3') {
    const tot = Number(d.s3.f1) + Number(d.s3.f2);
    return `<div class="card">
      <div class="card-title"><span>③ 冷凍焼小籠包 在庫・廃棄</span><span class="badge b-blue num">合計 ${tot.toLocaleString()}個</span></div>
      <div class="grid-3">
        ${stp('1F在庫(個)', d.s3.f1, 'setVal(x=>x.s3.f1=Math.max(0,x.s3.f1-50))', 'setVal(x=>x.s3.f1+=50)', "openKp({kind:'num',label:'1F在庫',val:D().s3.f1,unit:'個',onCommit:v=>D().s3.f1=Math.max(0,Number(v||0))})")}
        ${stp('2F在庫(個)', d.s3.f2, 'setVal(x=>x.s3.f2=Math.max(0,x.s3.f2-50))', 'setVal(x=>x.s3.f2+=50)', "openKp({kind:'num',label:'2F在庫',val:D().s3.f2,unit:'個',onCommit:v=>D().s3.f2=Math.max(0,Number(v||0))})")}
        ${stp('廃棄(個)', d.s3.waste, 'setVal(x=>x.s3.waste=Math.max(0,x.s3.waste-1))', 'setVal(x=>x.s3.waste++)', "openKp({kind:'num',label:'廃棄',val:D().s3.waste,unit:'個',onCommit:v=>D().s3.waste=Math.max(0,Number(v||0))})")}
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span>仕込み品残り・配送移動・出来高</span></div>
      <div class="grid-3" style="margin-bottom:10px">
        ${stp('残り餡(kg)', d.s3.remAn, 'setVal(x=>x.s3.remAn=Math.max(0,Math.round((x.s3.remAn-0.5)*10)/10))', 'setVal(x=>x.s3.remAn=Math.round((x.s3.remAn+0.5)*10)/10)', "openKp({kind:'num',label:'残り餡',val:D().s3.remAn,unit:'kg',onCommit:v=>D().s3.remAn=Number(v||0)})")}
        ${stp('残り皮(kg)', d.s3.remKawa, 'setVal(x=>x.s3.remKawa=Math.max(0,Math.round((x.s3.remKawa-0.5)*10)/10))', 'setVal(x=>x.s3.remKawa=Math.round((x.s3.remKawa+0.5)*10)/10)', "openKp({kind:'num',label:'残り皮',val:D().s3.remKawa,unit:'kg',onCommit:v=>D().s3.remKawa=Number(v||0)})")}
        ${stp('イースト皮(kg)', d.s3.remYeast, 'setVal(x=>x.s3.remYeast=Math.max(0,Math.round((x.s3.remYeast-0.5)*10)/10))', 'setVal(x=>x.s3.remYeast=Math.round((x.s3.remYeast+0.5)*10)/10)', "openKp({kind:'num',label:'イースト皮',val:D().s3.remYeast,unit:'kg',onCommit:v=>D().s3.remYeast=Number(v||0)})")}
        ${stp('移動 ルクア(個)', d.s3.lucua, 'setVal(x=>x.s3.lucua=Math.max(0,x.s3.lucua-50))', 'setVal(x=>x.s3.lucua+=50)', "openKp({kind:'num',label:'ルクア移動',val:D().s3.lucua,unit:'個',onCommit:v=>D().s3.lucua=Number(v||0)})")}
        ${stp('移動 心斎橋(個)', d.s3.shinsaibashi, 'setVal(x=>x.s3.shinsaibashi=Math.max(0,x.s3.shinsaibashi-50))', 'setVal(x=>x.s3.shinsaibashi+=50)', "openKp({kind:'num',label:'心斎橋移動',val:D().s3.shinsaibashi,unit:'個',onCommit:v=>D().s3.shinsaibashi=Number(v||0)})")}
        ${stp('蒸小籠包(個)', d.s3.mushi, 'setVal(x=>x.s3.mushi=Math.max(0,x.s3.mushi-10))', 'setVal(x=>x.s3.mushi+=10)', "openKp({kind:'num',label:'蒸小籠包',val:D().s3.mushi,unit:'個',onCommit:v=>D().s3.mushi=Number(v||0)})")}
      </div>
      <input class="inp" placeholder="メモ（任意）" value="${esc(d.s3.memo)}" onchange="setVal(x=>x.s3.memo=this.value)">
    </div>`;
  }

  if (curSec === 's4a') {
    const row = (lbl, key, o) => {
      const req = o.eval !== 'A' && !String(o.note || '').trim();
      return `<div style="border-bottom:1px solid var(--line-light);padding:10px 0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <strong>${lbl}</strong>
          <div class="pills">
            ${['A', 'B', 'C'].map((ev) => `<button class="pill ${ev === 'A' ? 'ok' : ev === 'B' ? 'warn' : 'ng'} ${o.eval === ev ? 'active' : ''}" style="min-width:54px" onclick="setVal(x=>x.s4a.${key}.eval='${ev}')">${ev}</button>`).join('')}
            <button class="pill" onclick="pickStaff('${esc(o.staff)}',s=>setVal(x=>x.s4a.${key}.staff=s))">${esc(o.staff)} ▾</button>
          </div>
        </div>
        <input class="inp ${req ? 'err' : ''}" placeholder="${req ? '※B/C評価のため備考必須' : '備考'}" value="${esc(o.note)}" onchange="setVal(x=>x.s4a.${key}.note=this.value)">
      </div>`;
    };
    return `<div class="info-box" style="margin-bottom:10px"><strong>評価基準：</strong>A＝良好 ／ B＝良好だがわずかに品質変化（備考必須） ／ C＝品質不良（販売不可・備考必須）</div>
      <div class="card">${row('朝（11時ごろ）', 'morning', d.s4a.morning)}${row('夕方（18時ごろ）', 'evening', d.s4a.evening)}</div>`;
  }

  if (curSec === 's4b') {
    return `<div class="card">
      <div class="card-title"><span>④ 餡試食（${d.s4b.length}回）</span><button class="btn primary" onclick="setVal(x=>x.s4b.push({eval:'A',staff:'先谷',note:'OK'}))">＋ 行追加</button></div>
      ${d.s4b.map((o, i) => {
        const req = o.eval !== 'A' && !String(o.note || '').trim();
        return `<div style="border-bottom:1px solid var(--line-light);padding:10px 0">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <strong>${i + 1}回目</strong>
            <div class="pills">
              ${['A', 'B', 'C'].map((ev) => `<button class="pill ${ev === 'A' ? 'ok' : ev === 'B' ? 'warn' : 'ng'} ${o.eval === ev ? 'active' : ''}" style="min-width:54px" onclick="setVal(x=>x.s4b[${i}].eval='${ev}')">${ev}</button>`).join('')}
              <button class="pill" onclick="pickStaff('${esc(o.staff)}',s=>setVal(x=>x.s4b[${i}].staff=s))">${esc(o.staff)} ▾</button>
            </div>
          </div>
          <input class="inp ${req ? 'err' : ''}" placeholder="${req ? '※B/C評価のため備考必須' : '備考'}" value="${esc(o.note)}" onchange="setVal(x=>x.s4b[${i}].note=this.value)">
        </div>`;
      }).join('')}
    </div>`;
  }

  if (curSec === 's5') {
    const mode = store.ui.tempPer;
    const periods = mode === 'all' ? ['m', 'e'] : [mode];
    const groups = ['1F冷蔵庫', '1F冷凍庫', '2F冷蔵庫', '2F冷凍庫'];
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <span class="badge b-lock">🔒 手打ち完全不可｜冷蔵庫：0〜10℃のみ ／ 冷凍庫：-22〜-15℃のみ</span>
        <span class="badge b-blue">タップで専用温度ピッカー起動</span>
      </div>
      <div class="seg">
        <button class="${mode === 'm' ? 'active' : ''}" onclick="store.ui.tempPer='m';save();render()">朝（${esc(d.s5.mTime)}）</button>
        <button class="${mode === 'e' ? 'active' : ''}" onclick="store.ui.tempPer='e';save();render()">夕（${esc(d.s5.eTime)}）</button>
        <button class="${mode === 'all' ? 'active' : ''}" onclick="store.ui.tempPer='all';save();render()">すべて表示</button>
      </div>
      ${periods.map((per) => groups.map((g) => {
        const items = TEMP_DEFS.map((it, idx) => ({ ...it, idx })).filter((it) => it.grp === g);
        const isFr = items[0].kind === 'fridge';
        return `<div class="card">
          <div class="card-title"><span>${g}（${per === 'm' ? '朝' : '夕'}）</span><span class="badge b-gray num">選択範囲 ${isFr ? '0℃〜10℃' : '-22℃〜-15℃'}</span></div>
          <div class="grid-2">
            ${items.map((it) => {
              const v = d.s5[per][it.id];
              const empty = v === null || v === '' || v === undefined;
              const out = !empty && (isFr ? (Number(v) < 0 || Number(v) > 10) : (Number(v) < -22 || Number(v) > -15));
              return `<button class="t-tile ${empty ? 'empty' : out ? 'err' : ''} ${hlTempId === it.id ? 'hl' : ''}" onclick="openStorageTempPicker('${per}',${it.idx})">
                <div class="tt-top"><span>${it.name}</span>${empty ? '<span class="badge b-warn">未入力</span>' : out ? '<span class="badge b-err">範囲外</span>' : '<span class="badge b-ok">✓ OK</span>'}</div>
                <div class="tt-val num">${empty ? 'タップ選択' : v + '℃'}</div>
              </button>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')).join('')}
      <div class="card">
        <div class="card-title"><span>2F 室温・湿度（朝）＆ 温度対応メモ</span></div>
        <div class="grid-2" style="margin-bottom:9px">
          ${stp('室温(℃)', d.s5.roomM, 'setVal(x=>x.s5.roomM--)', 'setVal(x=>x.s5.roomM++)', "openKp({kind:'num',label:'2F室温(朝)',val:D().s5.roomM,unit:'℃',onCommit:v=>D().s5.roomM=Number(v||0)})")}
          ${stp('湿度(%)', d.s5.humM,  'setVal(x=>x.s5.humM--)',  'setVal(x=>x.s5.humM++)',  "openKp({kind:'num',label:'2F湿度(朝)',val:D().s5.humM,unit:'%',onCommit:v=>D().s5.humM=Number(v||0)})")}
        </div>
        <input class="inp" placeholder="温度異常時の対応メモ（任意）" value="${esc(d.s5.note || '')}" onchange="setVal(x=>x.s5.note=this.value)">
      </div>`;
  }

  if (curSec === 's6a' || curSec === 's6b') {
    const isA = curSec === 's6a';
    const arr = d[curSec];
    return `<div class="card">
      <div class="card-title"><span>${isA ? '⑥ 一般衛生管理（6項目）' : '⑥ 重要管理記録 CCP（5項目）'}</span>
        <button class="btn" onclick="setVal(x=>x.${curSec}.forEach(a=>a.val='○'))">すべて○にする</button>
      </div>
      ${arr.map((it, i) => `<div style="border-bottom:1px solid var(--line-light);padding:9px 0">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <strong style="flex:1;font-size:13.5px">${esc(it.name)}</strong>
          <div class="pills">
            <button class="pill ok ${it.val === '○' ? 'active' : ''}" style="min-width:58px" onclick="setVal(x=>x.${curSec}[${i}].val='○')">○</button>
            <button class="pill ng ${it.val === '☓' ? 'active' : ''}" style="min-width:58px" onclick="setVal(x=>x.${curSec}[${i}].val='☓')">☓</button>
          </div>
        </div>
        ${it.val === '☓' ? `<input class="inp ${!String(it.note || '').trim() ? 'err' : ''}" style="margin-top:7px" placeholder="※改善処置・備考を入力（必須）" value="${esc(it.note)}" onchange="setVal(x=>x.${curSec}[${i}].note=this.value)">` : ''}
      </div>`).join('')}
    </div>`;
  }

  if (curSec === 's7') {
    return `<div class="card">
      <div class="card-title"><span>⑦ ブラストチラー設定値</span>
        <button class="pill warn ${d.blastSkip ? 'active' : ''}" onclick="setVal(x=>x.blastSkip=!x.blastSkip)">${d.blastSkip ? '✓ ルクア分冷凍しない(ON)' : 'ルクア分冷凍しない'}</button>
      </div>
      <div class="grid-2 ${d.blastSkip ? 'disabled' : ''}">
        ${stp('冷却時間(分)', d.s7.coolMin, 'setVal(x=>x.s7.coolMin=Math.max(0,x.s7.coolMin-5))', 'setVal(x=>x.s7.coolMin+=5)', "openKp({kind:'num',label:'冷却時間',val:D().s7.coolMin,unit:'分',onCommit:v=>D().s7.coolMin=Number(v||0)})")}
        ${stp('冷却温度(℃)', d.s7.tempCool, 'setVal(x=>x.s7.tempCool--)', 'setVal(x=>x.s7.tempCool++)', "openKp({kind:'num',label:'冷却温度',val:D().s7.tempCool,unit:'℃',onCommit:v=>D().s7.tempCool=Number(v||0)})")}
        ${stp('保冷温度(℃)', d.s7.tempKeep, 'setVal(x=>x.s7.tempKeep--)', 'setVal(x=>x.s7.tempKeep++)', "openKp({kind:'num',label:'保冷温度',val:D().s7.tempKeep,unit:'℃',onCommit:v=>D().s7.tempKeep=Number(v||0)})")}
        ${stp('風速(冷却)', d.s7.fanCool, 'setVal(x=>x.s7.fanCool=Math.max(1,x.s7.fanCool-1))', 'setVal(x=>x.s7.fanCool++)', "openKp({kind:'num',label:'風速(冷却)',val:D().s7.fanCool,unit:'',onCommit:v=>D().s7.fanCool=Number(v||1)})")}
        ${stp('風速(保冷)', d.s7.fanKeep, 'setVal(x=>x.s7.fanKeep=Math.max(1,x.s7.fanKeep-1))', 'setVal(x=>x.s7.fanKeep++)', "openKp({kind:'num',label:'風速(保冷)',val:D().s7.fanKeep,unit:'',onCommit:v=>D().s7.fanKeep=Number(v||1)})")}
      </div>
    </div>`;
  }

  if (curSec === 's8') {
    const trays = d.blastSkip ? 0 : d.s8.reduce((s, r) => s + Number(r.trays || 0), 0);
    return `
      <div style="margin-bottom:8px"><span class="badge b-lock">🔒 温度は手打ち不可・専用ピッカー（-40℃〜-20℃）のみ選択</span></div>
      <div class="card ${d.blastSkip ? 'disabled' : ''}">
        <div class="card-title"><span>⑧ ブラスト凍結記録（予冷基準 -20℃以下）</span><span class="badge b-blue num">${trays}段 / ${(trays * 50).toLocaleString()}個</span></div>
        ${d.s8.map((r, i) => `<div style="border:1.5px solid var(--line-light);border-radius:12px;padding:10px;margin-bottom:9px;background:#f8fafc">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <strong>${i + 1}回目</strong>
            <button class="pill ok ${r.ok ? 'active' : ''}" style="min-height:38px" onclick="setVal(x=>x.s8[${i}].ok=!x.s8[${i}].ok)">${r.ok ? '✓ OK' : '未確認'}</button>
          </div>
          <div class="grid-2" style="margin-bottom:8px">
            <div class="field"><label>開始時刻</label><div class="tap-val num" onclick="openKp({kind:'time',label:'${i + 1}回目開始',val:D().s8[${i}].preT,unit:'',onCommit:v=>D().s8[${i}].preT=v||D().s8[${i}].preT})">${esc(r.preT)}</div></div>
            <div class="field"><label>開始前温度（-40〜-20℃）</label><div class="tap-val num" onclick="openBlastTempPicker(${i},'preTemp')">${r.preTemp !== null && r.preTemp !== undefined ? r.preTemp + '℃' : '選択'} <span style="font-size:11px">▾</span></div></div>
            <div class="field"><label>終了時刻</label><div class="tap-val num" onclick="openKp({kind:'time',label:'${i + 1}回目終了',val:D().s8[${i}].postT,unit:'',onCommit:v=>D().s8[${i}].postT=v||D().s8[${i}].postT})">${esc(r.postT)}</div></div>
            <div class="field"><label>終了後温度（-40〜-20℃）</label><div class="tap-val num" onclick="openBlastTempPicker(${i},'postTemp')">${r.postTemp !== null && r.postTemp !== undefined ? r.postTemp + '℃' : '選択'} <span style="font-size:11px">▾</span></div></div>
          </div>
          ${stp('段数（1段=50個）', r.trays, `setVal(x=>x.s8[${i}].trays=Math.max(0,x.s8[${i}].trays-1))`, `setVal(x=>x.s8[${i}].trays++)`, `openKp({kind:'num',label:'段数',val:D().s8[${i}].trays,unit:'段',onCommit:v=>D().s8[${i}].trays=Number(v||0)})`)}
        </div>`).join('')}
        ${d.s8.length < 8 ? `<button class="btn primary" style="width:100%" onclick="setVal(x=>x.s8.push({preT:'18時0分',preTemp:-30,postT:'19時40分',postTemp:-36,trays:12,ok:false}))">＋ 回を追加</button>` : ''}
      </div>`;
  }

  if (curSec === 's9') {
    return `<div class="card ${d.blastSkip ? 'disabled' : ''}">
      <div class="card-title"><span>⑨ 冷凍保管 2個検食</span></div>
      ${d.blastSkip ? '<div class="info-box">「ルクア分冷凍しない」がONのため対象外です。</div>' : `
      <div class="grid-3" style="margin-bottom:10px">
        <button class="pill ok ${d.s9.done ? 'active' : ''}" onclick="setVal(x=>x.s9.done=!x.s9.done)">${d.s9.done ? '✓ 2個保管済 OK' : '未保管'}</button>
        <div class="tap-val num" onclick="openKp({kind:'time',label:'保管時刻',val:D().s9.time,unit:'',onCommit:v=>D().s9.time=v||D().s9.time})">${esc(d.s9.time)}</div>
        <button class="pill" onclick="pickStaff('${esc(d.s9.staff)}',s=>setVal(x=>x.s9.staff=s))">${esc(d.s9.staff)} ▾</button>
      </div>
      <input class="inp" placeholder="備考" value="${esc(d.s9.note)}" onchange="setVal(x=>x.s9.note=this.value)">`}
    </div>`;
  }

  if (curSec === 's10') {
    return `<div class="card">
      <div class="card-title"><span>⑩ 皮仕込み（水 6,500〜7,100g｜基準6,800g±300g）</span><button class="btn primary" onclick="setVal(x=>x.s10.push({size:'12kg',water:6800,ok:false}))">＋ 回追加</button></div>
      <div class="info-box" style="margin-bottom:10px">12kg配合：強力粉 12,000g / 塩 36g / イースト 600g / ラード 600g</div>
      ${d.s10.length === 0 ? '<div class="info-box">本日は皮仕込みなし（0回）</div>' : d.s10.map((r, i) => `<div style="border:1.5px solid var(--line-light);border-radius:12px;padding:10px;margin-bottom:8px;background:#f8fafc">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px">
          <strong>${i + 1}回目（${esc(r.size)}）</strong>
          <button class="pill ok ${r.ok ? 'active' : ''}" style="min-height:38px" onclick="setVal(x=>x.s10[${i}].ok=!x.s10[${i}].ok)">${r.ok ? '✓ OK' : '未'}</button>
        </div>
        <div class="pills">${WATER_CHIPS.map((w) => `<button class="pill blue num ${Number(r.water) === w ? 'active' : ''}" style="min-height:40px;padding:0 10px" onclick="setVal(x=>x.s10[${i}].water=${w})">${w}g</button>`).join('')}</div>
      </div>`).join('')}
    </div>`;
  }

  if (curSec === 's11a') {
    return `<div class="card">
      <div class="card-title"><span>⑪ 餡投入</span><button class="btn primary" onclick="setVal(x=>x.s11a.push({size:'10kg',ok:false,note:''}))">＋ 回追加</button></div>
      <div class="info-box" style="margin-bottom:10px">10kg/5kg：豚バラ 5000/2500g・モモ 5000/2500g・調味液・背油 1200/600g・野菜・スープ 11000/5500g・油仕込み</div>
      <div class="grid-2">${d.s11a.map((r, i) => `<button class="pill ok ${r.ok ? 'active' : ''}" style="display:flex;justify-content:space-between;align-items:center" onclick="setVal(x=>x.s11a[${i}].ok=!x.s11a[${i}].ok)"><span>${i + 1}回目(${esc(r.size)})</span><span>${r.ok ? '✓ OK' : '未'}</span></button>`).join('')}</div>
    </div>`;
  }

  if (curSec === 's11b') {
    const f = d.s11b.size / 40;
    const rows = [
      ['牛骨', 5000 * f, 'g'], ['豚足', 3000 * f, 'g'], ['豚もも', 5000 * f, 'g'], ['老鶏', 5000 * f, 'g'],
      ['鶏足', 3000 * f, 'g'], ['粒胡椒', 40 * f, 'g'], ['生姜皮', 200 * f, 'g'], ['ゼラチン', 1600 * f, 'g']
    ];
    return `<div class="card">
      <div class="card-title"><span>⑪ スープ仕込み</span>
        <div class="pills">${[60, 40, 20].map((sz) => `<button class="pill blue num ${d.s11b.size === sz ? 'active' : ''}" style="min-height:38px" onclick="setVal(x=>x.s11b.size=${sz})">${sz}ℓ</button>`).join('')}</div>
      </div>
      <div class="grid-2" style="margin-bottom:10px">${rows.map((x) => `<div style="padding:8px 10px;border:1px solid var(--line-light);border-radius:9px;display:flex;justify-content:space-between"><span>${x[0]}</span><strong class="num">${Math.round(x[1])}${x[2]}</strong></div>`).join('')}</div>
      <button class="btn ${d.s11b.ok ? 'ok' : ''}" style="width:100%" onclick="setVal(x=>x.s11b.ok=!x.s11b.ok)">${d.s11b.ok ? '✓ 確認OK' : 'OKにする'}</button>
    </div>`;
  }

  if (curSec === 's12') {
    const anKg = d.s12.an10 * 10 + d.s12.an5 * 5;
    const reqCnt = d.s12.an10 + d.s12.an5;
    const tareOk = (d.s13.batches || []).filter((b) => b.ok).length;
    const oilOk = (d.s14.batches || []).filter((b) => b.ok).length;
    const presets = [
      { lbl: '0kg (なし)', a10: 0, a5: 0 },
      { lbl: '20kg (10×2)', a10: 2, a5: 0 },
      { lbl: '25kg (10×2+5×1)', a10: 2, a5: 1 },
      { lbl: '30kg (10×3)', a10: 3, a5: 0 },
      { lbl: '35kg (10×3+5×1)', a10: 3, a5: 1 },
      { lbl: '40kg (10×4)', a10: 4, a5: 0 }
    ];
    return `
      <div class="card">
        <div class="card-title">
          <span>⑫ 明日の製造（餡・皮）</span>
          <span class="badge b-blue num">餡合計 ${anKg}kg ／ 必要回数 ${reqCnt}回</span>
        </div>
        <div style="margin-bottom:10px">
          <div style="font-size:12px;font-weight:800;color:var(--ink-sub);margin-bottom:5px">クイックプリセット（1タップで回数設定）</div>
          <div class="pills">
            ${presets.map((p) => `<button class="pill blue num ${d.s12.an10 === p.a10 && d.s12.an5 === p.a5 ? 'active' : ''}" style="min-height:42px;padding:0 11px;font-size:12.5px" onclick="updateTomorrowAn(${p.a10},${p.a5})">${p.lbl}</button>`).join('')}
          </div>
        </div>
        <div class="grid-3" style="margin-bottom:10px">
          ${stp('餡 10kg回数 (0〜8)', d.s12.an10, `updateTomorrowAn(${d.s12.an10 - 1},${d.s12.an5})`, `updateTomorrowAn(${d.s12.an10 + 1},${d.s12.an5})`, '')}
          ${stp('餡 5kg回数 (0〜4)',  d.s12.an5,  `updateTomorrowAn(${d.s12.an10},${d.s12.an5 - 1})`, `updateTomorrowAn(${d.s12.an10},${d.s12.an5 + 1})`, '')}
          ${stp('皮 12kg回数', d.s12.kawa12, 'setVal(x=>x.s12.kawa12=Math.max(0,x.s12.kawa12-1))', 'setVal(x=>x.s12.kawa12++)', "openKp({kind:'num',label:'明日 皮12kg',val:D().s12.kawa12,unit:'回',onCommit:v=>D().s12.kawa12=Number(v||0)})")}
        </div>
        <input class="inp" placeholder="明日の製造メモ" value="${esc(d.s12.memo)}" onchange="setVal(x=>x.s12.memo=this.value)">
      </div>
      <div class="card" style="border-color:var(--active);background:#eff6ff">
        <div class="card-title"><span>🔗 タレ・油 連動ステータス（1回につき1確認必須）</span></div>
        <div class="grid-2">
          <button class="btn ${tareOk === reqCnt ? 'ok' : 'primary'}" style="display:flex;justify-content:space-between;align-items:center" onclick="curSec='s13';render()">
            <span>⑬ タレ仕込み</span><strong class="num">${tareOk}/${reqCnt}回 →</strong>
          </button>
          <button class="btn ${oilOk === reqCnt ? 'ok' : 'primary'}" style="display:flex;justify-content:space-between;align-items:center" onclick="curSec='s14';render()">
            <span>⑭ 油仕込み</span><strong class="num">${oilOk}/${reqCnt}回 →</strong>
          </button>
        </div>
      </div>`;
  }

  if (curSec === 's13' || curSec === 's14') return renderBatchSection(curSec);

  if (curSec.startsWith('c_')) {
    const f = store.customFields.find((x) => 'c_' + x.id === curSec);
    if (!f) return '';
    const v = d.customVals[f.id] ?? '';
    return `<div class="card">
      <div class="card-title"><span>${esc(f.name)} ${f.unit ? `(${esc(f.unit)})` : ''}</span>
        <button class="btn danger" style="min-height:36px;font-size:12px" onclick="delCustom('${f.id}')">この項目を削除</button>
      </div>
      ${f.rule ? `<div class="info-box" style="margin-bottom:10px">基準値：${esc(f.rule)}</div>` : ''}
      ${f.type === 'okng'
        ? `<div class="pills"><button class="pill ok ${v === '○' ? 'active' : ''}" onclick="setVal(x=>x.customVals['${f.id}']='○')">○</button><button class="pill ng ${v === '☓' ? 'active' : ''}" onclick="setVal(x=>x.customVals['${f.id}']='☓')">☓</button></div>`
        : f.type === 'check'
          ? `<button class="btn ${v === 'OK' ? 'ok' : ''}" style="width:100%" onclick="setVal(x=>x.customVals['${f.id}']=x.customVals['${f.id}']==='OK'?'':'OK')">${v === 'OK' ? '✓ 確認済 OK' : 'チェックする'}</button>`
          : f.type === 'number'
            ? `<div class="tap-val num" onclick="openKp({kind:'num',label:'${esc(f.name)}',val:D().customVals['${f.id}'],unit:'${esc(f.unit)}',onCommit:val=>D().customVals['${f.id}']=val})">${v === '' ? 'タップ入力' : v + ' ' + esc(f.unit)}</div>`
            : `<input class="inp" value="${esc(v)}" placeholder="入力..." onchange="setVal(x=>x.customVals['${f.id}']=this.value)">`}
    </div>`;
  }

  if (curSec === 'out') {
    const sum = getSummaryCounts(d);
    const datesForDb = store.ui.dbScope === 'all' ? sortedDates() : [store.curDate];
    const dbHeader = buildRow(store.curDate).h;
    const dbRows = datesForDb.map((dt) => ({ dt, v: buildRow(dt).v }));
    const gasLive = isGasConfigured();

    return `<div class="card">
      <div class="card-title"><span>全項目 確認マトリクス（タップで直接移動）</span>
        <span class="badge ${sum.allOk ? 'b-ok' : 'b-warn'} num">${sum.ok} / ${sum.total} 項目 OK</span>
      </div>
      <div class="grid-3">${[...BASE_SECS, ...store.customFields.map((f) => ({ id: 'c_' + f.id, label: f.name }))].map((s) => {
        const st = secState(s.id);
        return `<button class="nb st-${st.st}" onclick="curSec='${s.id}';render()"><span class="nl">${esc(s.label)}</span><span class="ns">${st.err ? '!' + st.err : st.miss ? '未' + st.miss : '✓'}</span></button>`;
      }).join('')}</div>
    </div>

    <div class="card" style="border:2px solid ${d.sheetRec ? '#10b981' : sum.allOk ? '#1d4ed8' : '#cbd5e1'};background:${d.sheetRec ? '#ecfdf5' : sum.allOk ? '#eff6ff' : '#f8fafc'}">
      <div class="card-title">
        <span style="font-size:16px">責任者確認 ＆ Googleスプレッドシート記録</span>
        ${d.sheetRec ? `<span class="badge b-ok">✓ ${esc(d.sheetRec.mode || '記録済')}</span>` : sum.allOk ? `<span class="badge b-blue">記録可能</span>` : `<span class="badge b-warn">未完了あり</span>`}
      </div>
      ${d.sheetRec ? `
        <div class="info-box" style="background:#fff;border-color:#6ee7b7;margin-bottom:10px">
          <strong>✅ Googleスプレッドシートに記録済み</strong><br>
          記録日時：<strong class="num">${esc(d.sheetRec.at)}</strong> ／ 責任者：<strong>${esc(d.sheetRec.staff)}</strong><br>
          記録先シート：<strong>${esc(d.sheetRec.sheetName)}</strong>（${d.sheetRec.rowNum}行目）
        </div>
      ` : !sum.allOk ? `
        <div class="info-box" style="background:var(--warn-bg);border-color:var(--warn-bd);color:var(--warn-ink);margin-bottom:10px">
          <strong>残り ${sum.incomplete.length} 項目が未完了です。</strong>すべてOKになると「責任者確認」ボタンが押せます。
          <div class="pills" style="margin-top:8px">
            ${sum.incomplete.map((it) => `<button class="pill warn active" style="min-height:38px;padding:0 11px;font-size:12.5px" onclick="curSec='${it.id}';render()">→ ${esc(it.label)}</button>`).join('')}
          </div>
        </div>
      ` : `
        <div class="info-box" style="background:#fff;border-color:#93c5fd;margin-bottom:10px;color:#1e40af;font-weight:800">
          ✓ 全 ${sum.total} 項目がOKです！「責任者確認」を押してスプレッドシートへ記録してください。
        </div>
      `}
      <button id="btn-manager-confirm" class="btn ${sum.allOk ? 'ok' : ''}" style="width:100%;min-height:58px;font-size:17px;font-weight:900;${!sum.allOk ? 'background:#cbd5e1;color:#475569;border-color:#94a3b8;' : ''}" ${!sum.allOk ? 'disabled' : ''} onclick="openManagerModal()">
        ${d.sheetRec ? '✓ 責任者確認済（再記録・更新する）' : '✅ 責任者確認（スプレッドシートへ記録）'}
      </button>
    </div>

    <div class="card">
      <div class="card-title">
        <span>Googleスプレッドシート連携・設定</span>
        <div class="pills">
          <button class="pill ${store.ui.sheetTab === 'db' ? 'active' : ''}" style="min-height:36px" onclick="store.ui.sheetTab='db';save();render()">推奨DB形式</button>
          <button class="pill ${store.ui.sheetTab === 'sum' ? 'active' : ''}" style="min-height:36px" onclick="store.ui.sheetTab='sum';save();render()">A4縦サマリー</button>
          <button class="pill ${store.ui.sheetTab === 'gas' ? 'active' : ''}" style="min-height:36px" onclick="store.ui.sheetTab='gas';save();render()">GAS接続設定</button>
        </div>
      </div>

      ${store.ui.sheetTab === 'db' ? `
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <button class="pill blue ${store.ui.dbScope === 'one' ? 'active' : ''}" style="min-height:34px;font-size:12px" onclick="store.ui.dbScope='one';save();render()">本日のみ (1行)</button>
          <button class="pill blue ${store.ui.dbScope === 'all' ? 'active' : ''}" style="min-height:34px;font-size:12px" onclick="store.ui.dbScope='all';save();render()">全保存日 (${sortedDates().length}行)</button>
        </div>
        <div class="tbl-wrap"><table class="dt"><thead><tr>${dbHeader.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${dbRows.map((r) => `<tr style="${r.dt === store.curDate && d.sheetRec ? 'background:#dcfce7;font-weight:800' : ''}">${r.v.map((x) => `<td class="num">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ` : store.ui.sheetTab === 'sum' ? `
        <div class="info-box">
          <strong>${fmtFullDate(d.date)} YUNYUN 焼小籠包製造日報</strong><br>
          稼働：${esc(d.s1.start || '未')}〜${esc(d.s1.end || '未')}（${workDur()}）／ 餡 ${d.s2.an10 * 10 + d.s2.an5 * 5}kg・皮 ${d.s2.kawa12 * 12 + d.s2.kawa6 * 6}kg ／ 在庫合計 ${Number(d.s3.f1) + Number(d.s3.f2)}個 ／ 明日製造 ${d.s12.an10 * 10 + d.s12.an5 * 5}kg（タレ ${d.s13.batches.filter((b) => b.ok).length}/${d.s13.batches.length}・油 ${d.s14.batches.filter((b) => b.ok).length}/${d.s14.batches.length}）／ 責任者確認：${d.sheetRec ? `${esc(d.sheetRec.staff)} (${esc(d.sheetRec.at)})` : '未記録'}
        </div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:10px">
          <div class="info-box" style="background:${gasLive ? 'var(--ok-bg)' : 'var(--warn-bg)'};border-color:${gasLive ? 'var(--ok-bd)' : 'var(--warn-bd)'}">
            <strong>接続状態：</strong>${gasLive ? '🔗 GAS WebアプリURL設定済（実通信モード）' : '🧪 GAS URL未設定（モックモードで動作中）'}
            ${store.ui.lastGasSyncAt ? `<br>最終同期：<span class="num">${esc(store.ui.lastGasSyncAt)}</span>` : ''}
            ${gasSyncState.lastMessage ? `<br><span style="font-size:12px">${esc(gasSyncState.lastMessage)}</span>` : ''}
          </div>
          <div class="field">
            <label>GAS Webアプリ デプロイURL（.../exec）</label>
            <input class="inp" id="inp-gas-url" placeholder="https://script.google.com/macros/s/xxxxx/exec" value="${esc(store.ui.gasUrl || '')}" onchange="store.ui.gasUrl=this.value.trim();save();render();toast('GAS URLを保存しました')">
          </div>
          <div class="field">
            <label>APIトークン（任意：gas/Code.gs の API_TOKEN と一致させる）</label>
            <input class="inp" id="inp-gas-token" type="password" placeholder="未設定の場合は空欄のまま" value="${esc(store.ui.gasToken || '')}" onchange="store.ui.gasToken=this.value.trim();save();toast('APIトークンを保存しました')">
          </div>
          <div class="grid-2">
            <button class="btn primary" ${gasSyncState.busy ? 'disabled' : ''} onclick="testGasConnection()">🔌 接続テスト (ping)</button>
            <button class="btn ok" ${gasSyncState.busy ? 'disabled' : ''} onclick="syncFromGas(false)">🔄 過去ログをGASから同期</button>
          </div>
          <div class="info-box" style="font-size:12px">
            <strong>📄 スプレッドシート側コード：</strong>プロジェクト内の <code>gas/Code.gs</code> をGoogleスプレッドシートの「拡張機能 → Apps Script」に貼り付けてウェブアプリとしてデプロイしてください。
          </div>
        </div>
      `}

      <div class="grid-2" style="margin-top:10px">
        <button class="btn primary" onclick="openExportModal('day', store.curDate)">📤 日報出力（CSV / PDF：日・期間・月）</button>
        <button class="btn" onclick="copyTSV()">📋 TSVコピー（貼付用）</button>
      </div>
    </div>`;
  }

  return '';
}

// ========== カスタム項目追加・削除 ==========
function addCustomField() {
  const name = document.getElementById('cf-name').value.trim();
  if (!name) return toast('項目名を入力してください');
  const f = {
    id: String(Date.now()),
    name,
    type: document.getElementById('cf-type').value,
    unit: document.getElementById('cf-unit').value.trim(),
    rule: document.getElementById('cf-rule').value.trim()
  };
  store.customFields.push(f);
  document.getElementById('cf-name').value = '';
  document.getElementById('cf-unit').value = '';
  document.getElementById('cf-rule').value = '';
  curSec = 'c_' + f.id;
  save();
  closeModal('m-add');
  render();
  toast(`「${name}」を上部バーに追加しました`);
}

function delCustom(id) {
  store.customFields = store.customFields.filter((x) => x.id !== id);
  curSec = 'out';
  save();
  render();
  toast('カスタム項目を削除しました');
}

// ========== 全体レンダリング ==========
function render() {
  const d = D();
  const sum = getSummaryCounts(d);
  const pct = Math.round((sum.ok / Math.max(1, sum.total)) * 100);
  const gasLive = isGasConfigured();

  // 1. 上部HUDヘッダー
  document.getElementById('hud-top').innerHTML = `
    <div class="hud-row">
      <button class="hud-dt-btn" id="btn-hud-dt" onclick="openEditDtModal()" title="タップして日時修正・日付切替">
        <div>
          <div class="hud-dt-main num">📅 ${fmtFullDate(d.date)}</div>
          <div class="hud-dt-sub num">${esc(d.s1.start || '未')} 〜 ${esc(d.s1.end || '未')}（タップで修正）</div>
        </div>
      </button>
      <div class="hud-right">
        <button class="h-badge ${gasLive ? 'sync-on' : 'sync-off'}" onclick="store.ui.sheetTab='gas';save();goSec('out')" title="GAS連携設定">
          ${gasSyncState.busy ? '⏳ 同期中' : gasLive ? '🔗 GAS接続' : '⚙ GAS未設定'}
        </button>
        <button class="h-badge log num" id="btn-open-logs" onclick="closeAllSheets();openLogOverlay()">📂 過去ログ(${sortedDates().length})</button>
        ${sum.errTotal
          ? `<button class="h-badge err num" onclick="jumpFirstErr()">! 異常${sum.errTotal}</button>`
          : `<button class="h-badge ok" onclick="toast('異常はありません')">✓ 正常</button>`}
        <button class="h-badge out" id="btn-open-export" onclick="openExportModal('day', store.curDate)">📤 出力</button>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <div class="prog-track"><div class="prog-fill" style="width:${pct}%"></div></div>
      <span class="num" style="font-size:11px;font-weight:800;color:#cbd5e1;white-space:nowrap">${sum.ok}/${sum.total} (${pct}%)</span>
    </div>`;

  // 2. 全項目ダイレクト上部バー
  const nav = document.getElementById('all-nav');
  nav.className = store.ui.navWrap ? 'mode-wrap' : 'mode-scroll';
  const secs = getAllSecs();
  nav.innerHTML = `<div class="nav-grid">
    ${secs.map((s) => {
      const st = secState(s.id);
      const badge = st.err ? `!${st.err}` : st.miss ? `未${st.miss}` : 'OK';
      return `<button class="nb st-${st.st} ${curSec === s.id ? 'active' : ''}" data-sec="${s.id}" onclick="goSec('${s.id}')">
        <span class="nl">${esc(s.label)}</span>
        <span class="ns num">${badge}</span>
      </button>`;
    }).join('')}
    <button class="nb st-add" id="btn-add-custom" onclick="openModal('m-add')"><span class="nl">＋追加</span></button>
  </div>`;

  // 3. メイン作業エリア
  const curObj = secs.find((x) => x.id === curSec) || secs[0];
  document.getElementById('main').innerHTML = `
    <div class="sec-head"><h1 class="sec-title">${esc(curObj.label)}</h1></div>
    ${renderBody()}`;

  // 4. 下部固定親指アクションバー
  const idx = secs.findIndex((x) => x.id === curSec);
  const prevSec = secs[Math.max(0, idx - 1)];
  const nextSec = secs[Math.min(secs.length - 1, idx + 1)];
  document.getElementById('bottom-bar').innerHTML = `
    <button class="bb-btn" ${idx <= 0 ? 'disabled' : ''} onclick="goSec('${prevSec.id}')">← 前の項目</button>
    ${sum.allOk
      ? `<button class="bb-btn ok" onclick="goSec('out')">${d.sheetRec ? '✓ スプシ記録済' : '✅ 責任者確認へ'}</button>`
      : `<button class="bb-btn warn" onclick="jumpFirstMiss()">未入力へ (${sum.missTotal || sum.incomplete.length})</button>`}
    <button class="bb-btn" onclick="closeAllSheets();openLogOverlay()">過去ログ</button>
    <button class="bb-btn next" ${idx >= secs.length - 1 ? 'disabled' : ''} onclick="goSec('${nextSec.id}')">次の項目 →</button>`;

  if (tp.open && curSec !== 's5' && curSec !== 's8') {
    closeAllSheets();
  }
  if (tp.open) renderTp();
  if (kp.open) renderKp();
  if (logState.open) renderLogOverlay();
}

// ========== 端末フレーム・設定・PWA初期化 ==========
function isNativeTabletOrPwa() {
  const standalone =
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;
  const isIPad =
    /iPad/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return standalone || isIPad;
}

function applyFrame() {
  const [w, h] = store.ui.device.split('x').map(Number);
  const scr = document.getElementById('screen');
  scr.style.width = w + 'px';
  scr.style.height = h + 'px';
  const scaler = document.getElementById('scaler');
  if (document.body.classList.contains('fs-mode')) return;
  const sw = window.innerWidth - 36;
  const sh = window.innerHeight - 72;
  const z = Math.min(1, sw / (w + 32), sh / (h + 32));
  scaler.style.transform = `scale(${z})`;
}

function setDevice(v) {
  store.ui.device = v;
  save();
  applyFrame();
  render();
}

function setFullscreen(on) {
  document.body.classList.toggle('fs-mode', on);
  applyFrame();
}

function toggleSize() {
  store.ui.sizeLg = !store.ui.sizeLg;
  document.body.classList.toggle('size-lg', store.ui.sizeLg);
  document.getElementById('btn-size').textContent = store.ui.sizeLg ? '文字/ボタン: 大' : '文字/ボタン: 標準';
  save();
  render();
}

function toggleNavMode() {
  store.ui.navWrap = !store.ui.navWrap;
  const b = document.getElementById('btn-navmode');
  b.textContent = store.ui.navWrap ? '上部バー: 全表示' : '上部バー: 1行';
  b.classList.toggle('on', store.ui.navWrap);
  save();
  render();
}

function doReset() {
  localStorage.removeItem(STORE_KEY);
  store = initStore();
  curSec = 's5';
  closeModal('m-reset');
  applyFrame();
  render();
  openStartupModal();
  toast('初期プリセットデータ（5日分）に戻しました');
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('ServiceWorker registration failed:', err);
    });
  }
}

window.addEventListener('resize', applyFrame);
window.addEventListener('DOMContentLoaded', () => {
  if (isNativeTabletOrPwa()) {
    document.body.classList.add('fs-mode', 'pwa-native');
  }
  const selDev = document.getElementById('sel-dev');
  if (selDev) selDev.value = store.ui.device;
  document.body.classList.toggle('size-lg', !!store.ui.sizeLg);
  const btnSize = document.getElementById('btn-size');
  if (btnSize) btnSize.textContent = store.ui.sizeLg ? '文字/ボタン: 大' : '文字/ボタン: 標準';
  const btnNav = document.getElementById('btn-navmode');
  if (btnNav) {
    btnNav.textContent = store.ui.navWrap ? '上部バー: 全表示' : '上部バー: 1行';
    btnNav.classList.toggle('on', !!store.ui.navWrap);
  }

  registerServiceWorker();
  applyFrame();
  render();
  openStartupModal();

  // GAS URL設定済の場合は起動時にバックグラウンド同期
  if (isGasConfigured()) {
    syncFromGas(true);
  }
});
