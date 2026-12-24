// ============================================================================
// YUNYUN 焼小籠包製造日報 — 状態管理・localStorage永続化・バリデーション
// ============================================================================

const TODAY_STR = todayYMD();

function makeNormalTemps() {
  const obj = {};
  TEMP_DEFS.forEach((it) => {
    obj[it.id] = it.def;
  });
  return obj;
}

function makeEmptyTemps() {
  const obj = {};
  TEMP_DEFS.forEach((it) => {
    obj[it.id] = null;
  });
  return obj;
}

/**
 * ⑫明日の製造量（10kg回数 / 5kg回数）に完全連動して⑬タレ・⑭油バッチ配列を同期
 * 10kg または 5kg を 1回 としてカウントし、既存の確認済ステータスを可能な限り保持する
 */
function syncBatches(existing, an10, an5) {
  const prev = Array.isArray(existing) ? existing : [];
  const prev10 = prev.filter((b) => Number(b.size) === 10);
  const prev5 = prev.filter((b) => Number(b.size) === 5);
  const out = [];

  for (let i = 0; i < Math.max(0, Number(an10) || 0); i++) {
    const old = prev10[i];
    out.push(
      old
        ? { size: 10, ok: !!old.ok, staff: old.staff || '', time: old.time || '' }
        : { size: 10, ok: false, staff: '', time: '' }
    );
  }
  for (let i = 0; i < Math.max(0, Number(an5) || 0); i++) {
    const old = prev5[i];
    out.push(
      old
        ? { size: 5, ok: !!old.ok, staff: old.staff || '', time: old.time || '' }
        : { size: 5, ok: false, staff: '', time: '' }
    );
  }
  return out;
}

function makeBlankDay(dateStr, start = '8時30分', end = '') {
  return {
    date: dateStr,
    s1: { start, end },
    s2: { an10: 3, an5: 0, kawa12: 4, kawa6: 0, soup: 60 },
    s3: {
      f1: 0, f2: 0, waste: 0,
      remAn: 0, remKawa: 0, remYeast: 0,
      lucua: 0, shinsaibashi: 0, mushi: 0, memo: ''
    },
    s4a: {
      morning: { eval: 'A', staff: '先谷', note: 'OK' },
      evening: { eval: 'A', staff: '先谷', note: 'OK' }
    },
    s4b: [{ eval: 'A', staff: '先谷', note: 'OK' }],
    s5: {
      mTime: '9時0分',
      eTime: '17時0分',
      m: makeEmptyTemps(),
      e: makeEmptyTemps(),
      roomM: 21,
      humM: 55,
      note: ''
    },
    s6a: HACCP_GENERAL_NAMES.map((name) => ({ name, val: '○', note: '' })),
    s6b: HACCP_CCP_NAMES.map((name) => ({ name, val: '○', note: '' })),
    blastSkip: false,
    s7: { coolMin: 100, tempCool: -40, tempKeep: -20, fanCool: 6, fanKeep: 1 },
    s8: [
      { preT: '10時30分', preTemp: -30, postT: '12時10分', postTemp: -36, trays: 12, ok: false }
    ],
    s9: { done: false, time: '18時30分', staff: '先谷', note: '' },
    s10: Array.from({ length: 4 }, () => ({ size: '12kg', water: 6800, ok: false })),
    s11a: Array.from({ length: 3 }, () => ({ size: '10kg', ok: false, note: '' })),
    s11b: { size: 60, ok: false, note: '' },
    s12: { an10: 3, an5: 0, kawa12: 4, memo: '' },
    s13: { batches: syncBatches([], 3, 0), note: '' },
    s14: { batches: syncBatches([], 3, 0), note: '' },
    finalOk: false,
    finalAt: '',
    sheetRec: null,
    customVals: {},
    updatedAt: new Date().toISOString()
  };
}

