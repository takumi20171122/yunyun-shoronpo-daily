/**
 * YUNYUN 焼小籠包 製造日報 — Google Apps Script バックエンド (Code.gs)
 *
 * 【セットアップ手順】
 * 1. 保存先のGoogleスプレッドシートを開き、「拡張機能」→「Apps Script」を開く
 * 2. この Code.gs の内容を貼り付けて保存する
 * 3. （任意）セキュリティ強化したい場合は API_TOKEN に任意の文字列を設定する
 * 4. 「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *    - 次のユーザーとして実行: 自分
 *    - アクセスできるユーザー: 全員（または組織内）
 * 5. 発行されたウェブアプリURL（.../exec）をiPadアプリの設定画面に登録する
 */

const CONFIG = {
  DB_SHEET_NAME: '日報蓄積DB',
  API_TOKEN: '', // 空文字の場合はトークン検証なし。設定する場合はアプリ側のトークン欄と一致させる
  TIME_ZONE: 'Asia/Tokyo',
  LOCK_TIMEOUT_MS: 15000
};

const DB_HEADERS = [
  '製造日',
  '曜日',
  '開始時間',
  '終了時間',
  '稼働時間',
  '餡製造(kg)',
  '皮製造(kg)',
  'スープ(L)',
  '1F在庫(個)',
  '2F在庫(個)',
  '冷凍在庫合計(個)',
  '廃棄(個)',
  'ルクア移動(個)',
  '心斎橋移動(個)',
  '製品試食(朝/夕)',
  '一般衛生(HACCP)',
  '重要管理(CCP)',
  'ブラスト段数',
  '明日餡予定(kg)',
  'タレ確認',
  '油確認',
  '温度異常数',
  'ステータス',
  '責任者確認',
  '確認日時',
  '更新日時',
  'カスタム項目JSON',
  'payload_json'
];

/**
 * スプレッドシート起動時に管理メニューを追加
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('YUNYUN日報')
    .addItem('DBシートを初期化・整備', 'setupSheet')
    .addToUi();
}

/**
 * DBシートを取得（存在しなければ自動作成・ヘッダー整備）
 */
function getOrCreateDbSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.DB_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.DB_SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    const headerRange = sheet.getRange(1, 1, 1, DB_HEADERS.length);
    headerRange.setValues([DB_HEADERS]);
    headerRange
      .setBackground('#0f172a')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 110);
    sheet.setColumnWidth(DB_HEADERS.length, 260);
    // 製造日列（A列）は文字列書式に固定し、Date自動変換によるズレを防止
    sheet.getRange('A:A').setNumberFormat('@');
  }
  return sheet;
}

/**
 * 手動初期化用エントリポイント
 */
function setupSheet() {
  const sheet = getOrCreateDbSheet();
  SpreadsheetApp.getUi().alert(
    `シート「${sheet.getName()}」の初期化が完了しました（列数: ${DB_HEADERS.length}）。`
  );
}

/**
 * トークン検証
 */
function isAuthorized(token) {
  if (!CONFIG.API_TOKEN) return true;
  return String(token || '') === String(CONFIG.API_TOKEN);
}

/**
 * セル値を YYYY-MM-DD 文字列へ正規化
 */
function normalizeDateCell(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, CONFIG.TIME_ZONE, 'yyyy-MM-dd');
  }
  const str = String(val).trim();
  const m = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (m) {
    return `${m[1]}-${('0' + m[2]).slice(-2)}-${('0' + m[3]).slice(-2)}`;
  }
  return str;
}

/**
 * JSONレスポンス生成ヘルパー
 */
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * 1行分の配列データをクライアント返却用オブジェクトへ変換
 */
