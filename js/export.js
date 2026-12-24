// ============================================================================
// YUNYUN 焼小籠包製造日報 — 出力センター（CSV / TSV / A4縦PDF印刷）
// ============================================================================

let expState = {
  mode: 'day',       // 'day' | 'range' | 'month'
  day: TODAY_STR,
  from: addDaysYMD(TODAY_STR, -6),
  to: TODAY_STR,
  month: TODAY_STR.slice(0, 7),
  pdfStyle: 'both'   // 'both' | 'summary'
};

function getAvailableMonths() {
  const set = new Set(sortedDates().map((dt) => dt.slice(0, 7)));
  return Array.from(set).sort().reverse();
}

function getExportDates() {
  const all = sortedDates().slice().sort(); // 昇順（古い日→新しい日）
  if (expState.mode === 'day') {
    return store.days[expState.day] ? [expState.day] : [];
  }
  if (expState.mode === 'range') {
    const f = expState.from || '0000-00-00';
    const t = expState.to || '9999-99-99';
    return all.filter((dt) => dt >= f && dt <= t);
  }
  if (expState.mode === 'month') {
    return all.filter((dt) => dt.startsWith(expState.month + '-'));
  }
  return [];
}

function getExportLabel() {
  if (expState.mode === 'day') return expState.day;
  if (expState.mode === 'range') return `${expState.from || '開始'}〜${expState.to || '終了'}`;
  const [y, m] = (expState.month || TODAY_STR.slice(0, 7)).split('-');
  return `${y}年${Number(m)}月`;
}

function getExportCsvFilename() {
  if (expState.mode === 'day') return `焼小籠包日報_${expState.day}.csv`;
  if (expState.mode === 'range') return `焼小籠包日報_${expState.from}_${expState.to}.csv`;
  return `焼小籠包日報_${expState.month}.csv`;
}

function openExportModal(mode, targetDate) {
  const dates = sortedDates();
  const months = getAvailableMonths();
  if (mode) expState.mode = mode;
  expState.day = targetDate || store.curDate;
  if (!expState.from || !expState.to) {
    expState.from = dates[dates.length - 1] || store.curDate;
    expState.to = dates[0] || store.curDate;
  }
  if (!months.includes(expState.month)) {
    expState.month = (targetDate || store.curDate).slice(0, 7);
  }
  renderExportModal();
  openModal('m-export');
}

function setExportRangeQuick(type) {
  const dates = sortedDates(); // 降順
  if (type === 'all') {
    expState.from = dates[dates.length - 1] || store.curDate;
    expState.to = dates[0] || store.curDate;
  } else if (type === 'month') {
    const ym = store.curDate.slice(0, 7);
    expState.from = ym + '-01';
    expState.to = store.curDate;
  } else if (type === '7days') {
    expState.from = addDaysYMD(store.curDate, -6);
    expState.to = store.curDate;
  }
  renderExportModal();
}

function buildRow(dateStr) {
  const d = D(dateStr || store.curDate);
  const h = [
    '製造日', '開始', '終了', '稼働', '餡kg', '皮kg',
    '1F在庫', '2F在庫', '廃棄', '販売SC朝℃', '異常数',
    '明日餡kg', 'タレ確認', '油確認', '責任者確認',
    ...store.customFields.map((f) => f.name)
  ];
  const v = [
    d.date, d.s1.start || '', d.s1.end || '', workDur(d),
    d.s2.an10 * 10 + d.s2.an5 * 5,
    d.s2.kawa12 * 12 + d.s2.kawa6 * 6,
    d.s3.f1, d.s3.f2, d.s3.waste,
    d.s5.m.f1f_hanbaiSC ?? '',
    getTempIssues(d).errs.length,
    d.s12.an10 * 10 + d.s12.an5 * 5,
    `${d.s13.batches.filter((b) => b.ok).length}/${d.s13.batches.length}`,
    `${d.s14.batches.filter((b) => b.ok).length}/${d.s14.batches.length}`,
    d.sheetRec ? `${d.sheetRec.staff}` : '未',
    ...store.customFields.map((f) => d.customVals[f.id] ?? '')
  ];
  return { h, v };
}

