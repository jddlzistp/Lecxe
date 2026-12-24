import ExcelJS from 'exceljs';

export async function lireXlsx(tampon) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(tampon);
  const data = { id: 'c' + Date.now(), sheetOrder: [], sheets: {} };
  wb.worksheets.forEach((ws, i) => {
    const id = 'f' + i, cellData = {}, columnData = {};
    ws.eachRow((ligne, r) => ligne.eachCell((c, col) => {
      if (c.isMerged && c.master !== c) return;
      let v = c.formula ? c.result : c.value;
      if (v instanceof Date) v = v.getTime() / 86400000 + 25569;
      else if (v?.richText) v = v.richText.map(t => t.text).join('');
      else if (v && typeof v === 'object') v = v.text ?? v.error;
      (cellData[r - 1] ??= {})[col - 1] = c.formula ? { f: '=' + c.formula, v } : { v };
    }));
    ws.columns?.forEach((c, j) => { if (c.width) columnData[j] = { w: Math.round(c.width * 7 + 5) }; });
    const mergeData = (ws.model.merges ?? []).map(ref => {
      const [a, b] = ref.split(':').map(x => ws.getCell(x));
      return { startRow: a.row - 1, startColumn: a.col - 1, endRow: b.row - 1, endColumn: b.col - 1 };
    });
    data.sheetOrder.push(id);
    data.sheets[id] = { id, name: ws.name, cellData, columnData, mergeData,
      rowCount: Math.max(1000, ws.rowCount + 50), columnCount: Math.max(26, ws.columnCount + 5) };
  });
  return data;
}

export async function ecrireXlsx(classeur) {
  const data = classeur.save(), wb = new ExcelJS.Workbook();
  for (const id of data.sheetOrder) {
    const f = data.sheets[id], ws = wb.addWorksheet(f.name), feuille = classeur.getSheetBySheetId(id);
    for (const [r, ligne] of Object.entries(f.cellData ?? {}))
      for (const [c, cell] of Object.entries(ligne)) {
        const formule = cell.f || cell.si ? feuille.getRange(+r, +c).getFormula() : '';
        if (cell.si && !formule) throw new Error(`Export annulé : formule illisible (${f.name}, ligne ${+r + 1})`);
        ws.getCell(+r + 1, +c + 1).value = formule ? { formula: formule.slice(1), result: cell.v } : cell.v;
      }
    for (const [c, col] of Object.entries(f.columnData ?? {})) if (col.w) ws.getColumn(+c + 1).width = (col.w - 5) / 7;
    for (const m of f.mergeData ?? []) ws.mergeCells(m.startRow + 1, m.startColumn + 1, m.endRow + 1, m.endColumn + 1);
  }
  return wb.xlsx.writeBuffer();
}
