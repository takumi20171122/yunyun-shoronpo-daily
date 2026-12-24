// ============================================================================
// YUNYUN 焼小籠包製造日報 — 定数・マスタ定義・共通ユーティリティ
// ============================================================================

const STORE_KEY = 'yunyun_shoronpo_hud_v5';
const STAFF = ['高見', '先谷', '陳', '王', '孫', '山中', '金谷'];
const WATER_CHIPS = [6500, 6600, 6700, 6800, 6900, 7000, 7100];

// 10分刻みの稼働時刻プルダウン（6時0分〜23時50分）
const TIME_OPTS = [];
for (let h = 6; h <= 23; h++) {
  for (let m = 0; m < 60; m += 10) {
    TIME_OPTS.push(`${h}時${m}分`);
  }
}

// 14区分（17チェック項目）＋確認・出力
const BASE_SECS = [
  { id: 's1',   label: '①日時' },
  { id: 's2',   label: '②製造数' },
  { id: 's3',   label: '③在庫・移動' },
  { id: 's4a',  label: '④製品試食' },
  { id: 's4b',  label: '④餡試食' },
  { id: 's5',   label: '⑤庫内温度' },
  { id: 's6a',  label: '⑥一般衛生' },
  { id: 's6b',  label: '⑥重要管理' },
  { id: 's7',   label: '⑦ブラスト設定' },
  { id: 's8',   label: '⑧凍結記録' },
  { id: 's9',   label: '⑨冷凍保管' },
  { id: 's10',  label: '⑩皮仕込み' },
  { id: 's11a', label: '⑪餡投入' },
  { id: 's11b', label: '⑪スープ' },
  { id: 's12',  label: '⑫明日製造' },
  { id: 's13',  label: '⑬タレ仕込み' },
  { id: 's14',  label: '⑭油仕込み' }
];

// ⑤ 庫内温度マスタ（1F冷蔵6・1F冷凍6・2F冷蔵2・2F冷凍2＝計16箇所）
const TEMP_DEFS = [
  // 1F冷蔵庫（6箇所：0〜10℃）
  { id: 'f1r_1', grp: '1F冷蔵庫', name: '縦型冷蔵①', kind: 'fridge', def: 3 },
  { id: 'f1r_2', grp: '1F冷蔵庫', name: '縦型冷蔵②', kind: 'fridge', def: 4 },
  { id: 'f1r_3', grp: '1F冷蔵庫', name: '台下冷蔵①', kind: 'fridge', def: 4 },
  { id: 'f1r_4', grp: '1F冷蔵庫', name: '台下冷蔵②', kind: 'fridge', def: 3 },
  { id: 'f1r_5', grp: '1F冷蔵庫', name: '焼き場コールドT', kind: 'fridge', def: 5 },
  { id: 'f1r_6', grp: '1F冷蔵庫', name: '販売冷蔵SC', kind: 'fridge', def: 4 },
  // 1F冷凍庫（6箇所：-22〜-15℃）
  { id: 'f1f_hanbaiSC',  grp: '1F冷凍庫', name: '販売SC冷凍',   kind: 'freezer', def: -19 },
  { id: 'f1f_tsutsumiH', grp: '1F冷凍庫', name: '包み台下半分', kind: 'freezer', def: -18 },
  { id: 'f1f_stock1',    grp: '1F冷凍庫', name: '1Fストッカー①', kind: 'freezer', def: -20 },
  { id: 'f1f_stock2',    grp: '1F冷凍庫', name: '1Fストッカー②', kind: 'freezer', def: -19 },
  { id: 'f1f_vert1',     grp: '1F冷凍庫', name: '1F縦型冷凍①',  kind: 'freezer', def: -20 },
  { id: 'f1f_vert2',     grp: '1F冷凍庫', name: '1F縦型冷凍②',  kind: 'freezer', def: -19 },
  // 2F冷蔵庫（2箇所：0〜10℃）
  { id: 'f2r_1', grp: '2F冷蔵庫', name: '2F縦型冷蔵①', kind: 'fridge', def: 4 },
  { id: 'f2r_2', grp: '2F冷蔵庫', name: '2F台下冷蔵②', kind: 'fridge', def: 3 },
  // 2F冷凍庫（2箇所：-22〜-15℃）
  { id: 'f2f_1', grp: '2F冷凍庫', name: '2F大型冷凍①', kind: 'freezer', def: -20 },
  { id: 'f2f_2', grp: '2F冷凍庫', name: '2Fストッカー②', kind: 'freezer', def: -19 }
];