function normalizeDay(raw, fallbackDate) {
  const base = makeBlankDay((raw && raw.date) || fallbackDate || TODAY_STR);
  if (!raw || typeof raw !== 'object') return base;

  const merged = {
    ...base,
    ...raw,
    s1: { ...base.s1, ...(raw.s1 || {}) },
    s2: { ...base.s2, ...(raw.s2 || {}) },
    s3: { ...base.s3, ...(raw.s3 || {}) },
    s4a: {
      morning: { ...base.s4a.morning, ...((raw.s4a && raw.s4a.morning) || {}) },
      evening: { ...base.s4a.evening, ...((raw.s4a && raw.s4a.evening) || {}) }
    },
    s4b: Array.isArray(raw.s4b) ? raw.s4b : base.s4b,
    s5: {
      ...base.s5,
      ...(raw.s5 || {}),
      m: { ...makeEmptyTemps(), ...((raw.s5 && raw.s5.m) || {}) },
      e: { ...makeEmptyTemps(), ...((raw.s5 && raw.s5.e) || {}) }
    },
    s6a: Array.isArray(raw.s6a) && raw.s6a.length ? raw.s6a : base.s6a,
    s6b: Array.isArray(raw.s6b) && raw.s6b.length ? raw.s6b : base.s6b,
    s7: { ...base.s7, ...(raw.s7 || {}) },
    s8: Array.isArray(raw.s8) ? raw.s8 : base.s8,
    s9: { ...base.s9, ...(raw.s9 || {}) },
    s10: Array.isArray(raw.s10) ? raw.s10 : base.s10,
    s11a: Array.isArray(raw.s11a) ? raw.s11a : base.s11a,
    s11b: { ...base.s11b, ...(raw.s11b || {}) },
    s12: { ...base.s12, ...(raw.s12 || {}) },
    s13: { ...base.s13, ...(raw.s13 || {}) },
    s14: { ...base.s14, ...(raw.s14 || {}) },
    customVals: { ...(raw.customVals || {}) }
  };

  merged.s13.batches = syncBatches(merged.s13.batches, merged.s12.an10, merged.s12.an5);
  merged.s14.batches = syncBatches(merged.s14.batches, merged.s12.an10, merged.s12.an5);
  return merged;
}