function rowToRecord(row, rowNum) {
  const dateStr = normalizeDateCell(row[0]);
  if (!dateStr) return null;

  let payload = null;
  let customFields = [];
  const rawPayload = row[DB_HEADERS.length - 1];
  const rawCustom = row[DB_HEADERS.length - 2];

  if (rawPayload) {
    try {
      payload = JSON.parse(String(rawPayload));
    } catch (err) {
      payload = null;
    }
  }
  if (rawCustom) {
    try {
      customFields = JSON.parse(String(rawCustom));
    } catch (err) {
      customFields = [];
    }
  }

  return {
    date: dateStr,
    rowNum: rowNum,
    summary: {
      dow: String(row[1] || ''),
      startTime: String(row[2] || ''),
      endTime: String(row[3] || ''),
      workDuration: String(row[4] || ''),
      anTotalKg: Number(row[5] || 0),
      kawaTotalKg: Number(row[6] || 0),
      soupL: Number(row[7] || 0),
      f1Stock: Number(row[8] || 0),
      f2Stock: Number(row[9] || 0),
      stockTotal: Number(row[10] || 0),
      wasteCount: Number(row[11] || 0),
      lucuaMove: Number(row[12] || 0),
      shinsaibashiMove: Number(row[13] || 0),
      tastingSummary: String(row[14] || ''),
      haccpGeneral: String(row[15] || ''),
      haccpCcp: String(row[16] || ''),
      blastTrays: Number(row[17] || 0),
      tomorrowAnKg: Number(row[18] || 0),
      tareStatus: String(row[19] || ''),
      oilStatus: String(row[20] || ''),
      tempAlertCount: Number(row[21] || 0),
      status: String(row[22] || 'confirmed'),
      confirmedBy: String(row[23] || ''),
      confirmedAt: String(row[24] || ''),
      updatedAt: String(row[25] || '')
    },
    customFields: customFields,
    payload: payload
  };
}