// ⑥ HACCP 一般衛生管理（6項目）
const HACCP_GENERAL_NAMES = [
  '原材料の受入確認（外観・臭い・期限・温度）',
  '交差汚染・二次汚染の防止（生肉・器具の区分）',
  '調理器具・機械・設備の洗浄・消毒・殺菌',
  'トイレの洗浄・消毒',
  '従業員の健康管理・衛生的な服装の着用',
  '衛生的な手洗いの実施'
];

// ⑥ HACCP 重要管理記録 CCP（5項目）
const HACCP_CCP_NAMES = [
  '冷蔵・冷凍庫の庫内温度管理（基準内確認）',
  'ブラストチラー急速冷却・凍結管理（予冷-20℃以下）',
  'スープ・具材の加熱殺菌および冷却管理',
  '焼小籠包・餡の官能検査（試食確認）',
  '冷凍検食保管（2個）および異物混入防止確認'
];

// ⑬ タレ仕込み配合表（10kg用 / 5kg用）
const TARE_RECIPE_10 = [
  ['濃口醤油', '600g'],
  ['老抽（中国たまり）', '120g'],
  ['オイスターソース', '240g'],
  ['紹興酒', '200g'],
  ['上白糖', '220g'],
  ['食塩', '140g'],
  ['白胡椒・調味料', '80g'],
  ['おろし生姜・ニンニク', '160g']
];

const TARE_RECIPE_5 = [
  ['濃口醤油', '300g'],
  ['老抽（中国たまり）', '60g'],
  ['オイスターソース', '120g'],
  ['紹興酒', '100g'],
  ['上白糖', '110g'],
  ['食塩', '70g'],
  ['白胡椒・調味料', '40g'],
  ['おろし生姜・ニンニク', '80g']
];

// ⑭ 油仕込み配合表（10kg用 / 5kg用）
const OIL_RECIPE_10 = [
  ['サラダ油', '1,000g'],
  ['純正ごま油', '400g'],
  ['長ネギ（香り出し）', '300g'],
  ['生姜（スライス）', '120g'],
  ['八角・香辛料', '適量']
];

const OIL_RECIPE_5 = [
  ['サラダ油', '500g'],
  ['純正ごま油', '200g'],
  ['長ネギ（香り出し）', '150g'],
  ['生姜（スライス）', '60g'],
  ['八角・香辛料', '適量']
];

// 共通ユーティリティ
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function todayYMD() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYMD(ymd, delta) {
  const dt = new Date(ymd + 'T00:00:00');
  dt.setDate(dt.getDate() + delta);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDow(ymd) {
  if (!ymd) return '';
  const dt = new Date(ymd + 'T00:00:00');
  return ['日', '月', '火', '水', '木', '金', '土'][dt.getDay()] || '';
}

function fmtFullDate(ymd) {
  if (!ymd) return '未設定';
  const [y, m, d] = ymd.split('-');
  return `${y}年${Number(m)}月${Number(d)}日(${getDow(ymd)})`;
}

function nowHHMM() {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
}

function nowHMJp() {
  const n = new Date();
  return `${n.getHours()}時${n.getMinutes()}分`;
}

function parseHM(str) {
  if (!str) return null;
  const m = String(str).match(/(\d{1,2})\D+(\d{1,2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function fmtHMJp(totalMin) {
  const clamped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${h}時${m}分`;
}

function workDur(dayObj) {
  const d = dayObj || (typeof D === 'function' ? D() : null);
  if (!d || !d.s1) return '--';
  const st = parseHM(d.s1.start);
  const en = parseHM(d.s1.end);
  if (st === null || en === null) return '未入力';
  const diff = en - st;
  if (diff <= 0) return '時刻確認';
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m ? `${h}時間${m}分` : `${h}時間`;
}
