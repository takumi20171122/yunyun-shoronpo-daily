// ============================================================================
// YUNYUN 焼小籠包製造日報 — Google Apps Script (GAS) 通信クライアント
// ============================================================================

const gasSyncState = {
  busy: false,
  lastStatus: '', // '' | 'ok' | 'mock' | 'err'
  lastMessage: ''
};

function isGasConfigured() {
  return Boolean(store.ui.gasUrl && /^https:\/\/script\.google\.com\//.test(store.ui.gasUrl.trim()));
}

/**
 * 仕様書準拠の summary + payload リクエストボディを生成
 */
function buildGasSaveRequest(dayObj, managerName) {
  const d = dayObj || D();
  const anTotalKg = d.s2.an10 * 10 + d.s2.an5 * 5;
  const kawaTotalKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
  const stockTotal = Number(d.s3.f1 || 0) + Number(d.s3.f2 || 0);
  const tomorrowAnKg = d.s12.an10 * 10 + d.s12.an5 * 5;
  const trays = d.blastSkip ? 0 : d.s8.reduce((s, r) => s + Number(r.trays || 0), 0);
  const tempIssues = getTempIssues(d);
  const tareOk = (d.s13.batches || []).filter((b) => b.ok).length;
  const oilOk = (d.s14.batches || []).filter((b) => b.ok).length;

  return {
    token: store.ui.gasToken || '',
    action: 'save',
    date: d.date,
    summary: {
      dow: getDow(d.date),
      startTime: d.s1.start || '',
      endTime: d.s1.end || '',
      workDuration: workDur(d),
      anTotalKg,
      kawaTotalKg,
      soupL: Number(d.s2.soup || 0),
      f1Stock: Number(d.s3.f1 || 0),
      f2Stock: Number(d.s3.f2 || 0),
      stockTotal,
      wasteCount: Number(d.s3.waste || 0),
      lucuaMove: Number(d.s3.lucua || 0),
      shinsaibashiMove: Number(d.s3.shinsaibashi || 0),
      tastingSummary: `朝:${d.s4a.morning.eval}/夕:${d.s4a.evening.eval}`,
      haccpGeneral: d.s6a.every((x) => x.val === '○') ? '全○' : '☓あり',
      haccpCcp: d.s6b.every((x) => x.val === '○') ? '全○' : '☓あり',
      blastTrays: trays,
      tomorrowAnKg,
      tareStatus: `${tareOk}/${(d.s13.batches || []).length}`,
      oilStatus: `${oilOk}/${(d.s14.batches || []).length}`,
      tempAlertCount: tempIssues.errs.length,
      status: 'confirmed',
      confirmedBy: managerName,
      confirmedAt: new Date().toISOString()
    },
    customFields: store.customFields,
    payload: d
  };
}

/**
 * 接続テスト（GET ?action=ping）
 */
async function testGasConnection() {
  const url = (store.ui.gasUrl || '').trim();
  if (!url) {
    toast('GAS WebアプリURLを入力してください');
    return { ok: false, message: 'URL未設定' };
  }

  gasSyncState.busy = true;
  if (typeof render === 'function') render();

  try {
    const sep = url.includes('?') ? '&' : '?';
    const tokenQ = store.ui.gasToken ? `&token=${encodeURIComponent(store.ui.gasToken)}` : '';
    const res = await fetch(`${url}${sep}action=ping${tokenQ}`, {
      method: 'GET',
      redirect: 'follow'
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.message || json.error || `HTTP ${res.status}`);
    }
    gasSyncState.lastStatus = 'ok';
    gasSyncState.lastMessage = `接続OK: ${json.spreadsheetName} / ${json.sheetName}（${json.recordCount}件）`;
    toast(gasSyncState.lastMessage);
    return json;
  } catch (err) {
    gasSyncState.lastStatus = 'err';
    gasSyncState.lastMessage = `接続エラー: ${err.message || err}`;
    toast(gasSyncState.lastMessage);
    return { ok: false, error: err.message };
  } finally {
    gasSyncState.busy = false;
    if (typeof render === 'function') render();
  }
}

/**
 * スプレッドシートへ責任者確認レコードを送信（POST action=save）
 * GAS URL未設定時はモック動作としてローカル記録
 */
async function saveRecordToGas(dayObj, managerName) {
  const d = dayObj || D();
  const reqBody = buildGasSaveRequest(d, managerName);
  const now = new Date();
  const localAt = `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()} ${nowHHMM()}`;

  if (!isGasConfigured()) {
    await new Promise((r) => setTimeout(r, 550));
    gasSyncState.lastStatus = 'mock';
    gasSyncState.lastMessage = 'GAS URL未設定のためローカルモック記録を実行';
    return {
      ok: true,
      mock: true,
      mode: 'モック記録',
      sheetName: '日報蓄積DB（ローカル）',
      rowNum: sortedDates().length + 1,
      savedAt: localAt
    };
  }

  const url = store.ui.gasUrl.trim();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify(reqBody)
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (_) {
    throw new Error('GASからの応答をJSON解析できませんでした（デプロイ権限をご確認ください）');
  }

  if (!res.ok || !json.ok) {
    throw new Error(json.message || json.error || `HTTP ${res.status}`);
  }

  gasSyncState.lastStatus = 'ok';
  gasSyncState.lastMessage = `GAS送信完了（${json.sheetName} ${json.rowNum}行目）`;
  store.ui.lastGasSyncAt = localAt;
  return {
    ok: true,
    mock: false,
    mode: json.mode === 'updated' ? 'GAS上書き更新' : 'GAS新規記録',
    sheetName: json.sheetName || '日報蓄積DB',
    rowNum: json.rowNum || 2,
    savedAt: json.savedAt || localAt
  };
}

/**
 * スプレッドシートから過去レコードを取得してローカルストアとマージ（GET ?action=list）
 */
async function syncFromGas(silent = false) {
  if (!isGasConfigured()) {
    if (!silent) toast('GAS URLが未設定です（設定タブから登録できます）');
    return { ok: false, skipped: true };
  }
  if (gasSyncState.busy) return { ok: false, busy: true };

  gasSyncState.busy = true;
  if (typeof render === 'function') render();

  try {
    const url = store.ui.gasUrl.trim();
    const sep = url.includes('?') ? '&' : '?';
    const tokenQ = store.ui.gasToken ? `&token=${encodeURIComponent(store.ui.gasToken)}` : '';
    const res = await fetch(`${url}${sep}action=list${tokenQ}`, {
      method: 'GET',
      redirect: 'follow'
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.message || json.error || `HTTP ${res.status}`);
    }

    let mergedCount = 0;
    const records = Array.isArray(json.records) ? json.records : [];

    records.forEach((rec) => {
      if (!rec || !rec.date) return;
      // カスタム項目定義のマージ
      if (Array.isArray(rec.customFields)) {
        rec.customFields.forEach((cf) => {
          if (cf && cf.id && !store.customFields.some((x) => x.id === cf.id)) {
            store.customFields.push(cf);
          }
        });
      }

      const local = store.days[rec.date];
      const remotePayload = rec.payload && typeof rec.payload === 'object' ? rec.payload : null;
      const remoteDay = normalizeDay(remotePayload || { date: rec.date }, rec.date);

      // GAS側の確定ステータスを反映
      if (rec.summary && rec.summary.confirmedBy) {
        remoteDay.finalOk = true;
        remoteDay.sheetRec = {
          at: rec.summary.confirmedAt || rec.summary.updatedAt || '',
          staff: rec.summary.confirmedBy,
          sheetName: json.sheetName || '日報蓄積DB',
          rowNum: rec.rowNum || 2,
          mode: 'GAS同期済'
        };
      }

      // ローカルに未存在、またはローカルも確定済ならリモートを優先反映（編集中ローカル未確定データは保護）
      if (!local || local.sheetRec) {
        store.days[rec.date] = remoteDay;
        mergedCount++;
      }
    });

    const now = new Date();
    store.ui.lastGasSyncAt = `${now.getMonth() + 1}/${now.getDate()} ${nowHHMM()}`;
    gasSyncState.lastStatus = 'ok';
    gasSyncState.lastMessage = `スプレッドシート同期完了（${records.length}件取得 / ${mergedCount}件反映）`;
    save();
    if (!silent) toast(gasSyncState.lastMessage);
    return { ok: true, count: records.length, mergedCount };
  } catch (err) {
    gasSyncState.lastStatus = 'err';
    gasSyncState.lastMessage = `GAS同期エラー: ${err.message || err}`;
    if (!silent) toast(gasSyncState.lastMessage);
    return { ok: false, error: err.message };
  } finally {
    gasSyncState.busy = false;
    if (typeof render === 'function') render();
  }
}