function makePresetDays() {
  const days = {};
  const d0 = TODAY_STR;
  const d1 = addDaysYMD(d0, -1);
  const d2 = addDaysYMD(d0, -2);
  const d3 = addDaysYMD(d0, -3);
  const dFirst = d0.slice(0, 8) + '01';
  const dOlder = dFirst === d0 || dFirst === d1 || dFirst === d2 || dFirst === d3
    ? addDaysYMD(d0, -10)
    : dFirst;

  // 1) 本日・残り3箇所（夕・包み台下半分、⑬タレ4回目、⑭油4回目）で全項目OK
  const cur = makeBlankDay(d0, '8時30分', '19時0分');
  cur.s2 = { an10: 4, an5: 0, kawa12: 5, kawa6: 0, soup: 60 };
  cur.s3 = { f1: 4850, f2: 2000, waste: 20, remAn: 0, remKawa: 11.5, remYeast: 6.0, lucua: 2400, shinsaibashi: 0, mushi: 0, memo: '' };
  cur.s4b = [
    { eval: 'A', staff: '先谷', note: 'OK' },
    { eval: 'A', staff: '先谷', note: 'OK' },
    { eval: 'A', staff: '先谷', note: 'OK' },
    { eval: 'A', staff: '先谷', note: 'OK' }
  ];
  cur.s5.m = makeNormalTemps();
  cur.s5.e = { ...makeNormalTemps(), f1f_tsutsumiH: null };
  cur.s8 = [
    { preT: '10時30分', preTemp: -33, postT: '12時10分', postTemp: -38, trays: 12, ok: true },
    { preT: '12時10分', preTemp: -28, postT: '13時50分', postTemp: -35, trays: 12, ok: true },
    { preT: '15時0分',  preTemp: -31, postT: '16時50分', postTemp: -36, trays: 12, ok: true },
    { preT: '17時0分',  preTemp: -34, postT: '18時40分', postTemp: -38, trays: 12, ok: true }
  ];
  cur.s9 = { done: true, time: '19時0分', staff: '先谷', note: '' };
  cur.s10 = Array.from({ length: 5 }, () => ({ size: '12kg', water: 6700, ok: true }));
  cur.s11a = Array.from({ length: 4 }, () => ({ size: '10kg', ok: true, note: '' }));
  cur.s11b = { size: 40, ok: true, note: '' };
  cur.s12 = { an10: 3, an5: 1, kawa12: 4, memo: '年末増産対応' };
  cur.s13.batches = [
    { size: 10, ok: true, staff: '先谷', time: '15:10' },
    { size: 10, ok: true, staff: '先谷', time: '15:25' },
    { size: 10, ok: true, staff: '陳',   time: '15:40' },
    { size: 5,  ok: false, staff: '',    time: '' }
  ];
  cur.s14.batches = [
    { size: 10, ok: true, staff: '先谷', time: '15:15' },
    { size: 10, ok: true, staff: '先谷', time: '15:30' },
    { size: 10, ok: true, staff: '陳',   time: '15:45' },
    { size: 5,  ok: false, staff: '',    time: '' }
  ];
  days[d0] = cur;

  // 2) 昨日（記録済）
  const prev1 = JSON.parse(JSON.stringify(cur));
  prev1.date = d1;
  prev1.s2 = { an10: 3, an5: 1, kawa12: 5, kawa6: 0, soup: 60 };
  prev1.s3 = { f1: 5050, f2: 2200, waste: 10, remAn: 0, remKawa: 8.0, remYeast: 4.0, lucua: 2400, shinsaibashi: 0, mushi: 0, memo: '順調' };
  prev1.s5.m = makeNormalTemps();
  prev1.s5.e = makeNormalTemps();
  prev1.s12 = { an10: 4, an5: 0, kawa12: 5, memo: '' };
  prev1.s13.batches = Array.from({ length: 4 }, (_, i) => ({ size: 10, ok: true, staff: '先谷', time: `16:0${i}` }));
  prev1.s14.batches = Array.from({ length: 4 }, (_, i) => ({ size: 10, ok: true, staff: '陳',   time: `16:1${i}` }));
  prev1.finalOk = true;
  prev1.finalAt = '19:05';
  prev1.sheetRec = { at: `${d1.replace(/-/g, '/')} 19:05`, staff: '高見', sheetName: '日報蓄積DB', rowNum: 5, mode: '記録済' };
  days[d1] = prev1;

  // 3) 2日前（記録済）
  const prev2 = JSON.parse(JSON.stringify(prev1));
  prev2.date = d2;
  prev2.s2 = { an10: 4, an5: 0, kawa12: 8, kawa6: 0, soup: 60 };
  prev2.s3 = { f1: 5100, f2: 2400, waste: 15, remAn: 0, remKawa: 14.0, remYeast: 5.0, lucua: 2400, shinsaibashi: 0, mushi: 0, memo: '' };
  prev2.s5.note = '17時扉開閉集中。全庫内とも基準範囲内で安定。';
  prev2.finalOk = true;
  prev2.finalAt = '19:12';
  prev2.sheetRec = { at: `${d2.replace(/-/g, '/')} 19:12`, staff: '先谷', sheetName: '日報蓄積DB', rowNum: 4, mode: '記録済' };
  days[d2] = prev2;

  // 4) 3日前（記録済・皮0kg）
  const prev3 = JSON.parse(JSON.stringify(prev1));
  prev3.date = d3;
  prev3.s2 = { an10: 3, an5: 1, kawa12: 0, kawa6: 0, soup: 40 };
  prev3.s3 = { f1: 5250, f2: 2300, waste: 12, remAn: 0, remKawa: 2.0, remYeast: 3.0, lucua: 2000, shinsaibashi: 0, mushi: 0, memo: '皮は前日残り使用' };
  prev3.s10 = [];
  prev3.finalOk = true;
  prev3.finalAt = '18:55';
  prev3.sheetRec = { at: `${d3.replace(/-/g, '/')} 18:55`, staff: '高見', sheetName: '日報蓄積DB', rowNum: 3, mode: '記録済' };
  days[d3] = prev3;

  // 5) 月初または10日前（記録済）
  const prevOld = JSON.parse(JSON.stringify(prev1));
  prevOld.date = dOlder;
  prevOld.s2 = { an10: 4, an5: 0, kawa12: 5, kawa6: 0, soup: 60 };
  prevOld.s3 = { f1: 4850, f2: 2000, waste: 20, remAn: 0, remKawa: 11.5, remYeast: 6.0, lucua: 2400, shinsaibashi: 0, mushi: 0, memo: '月初棚卸済' };
  prevOld.finalOk = true;
  prevOld.finalAt = '19:02';
  prevOld.sheetRec = { at: `${dOlder.replace(/-/g, '/')} 19:02`, staff: '高見', sheetName: '日報蓄積DB', rowNum: 2, mode: '記録済' };
  days[dOlder] = prevOld;

  return days;
}