function buildFullCsvRow(dateStr) {
  const d = D(dateStr);
  const wday = getDow(d.date);
  const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
  const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
  const invTot = Number(d.s3.f1) + Number(d.s3.f2);
  const trays = d.blastSkip ? 0 : d.s8.reduce((s, r) => s + Number(r.trays || 0), 0);
  const haccpA = d.s6a.every((x) => x.val === '○') ? '全○' : '要確認';
  const haccpB = d.s6b.every((x) => x.val === '○') ? '全○' : '要確認';
  const tempHeaders = [];
  const tempVals = [];

  ['m', 'e'].forEach((per) => {
    const pLbl = per === 'm' ? '朝' : '夕';
    TEMP_DEFS.forEach((it) => {
      tempHeaders.push(`${it.grp}_${it.name}(${pLbl})℃`);
      const v = d.s5[per][it.id];
      tempVals.push(v === null || v === undefined ? '' : v);
    });
  });

  const h = [
    '製造日', '曜日', '開始', '終了', '稼働時間',
    '餡製造(kg)', '皮製造(kg)', 'スープ(L)',
    '1F在庫(個)', '2F在庫(個)', '在庫合計(個)', '廃棄(個)',
    '残り餡(kg)', '残り皮(kg)', 'イースト皮(kg)', '移動ルクア(個)', '移動心斎橋(個)', '蒸小籠包(個)',
    '試食朝', '試食夕', '餡試食回数',
    ...tempHeaders,
    '2F室温朝℃', '2F湿度朝%',
    '一般衛生管理', '重要管理CCP',
    'ブラスト合計段数', 'ブラスト合計個数', '2個検食',
    '明日餡予定(kg)', '明日皮12kg回数', 'タレ確認', '油確認',
    '責任者確認', 'スプシ記録日時',
    ...store.customFields.map((f) => f.name)
  ];
  const v = [
    d.date, wday, d.s1.start || '', d.s1.end || '', workDur(d),
    anKg, kwKg, d.s2.soup,
    d.s3.f1, d.s3.f2, invTot, d.s3.waste,
    d.s3.remAn, d.s3.remKawa, d.s3.remYeast, d.s3.lucua, d.s3.shinsaibashi, d.s3.mushi,
    d.s4a.morning.eval, d.s4a.evening.eval, d.s4b.length,
    ...tempVals,
    d.s5.roomM, d.s5.humM,
    haccpA, haccpB,
    trays, trays * 50, d.blastSkip ? '対象外' : (d.s9.done ? 'OK' : '未'),
    d.s12.an10 * 10 + d.s12.an5 * 5, d.s12.kawa12,
    `${d.s13.batches.filter((b) => b.ok).length}/${d.s13.batches.length}`,
    `${d.s14.batches.filter((b) => b.ok).length}/${d.s14.batches.length}`,
    d.sheetRec ? d.sheetRec.staff : '未記録',
    d.sheetRec ? d.sheetRec.at : '',
    ...store.customFields.map((f) => d.customVals[f.id] ?? '')
  ];
  return { h, v };
}

function downloadExportCSV() {
  const dates = getExportDates();
  if (!dates.length) return toast('対象日のデータがありません');
  const h = buildFullCsvRow(dates[0]).h;
  const rows = dates.map((dt) => buildFullCsvRow(dt).v);
  const csv = [h, ...rows]
    .map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = getExportCsvFilename();
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`CSVをダウンロードしました（${dates.length}日分）`);
}

function copyTextFallback(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  return Promise.resolve();
}

function copyExportTSV() {
  const dates = getExportDates();
  if (!dates.length) return toast('対象日のデータがありません');
  const h = buildFullCsvRow(dates[0]).h;
  const rows = dates.map((dt) => buildFullCsvRow(dt).v.join('\t'));
  copyTextFallback(h.join('\t') + '\n' + rows.join('\n'));
  toast(`TSVをコピーしました（${dates.length}日分）`);
}

function copyTSV() {
  const dates = store.ui.dbScope === 'all' ? sortedDates() : [store.curDate];
  const h = buildRow(store.curDate).h;
  const rows = dates.map((dt) => buildRow(dt).v.join('\t'));
  copyTextFallback(h.join('\t') + '\n' + rows.join('\n'));
  toast(`TSVをコピーしました（${dates.length}日分）`);
}