/**
 * GET エンドポイント
 * - ?action=ping                     : 接続確認
 * - ?action=get&date=YYYY-MM-DD      : 単日取得
 * - ?action=list&from=...&to=...     : 一覧取得（from/to/month 省略時は全件）
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (!isAuthorized(params.token)) {
      return jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'APIトークンが一致しません。' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateDbSheet();
    const action = String(params.action || 'list').toLowerCase();
    const lastRow = sheet.getLastRow();
    const recordCount = Math.max(0, lastRow - 1);

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        sheetName: sheet.getName(),
        recordCount: recordCount,
        serverTime: Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd HH:mm:ss')
      });
    }

    if (lastRow <= 1) {
      return jsonResponse({
        ok: true,
        sheetName: sheet.getName(),
        count: 0,
        records: [],
        record: null
      });
    }

    const values = sheet.getRange(2, 1, lastRow - 1, DB_HEADERS.length).getValues();
    const records = [];

    for (let i = 0; i < values.length; i++) {
      const rec = rowToRecord(values[i], i + 2);
      if (rec) records.push(rec);
    }

    if (action === 'get') {
      const targetDate = normalizeDateCell(params.date);
      const found = records.find((r) => r.date === targetDate) || null;
      return jsonResponse({
        ok: true,
        sheetName: sheet.getName(),
        record: found
      });
    }

    // action === 'list'
    const from = normalizeDateCell(params.from);
    const to = normalizeDateCell(params.to);
    const month = String(params.month || '').trim();

    const filtered = records
      .filter((r) => {
        if (from && r.date < from) return false;
        if (to && r.date > to) return false;
        if (month && !r.date.startsWith(month + '-')) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    return jsonResponse({
      ok: true,
      sheetName: sheet.getName(),
      count: filtered.length,
      records: filtered
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'GET_ERROR',
      message: String(err && err.message ? err.message : err)
    });
  }
}

/**
 * POST エンドポイント
 * - action: 'save'     該当日のレコードを追記（同日付が既存なら上書き更新）
 * - action: 'moveDate' 既存日付の行キーを別日付へ移動（任意利用）
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(CONFIG.LOCK_TIMEOUT_MS);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'EMPTY_BODY', message: 'リクエスト本文が空です。' });
    }

    const data = JSON.parse(e.postData.contents);
    if (!isAuthorized(data.token)) {
      return jsonResponse({ ok: false, error: 'UNAUTHORIZED', message: 'APIトークンが一致しません。' });
    }

    const sheet = getOrCreateDbSheet();
    const action = String(data.action || 'save').toLowerCase();

    if (action === 'save') {
      const dateStr = normalizeDateCell(data.date || (data.payload && data.payload.date));
      if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return jsonResponse({ ok: false, error: 'INVALID_DATE', message: '有効な製造日(YYYY-MM-DD)が必要です。' });
      }

      const s = data.summary || {};
      const p = data.payload || {};
      const nowStr = Utilities.formatDate(new Date(), CONFIG.TIME_ZONE, 'yyyy/MM/dd HH:mm:ss');
      const confirmedAtFormatted = s.confirmedAt
        ? Utilities.formatDate(new Date(s.confirmedAt), CONFIG.TIME_ZONE, 'yyyy/MM/dd HH:mm')
        : nowStr;

      const rowValues = [
        dateStr,
        s.dow || '',
        s.startTime || (p.s1 && p.s1.start) || '',
        s.endTime || (p.s1 && p.s1.end) || '',
        s.workDuration || '',
        Number(s.anTotalKg || 0),
        Number(s.kawaTotalKg || 0),
        Number(s.soupL || 0),
        Number(s.f1Stock !== undefined ? s.f1Stock : (p.s3 ? p.s3.f1 : 0)),
        Number(s.f2Stock !== undefined ? s.f2Stock : (p.s3 ? p.s3.f2 : 0)),
        Number(s.stockTotal || 0),
        Number(s.wasteCount || 0),
        Number(s.lucuaMove !== undefined ? s.lucuaMove : (p.s3 ? p.s3.lucua : 0)),
        Number(s.shinsaibashiMove !== undefined ? s.shinsaibashiMove : (p.s3 ? p.s3.shinsaibashi : 0)),
        s.tastingSummary || '',
        s.haccpGeneral || '',
        s.haccpCcp || '',
        Number(s.blastTrays || 0),
        Number(s.tomorrowAnKg || 0),
        s.tareStatus || '',
        s.oilStatus || '',
        Number(s.tempAlertCount || 0),
        s.status || 'confirmed',
        s.confirmedBy || '',
        confirmedAtFormatted,
        nowStr,
        JSON.stringify(data.customFields || []),
        JSON.stringify(p)
      ];

      // 既存の同日付行を検索（重複時は上書き更新）
      const lastRow = sheet.getLastRow();
      let targetRow = -1;
      if (lastRow > 1) {
        const dateCells = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < dateCells.length; i++) {
          if (normalizeDateCell(dateCells[i][0]) === dateStr) {
            targetRow = i + 2;
            break;
          }
        }
      }

      let mode = 'inserted';
      if (targetRow > 0) {
        sheet.getRange(targetRow, 1, 1, DB_HEADERS.length).setValues([rowValues]);
        sheet.getRange(targetRow, 1).setNumberFormat('@');
        mode = 'updated';
      } else {
        targetRow = lastRow + 1;
        sheet.getRange(targetRow, 1, 1, DB_HEADERS.length).setValues([rowValues]);
        sheet.getRange(targetRow, 1).setNumberFormat('@');
        mode = 'inserted';
      }

      return jsonResponse({
        ok: true,
        mode: mode,
        sheetName: sheet.getName(),
        rowNum: targetRow,
        date: dateStr,
        confirmedBy: s.confirmedBy || '',
        savedAt: confirmedAtFormatted
      });
    }

    return jsonResponse({ ok: false, error: 'UNKNOWN_ACTION', message: `未対応のactionです: ${action}` });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'POST_ERROR',
      message: String(err && err.message ? err.message : err)
    });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