function initStore() {
  return {
    curDate: TODAY_STR,
    days: makePresetDays(),
    customFields: [],
    ui: {
      device: '820x1180',
      sizeLg: false,
      navWrap: true,
      kpAlign: 'full',
      tempPer: 'm',
      tpCont: true,
      sheetTab: 'db',
      dbScope: 'one',
      gasUrl: '',
      gasToken: '',
      lastGasSyncAt: ''
    }
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return initStore();
    const parsed = JSON.parse(raw);
    const def = initStore();
    const days = {};
    Object.keys(parsed.days || {}).forEach((dt) => {
      days[dt] = normalizeDay(parsed.days[dt], dt);
    });
    if (!Object.keys(days).length) return def;
    const curDate = parsed.curDate && days[parsed.curDate] ? parsed.curDate : Object.keys(days).sort().reverse()[0];
    return {
      curDate,
      days,
      customFields: Array.isArray(parsed.customFields) ? parsed.customFields : [],
      ui: { ...def.ui, ...(parsed.ui || {}) }
    };
  } catch (_) {
    return initStore();
  }
}

let store = loadStore();

function save() {
  try {
    const cur = store.days[store.curDate];
    if (cur) cur.updatedAt = new Date().toISOString();
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('localStorage save failed:', err);
  }
}

function D(dateStr) {
  const key = dateStr || store.curDate;
  if (!store.days[key]) {
    store.days[key] = makeBlankDay(key);
  }
  return store.days[key];
}

function sortedDates() {
  return Object.keys(store.days).sort().reverse();
}

function getAllSecs() {
  return [
    ...BASE_SECS,
    ...store.customFields.map((f) => ({ id: 'c_' + f.id, label: f.name })),
    { id: 'out', label: '確認・出力' }
  ];
}

function getTempIssues(dayObj) {
  const d = dayObj || D();
  const errs = [];
  const empties = [];
  ['m', 'e'].forEach((per) => {
    TEMP_DEFS.forEach((it) => {
      const v = d.s5[per][it.id];
      if (v === null || v === '' || v === undefined) {
        empties.push({ per, it });
      } else {
        const n = Number(v);
        const outOfRange = it.kind === 'fridge' ? (n < 0 || n > 10) : (n < -22 || n > -15);
        if (outOfRange) errs.push({ per, it, val: v });
      }
    });
  });
  return { errs, empties };
}