function buildSingleDayA4Html(dateStr) {
  const d = D(dateStr);
  const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
  const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
  const invTot = Number(d.s3.f1) + Number(d.s3.f2);
  const trays = d.blastSkip ? 0 : d.s8.reduce((s, r) => s + Number(r.trays || 0), 0);
  const tomAnKg = d.s12.an10 * 10 + d.s12.an5 * 5;
  const tareOk = d.s13.batches.filter((b) => b.ok).length;
  const oilOk = d.s14.batches.filter((b) => b.ok).length;
  const fmtT = (v) => (v === null || v === undefined || v === '') ? '未' : `${v}℃`;

  return `
    <div class="a4-page">
      <div class="a4-head">
        <div>
          <div class="a4-title">YUNYUN 焼小籠包 製造日報</div>
          <div style="font-size:11.5px;font-weight:800;margin-top:2px" class="num">${fmtFullDate(d.date)}</div>
        </div>
        <div class="a4-meta num">
          稼働：${esc(d.s1.start || '未')} 〜 ${esc(d.s1.end || '未')}（${workDur(d)}）<br>
          出力日時：${new Date().toLocaleString('ja-JP')}
        </div>
      </div>

      <div class="a4-kpi-grid num">
        <div class="a4-kpi"><div class="k-lbl">餡 / 皮 製造量</div><div class="k-val">${anKg}kg / ${kwKg}kg</div></div>
        <div class="a4-kpi"><div class="k-lbl">冷凍在庫合計</div><div class="k-val">${invTot.toLocaleString()}個</div></div>
        <div class="a4-kpi"><div class="k-lbl">廃棄 / ルクア移動</div><div class="k-val">${d.s3.waste}個 / ${Number(d.s3.lucua).toLocaleString()}個</div></div>
        <div class="a4-kpi"><div class="k-lbl">ブラスト凍結</div><div class="k-val">${d.blastSkip ? '対象外' : `${trays}段 (${(trays * 50).toLocaleString()}個)`}</div></div>
      </div>

      <div class="a4-sec-h">②製造数・③在庫・④試食・⑥HACCP衛生管理</div>
      <table class="a4-tbl num">
        <tr>
          <th style="width:18%">② 製造内訳</th>
          <td style="width:32%">餡 10kg×${d.s2.an10} / 5kg×${d.s2.an5}、皮 12kg×${d.s2.kawa12} / 6kg×${d.s2.kawa6}、スープ ${d.s2.soup}ℓ</td>
          <th style="width:18%">③ 在庫・残り</th>
          <td style="width:32%">1F:${d.s3.f1} / 2F:${d.s3.f2}、残餡:${d.s3.remAn}kg / 残皮:${d.s3.remKawa}kg</td>
        </tr>
        <tr>
          <th>④ 製品・餡試食</th>
          <td>製品 朝:${d.s4a.morning.eval}(${esc(d.s4a.morning.staff)}) / 夕:${d.s4a.evening.eval}(${esc(d.s4a.evening.staff)})、餡:${d.s4b.length}回</td>
          <th>⑥ HACCP記録</th>
          <td>一般衛生:${d.s6a.every((x) => x.val === '○') ? '全○' : '☓あり'} ／ 重要管理CCP:${d.s6b.every((x) => x.val === '○') ? '全○' : '☓あり'}</td>
        </tr>
      </table>

      <div class="a4-sec-h">⑤ 庫内温度管理（冷蔵庫：0〜10℃ ／ 冷凍庫：-22〜-15℃）</div>
      <table class="a4-tbl num">
        <thead>
          <tr>
            <th>区分</th><th>機器名</th><th>朝 (${esc(d.s5.mTime)})</th><th>夕 (${esc(d.s5.eTime)})</th>
            <th>区分</th><th>機器名</th><th>朝 (${esc(d.s5.mTime)})</th><th>夕 (${esc(d.s5.eTime)})</th>
          </tr>
        </thead>
        <tbody>
          ${Array.from({ length: Math.ceil(TEMP_DEFS.length / 2) }, (_, i) => {
            const L = TEMP_DEFS[i * 2];
            const R = TEMP_DEFS[i * 2 + 1];
            return `<tr>
              <td>${L.grp}</td><td>${L.name}</td><td>${fmtT(d.s5.m[L.id])}</td><td>${fmtT(d.s5.e[L.id])}</td>
              ${R
                ? `<td>${R.grp}</td><td>${R.name}</td><td>${fmtT(d.s5.m[R.id])}</td><td>${fmtT(d.s5.e[R.id])}</td>`
                : `<td colspan="4">2F朝 室温:${d.s5.roomM}℃ / 湿度:${d.s5.humM}%</td>`}
            </tr>`;
          }).join('')}
        </tbody>
      </table>

      <div class="a4-sec-h">⑦〜⑪ 製造・ブラスト・仕込み ／ ⑫〜⑭ 明日の製造・タレ・油確認</div>
      <table class="a4-tbl num">
        <tr>
          <th style="width:20%">⑦⑧⑨ ブラスト・検食</th>
          <td style="width:30%">${d.blastSkip ? 'ルクア分冷凍しない(対象外)' : `${d.s8.length}回実施・計${trays}段 ／ 2個検食:${d.s9.done ? `OK(${esc(d.s9.staff)} ${esc(d.s9.time)})` : '未'}`}</td>
          <th style="width:20%">⑩⑪ 皮・餡・スープ</th>
          <td style="width:30%">皮:${d.s10.length}回 / 餡投入:${d.s11a.length}回 / スープ:${d.s11b.size}ℓ(${d.s11b.ok ? 'OK' : '未'})</td>
        </tr>
        <tr>
          <th>⑫ 明日の製造予定</th>
          <td>餡 ${tomAnKg}kg（10kg×${d.s12.an10}＋5kg×${d.s12.an5}）、皮12kg×${d.s12.kawa12}回</td>
          <th>⑬タレ / ⑭油確認</th>
          <td>タレ:${tareOk}/${d.s13.batches.length}回確認 ／ 油:${oilOk}/${d.s14.batches.length}回確認</td>
        </tr>
        ${store.customFields.length
          ? `<tr><th>追加カスタム項目</th><td colspan="3">${store.customFields.map((f) => `${esc(f.name)}:${esc(d.customVals[f.id] ?? '未')}${esc(f.unit || '')}`).join(' ／ ')}</td></tr>`
          : ''}
      </table>

      <div class="a4-sign">
        <div>
          <strong>責任者確認 ＆ スプレッドシート記録：</strong>
          ${d.sheetRec
            ? `<span style="color:#047857;font-weight:900">✓ 記録済（責任者：${esc(d.sheetRec.staff)} ／ ${esc(d.sheetRec.at)}）</span>`
            : `<span style="color:#b45309;font-weight:900">未記録</span>`}
        </div>
        <div style="font-size:10px;color:#475569">シート：${d.sheetRec ? esc(d.sheetRec.sheetName) : '日報蓄積DB'}</div>
      </div>
    </div>`;
}

function buildSummaryA4Html(dates) {
  let sumAn = 0;
  let sumKw = 0;
  let sumSoup = 0;
  let sumWaste = 0;
  let recCnt = 0;

  dates.forEach((dt) => {
    const d = D(dt);
    sumAn += d.s2.an10 * 10 + d.s2.an5 * 5;
    sumKw += d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
    sumSoup += Number(d.s2.soup || 0);
    sumWaste += Number(d.s3.waste || 0);
    if (d.sheetRec) recCnt++;
  });

  return `
    <div class="a4-page">
      <div class="a4-head">
        <div>
          <div class="a4-title">YUNYUN 焼小籠包日報 集計サマリー</div>
          <div style="font-size:11.5px;font-weight:800;margin-top:2px" class="num">対象範囲：${esc(getExportLabel())}（計 ${dates.length} 日分）</div>
        </div>
        <div class="a4-meta num">出力日時：${new Date().toLocaleString('ja-JP')}</div>
      </div>

      <div class="a4-kpi-grid num">
        <div class="a4-kpi"><div class="k-lbl">対象日数 / 記録済</div><div class="k-val">${dates.length}日 / ${recCnt}件</div></div>
        <div class="a4-kpi"><div class="k-lbl">餡 製造累計</div><div class="k-val">${sumAn.toLocaleString()} kg</div></div>
        <div class="a4-kpi"><div class="k-lbl">皮 / スープ 累計</div><div class="k-val">${sumKw.toLocaleString()}kg / ${sumSoup}ℓ</div></div>
        <div class="a4-kpi"><div class="k-lbl">廃棄 累計</div><div class="k-val">${sumWaste.toLocaleString()} 個</div></div>
      </div>

      <div class="a4-sec-h">日別 製造・在庫・衛生・確認状況一覧</div>
      <table class="a4-tbl num">
        <thead>
          <tr><th>製造日</th><th>稼働</th><th>餡(kg)</th><th>皮(kg)</th><th>在庫計</th><th>廃棄</th><th>試食(朝/夕)</th><th>温度</th><th>責任者確認</th></tr>
        </thead>
        <tbody>
          ${dates.map((dt) => {
            const d = D(dt);
            const anKg = d.s2.an10 * 10 + d.s2.an5 * 5;
            const kwKg = d.s2.kawa12 * 12 + d.s2.kawa6 * 6;
            const inv = Number(d.s3.f1) + Number(d.s3.f2);
            const ti = getTempIssues(d);
            const tSt = ti.errs.length ? `異常${ti.errs.length}` : ti.empties.length ? `未${ti.empties.length}` : 'OK';
            return `<tr>
              <td>${dt}</td><td>${workDur(d)}</td><td>${anKg}</td><td>${kwKg}</td>
              <td>${inv.toLocaleString()}</td><td>${d.s3.waste}</td>
              <td>${d.s4a.morning.eval} / ${d.s4a.evening.eval}</td><td>${tSt}</td>
              <td>${d.sheetRec ? `✓ ${esc(d.sheetRec.staff)}` : '未記録'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
}

function buildExportPrintHtml(dates) {
  if (!dates.length) return '';
  if (expState.mode === 'day') return buildSingleDayA4Html(dates[0]);
  const sumHtml = buildSummaryA4Html(dates);
  if (expState.pdfStyle === 'summary') return sumHtml;
  return sumHtml + dates.map((dt) => buildSingleDayA4Html(dt)).join('');
}

function printExportPDF() {
  const dates = getExportDates();
  if (!dates.length) return toast('対象日のデータがありません');
  const root = document.getElementById('print-root');
  root.innerHTML = buildExportPrintHtml(dates);
  window.print();
}

function renderExportModal() {
  const dates = getExportDates();
  const allSaved = sortedDates();
  const months = getAvailableMonths();
  const hasData = dates.length > 0;
  const previewHtml = hasData
    ? buildExportPrintHtml(dates)
    : '<div class="info-box" style="text-align:center;padding:24px">対象範囲に記録データがありません。日付・期間・月を変更してください。</div>';

  document.getElementById('m-export-inner').innerHTML = `
    <div class="m-head">
      <strong>📤 日報出力（CSV / PDF）</strong>
      <button class="h-badge log" onclick="closeModal('m-export')">✕</button>
    </div>
    <div class="m-body" style="display:flex;flex-direction:column;gap:11px">
      <div class="seg" style="margin-bottom:0">
        <button class="${expState.mode === 'day' ? 'active' : ''}" onclick="expState.mode='day';renderExportModal()">📅 単日（1日分）</button>
        <button class="${expState.mode === 'range' ? 'active' : ''}" onclick="expState.mode='range';renderExportModal()">📆 期間指定</button>
        <button class="${expState.mode === 'month' ? 'active' : ''}" onclick="expState.mode='month';renderExportModal()">🗓️ 月単位</button>
      </div>

      ${expState.mode === 'day' ? `
        <div class="card" style="margin-bottom:0;padding:10px 12px">
          <div style="font-size:12px;font-weight:800;color:var(--ink-sub);margin-bottom:6px">記録済みの日付から選ぶ ／ 日付入力</div>
          <div class="pills" style="margin-bottom:8px">
            ${allSaved.map((dt) => `<button class="pill blue num ${expState.day === dt ? 'active' : ''}" style="min-height:38px;padding:0 10px;font-size:12.5px" onclick="expState.day='${dt}';renderExportModal()">${dt}</button>`).join('')}
          </div>
          <input type="date" class="inp num" value="${esc(expState.day)}" onchange="expState.day=this.value;renderExportModal()">
        </div>
      ` : expState.mode === 'range' ? `
        <div class="card" style="margin-bottom:0;padding:10px 12px">
          <div class="pills" style="margin-bottom:8px">
            <button class="pill blue" style="min-height:36px;padding:0 11px;font-size:12.5px" onclick="setExportRangeQuick('7days')">直近7日</button>
            <button class="pill blue" style="min-height:36px;padding:0 11px;font-size:12.5px" onclick="setExportRangeQuick('month')">今月ここまで</button>
            <button class="pill blue" style="min-height:36px;padding:0 11px;font-size:12.5px" onclick="setExportRangeQuick('all')">全記録</button>
          </div>
          <div class="grid-2">
            <div class="field"><label>開始日（From）</label><input type="date" class="inp num" value="${esc(expState.from)}" onchange="expState.from=this.value;renderExportModal()"></div>
            <div class="field"><label>終了日（To）</label><input type="date" class="inp num" value="${esc(expState.to)}" onchange="expState.to=this.value;renderExportModal()"></div>
          </div>
        </div>
      ` : `
        <div class="card" style="margin-bottom:0;padding:10px 12px">
          <div style="font-size:12px;font-weight:800;color:var(--ink-sub);margin-bottom:6px">記録が存在する月を選択</div>
          <div class="pills">
            ${months.map((ym) => {
              const [y, m] = ym.split('-');
              return `<button class="pill blue num ${expState.month === ym ? 'active' : ''}" style="min-height:42px;padding:0 14px" onclick="expState.month='${ym}';renderExportModal()">${y}年${Number(m)}月</button>`;
            }).join('')}
          </div>
        </div>
      `}

      <div class="info-box" style="display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <strong>対象データ：<span class="num">${dates.length} 件</span>（${esc(getExportLabel())}）</strong>
          <span class="badge ${hasData ? 'b-ok' : 'b-err'} num">${hasData ? esc(getExportCsvFilename()) : '対象データなし'}</span>
        </div>
        ${hasData ? `<div style="display:flex;flex-wrap:wrap;gap:5px">
          ${dates.map((dt) => {
            const d = D(dt);
            const sum = getSummaryCounts(d);
            const cls = d.sheetRec ? 'b-ok' : sum.allOk ? 'b-blue' : 'b-warn';
            const lbl = d.sheetRec ? '記録済' : sum.allOk ? 'OK' : '未完';
            return `<span class="badge ${cls} num">${dt} (${lbl})</span>`;
          }).join('')}
        </div>` : ''}
      </div>

      ${expState.mode !== 'day' ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span style="font-size:12.5px;font-weight:900;color:var(--ink-sub)">PDF出力内容：</span>
          <div class="pills">
            <button class="pill blue ${expState.pdfStyle === 'both' ? 'active' : ''}" style="min-height:36px;padding:0 11px;font-size:12.5px" onclick="expState.pdfStyle='both';renderExportModal()">サマリー一覧＋各日詳細帳票</button>
            <button class="pill blue ${expState.pdfStyle === 'summary' ? 'active' : ''}" style="min-height:36px;padding:0 11px;font-size:12.5px" onclick="expState.pdfStyle='summary';renderExportModal()">サマリー一覧表のみ</button>
          </div>
        </div>
      ` : ''}

      <div>
        <div style="font-size:12px;font-weight:900;color:var(--ink-sub);margin-bottom:5px">A4縦 PDFプレビュー</div>
        <div class="pdf-preview-box">${previewHtml}</div>
      </div>

      <div class="info-box" style="background:#eff6ff;border-color:#93c5fd;color:#1e3a8a;font-size:12px">
        💡 <strong>iPad SafariでPDF保存する方法：</strong>「PDFとして保存 / 印刷」を押してプリント画面が開いたら、プレビュー画像を2本指でピンチアウト（拡大）→ 右上の共有ボタン →「“ファイル”に保存」でPDF保存できます。
      </div>
    </div>
    <div class="m-foot" style="justify-content:space-between">
      <button class="btn" ${!hasData ? 'disabled' : ''} onclick="copyExportTSV()">📋 TSVコピー</button>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn ok" ${!hasData ? 'disabled' : ''} onclick="downloadExportCSV()">⬇ CSVダウンロード</button>
        <button class="btn primary" ${!hasData ? 'disabled' : ''} onclick="printExportPDF()">🖨️ PDFとして保存 / 印刷</button>
      </div>
    </div>
  `;
}