function secState(secId, dayObj) {
  const d = dayObj || D();
  let err = 0;
  let miss = 0;

  if (secId === 's1') {
    if (!d.s1.start) miss++;
    if (!d.s1.end) miss++;
    const st = parseHM(d.s1.start);
    const en = parseHM(d.s1.end);
    if (st !== null && en !== null && en <= st) err++;
  } else if (secId === 's2') {
    if (!d.s2.soup) miss++;
  } else if (secId === 's3') {
    // 在庫・移動は0も正常値
  } else if (secId === 's4a') {
    ['morning', 'evening'].forEach((k) => {
      const o = d.s4a[k];
      if (!o || !o.eval) miss++;
      else {
        if (o.eval === 'C') err++;
        else if (o.eval === 'B' && !String(o.note || '').trim()) miss++;
      }
    });
  } else if (secId === 's4b') {
    if (!d.s4b.length) miss++;
    d.s4b.forEach((o) => {
      if (!o.eval) miss++;
      else {
        if (o.eval === 'C') err++;
        else if (o.eval === 'B' && !String(o.note || '').trim()) miss++;
      }
    });
  } else if (secId === 's5') {
    const ti = getTempIssues(d);
    err = ti.errs.length;
    miss = ti.empties.length;
  } else if (secId === 's6a' || secId === 's6b') {
    d[secId].forEach((it) => {
      if (!it.val) miss++;
      else if (it.val === '☓' && !String(it.note || '').trim()) err++;
    });
  } else if (secId === 's7') {
    if (!d.blastSkip) {
      if (d.s7.coolMin === '' || d.s7.coolMin === null) miss++;
    }
  } else if (secId === 's8') {
    if (!d.blastSkip) {
      if (!d.s8.length) miss++;
      d.s8.forEach((r) => {
        if (r.preTemp === null || r.preTemp === undefined || r.postTemp === null || r.postTemp === undefined) {
          miss++;
        } else {
          if (Number(r.preTemp) < -40 || Number(r.preTemp) > -20) err++;
          if (Number(r.postTemp) < -40 || Number(r.postTemp) > -20) err++;
        }
        if (!r.ok) miss++;
      });
    }
  } else if (secId === 's9') {
    if (!d.blastSkip && !d.s9.done) miss++;
  } else if (secId === 's10') {
    d.s10.forEach((r) => {
      if (!r.ok) miss++;
      if (Number(r.water) < 6500 || Number(r.water) > 7100) err++;
    });
  } else if (secId === 's11a') {
    d.s11a.forEach((r) => {
      if (!r.ok) miss++;
    });
  } else if (secId === 's11b') {
    if (!d.s11b.ok) miss++;
  } else if (secId === 's12') {
    // 0kg（明日製造なし）も有効
  } else if (secId === 's13' || secId === 's14') {
    const batches = (d[secId] && d[secId].batches) || [];
    miss = batches.filter((b) => !b.ok).length;
  } else if (secId.startsWith('c_')) {
    const fid = secId.slice(2);
    const val = d.customVals ? d.customVals[fid] : '';
    if (val === '' || val === null || val === undefined) miss++;
    else if (val === '☓') err++;
  } else if (secId === 'out') {
    const sum = getSummaryCounts(d);
    if (sum.errTotal > 0) return { st: 'err', err: sum.errTotal, miss: sum.missTotal };
    if (!sum.allOk) return { st: 'warn', err: 0, miss: sum.incomplete.length };
    return { st: 'ok', err: 0, miss: 0 };
  }

  const st = err > 0 ? 'err' : miss > 0 ? 'warn' : 'ok';
  return { st, err, miss };
}

function getSummaryCounts(dayObj) {
  const d = dayObj || D();
  const secs = [
    ...BASE_SECS,
    ...store.customFields.map((f) => ({ id: 'c_' + f.id, label: f.name }))
  ];
  let ok = 0;
  let errTotal = 0;
  let missTotal = 0;
  const incomplete = [];

  secs.forEach((s) => {
    const x = secState(s.id, d);
    if (x.st === 'ok') ok++;
    else incomplete.push({ id: s.id, label: s.label, st: x.st, err: x.err, miss: x.miss });
    errTotal += x.err;
    missTotal += x.miss;
  });

  return {
    ok,
    total: secs.length,
    errTotal,
    missTotal,
    incomplete,
    allOk: incomplete.length === 0
  };
}

function updateTomorrowAn(newAn10, newAn5) {
  const d = D();
  const a10 = Math.max(0, Math.min(8, Number(newAn10) || 0));
  const a5 = Math.max(0, Math.min(4, Number(newAn5) || 0));
  d.s12.an10 = a10;
  d.s12.an5 = a5;
  d.s13.batches = syncBatches(d.s13.batches, a10, a5);
  d.s14.batches = syncBatches(d.s14.batches, a10, a5);
  save();
  if (typeof render === 'function') render();
}

function toggleBatchOk(kind, idx) {
  const d = D();
  const b = d[kind].batches[idx];
  if (!b) return;
  b.ok = !b.ok;
  if (b.ok) {
    b.staff = b.staff || '先谷';
    b.time = nowHHMM();
  } else {
    b.time = '';
  }
  save();
  if (typeof render === 'function') render();
}

function setVal(mutator) {
  mutator(D());
  save();
  if (typeof render === 'function') render();
}
