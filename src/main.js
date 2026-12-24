import '@univerjs/design/lib/index.css';
import '@univerjs/ui/lib/index.css';
import '@univerjs/docs-ui/lib/index.css';
import '@univerjs/sheets-ui/lib/index.css';
import '@univerjs/sheets-formula-ui/lib/index.css';
import '@univerjs/sheets-numfmt-ui/lib/index.css';
import '@univerjs/engine-formula/facade';
import '@univerjs/ui/facade';
import '@univerjs/docs-ui/facade';
import '@univerjs/sheets/facade';
import '@univerjs/sheets-ui/facade';
import '@univerjs/sheets-formula/facade';
import '@univerjs/sheets-numfmt/facade';
import L0 from '@univerjs/design/locale/fr-FR';
import L1 from '@univerjs/ui/locale/fr-FR';
import L2 from '@univerjs/docs-ui/locale/fr-FR';
import L3 from '@univerjs/sheets/locale/fr-FR';
import L4 from '@univerjs/sheets-ui/locale/fr-FR';
import L5 from '@univerjs/sheets-formula-ui/locale/fr-FR';
import L6 from '@univerjs/sheets-numfmt-ui/locale/fr-FR';
import { LocaleType, mergeLocales, Univer, UniverInstanceType } from '@univerjs/core';
import { FUniver } from '@univerjs/core/facade';
import { UniverRenderEnginePlugin } from '@univerjs/engine-render';
import { UniverFormulaEnginePlugin } from '@univerjs/engine-formula';
import { UniverDocsPlugin } from '@univerjs/docs';
import { UniverSheetsPlugin } from '@univerjs/sheets';
import { UniverSheetsFormulaPlugin } from '@univerjs/sheets-formula';
import { UniverSheetsNumfmtPlugin } from '@univerjs/sheets-numfmt';
import * as ui from '@univerjs/ui';
import * as docs from '@univerjs/docs-ui';
import * as sheets from '@univerjs/sheets-ui';
import * as formules from '@univerjs/sheets-formula-ui';
import * as nombres from '@univerjs/sheets-numfmt-ui';
import { saisieVersEn } from './formules/traduction.js';
import { lireXlsx, ecrireXlsx } from './fichiers/xlsx.js';

const m = matchMedia('(pointer: coarse)').matches ? 'Mobile' : '';
const univer = new Univer({ locale: LocaleType.FR_FR,
  locales: { [LocaleType.FR_FR]: mergeLocales(L0, L1, L2, L3, L4, L5, L6) } });
[UniverRenderEnginePlugin, UniverFormulaEnginePlugin,
  [ui[`Univer${m}UIPlugin`], { container: 'app' }], UniverDocsPlugin, docs[`UniverDocs${m}UIPlugin`],
  UniverSheetsPlugin, sheets[`UniverSheets${m}UIPlugin`], UniverSheetsFormulaPlugin,
  formules[`UniverSheetsFormula${m}UIPlugin`], UniverSheetsNumfmtPlugin, nombres[`UniverSheetsNumfmt${m}UIPlugin`]]
  .forEach(p => Array.isArray(p) ? univer.registerPlugin(...p) : univer.registerPlugin(p));
univer.createUnit(UniverInstanceType.UNIVER_SHEET, {});
const api = FUniver.newAPI(univer);
const rapport = document.querySelector('#rapport');
const dire = t => { rapport.textContent = t; };
const essayer = action => async e => { try { await action(e); } catch (err) { dire('Échec : ' + err.message); } };

// Après une saisie validée, la formule française est convertie pour le moteur.
api.addEvent(api.Event.SheetEditEnded, ({ worksheet, row, column, isConfirm }) => {
  if (!isConfirm) return;
  setTimeout(essayer(async () => {
    const cellule = worksheet.getRange(row, column), f = cellule.getFormula();
    if (!f) return;
    const en = saisieVersEn(f);
    if (en !== f) cellule.setValue({ f: en });
  }), 50);
});

document.querySelector('#import').onchange = essayer(async e => {
  const fichier = e.target.files[0];
  if (!fichier) return;
  const data = await lireXlsx(await fichier.arrayBuffer());
  api.disposeUnit(api.getActiveWorkbook().getId());
  api.createWorkbook(data);
  e.target.value = '';
  dire('Importé : valeurs, formules, feuilles, largeurs, fusions. Non repris : styles, formats, hauteurs, graphiques, macros.');
});

document.querySelector('#export').onclick = essayer(async () => {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([await ecrireXlsx(api.getActiveWorkbook())]));
  lien.download = 'prototype.xlsx';
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
});

// Données : A1:A4 = 1 à 4, B1:B4 = a à d. null = seule l'absence d'erreur est vérifiée.
const CAS = [['SOMME(A1:A4)',10],['PRODUIT(A1:A4)',24],['ARRONDI(2,345;2)',2.35],['ABS(-2)',2],['RACINE(9)',3],
['PUISSANCE(2;3)',8],['MOD(7;3)',1],['ALEA()',null],['MOYENNE(A1:A4)',2.5],['MEDIANE(A1:A4)',2.5],['MIN(A1:A4)',1],
['MAX(A1:A4)',4],['NB(A1:B4)',4],['NBVAL(A1:B4)',8],['ARRONDI(ECARTYPE(A1:A4);3)',1.291],['SI(A1=1;"oui";"non")','oui'],
['SI.CONDITIONS(A1>1;"x";VRAI;"y")','y'],['SI(ET(VRAI;OU(FAUX;NON(FAUX)));1;0)',1],['SIERREUR(1/0;5)',5],
['SOMME.SI(A1:A4;">2")',7],['SOMME.SI(A1:A4;">2,5")',7],['SOMME.SI.ENS(A1:A4;B1:B4;"b")',2],['NB.SI(A1:A4;">1")',3],
['NB.SI.ENS(A1:A4;">1";A1:A4;"<4")',2],['MOYENNE.SI(A1:A4;">2")',3.5],['RECHERCHEV(2;A1:B4;2;FAUX)','b'],
['RECHERCHEH(1;A1:B4;2;FAUX)',2],['RECHERCHEX("c";B1:B4;A1:A4)',3],['INDEX(B1:B4;2)','b'],['EQUIV("c";B1:B4;0)',3],
['CONCAT(B1:B4)','abcd'],['CONCATENER(B1;B2)','ab'],['GAUCHE("abc";2)','ab'],['DROITE("abc";2)','bc'],['STXT("abc";2;1)','b'],
['NBCAR("abc")',3],['SUPPRESPACE(" a ")','a'],['MAJUSCULE("a")','A'],['MINUSCULE("A")','a'],['AUJOURDHUI()',null],
['MAINTENANT()',null],['JOUR(DATE(2026;12;24))',24],['MOIS(DATE(2026;12;24))',12],['ANNEE(DATE(2026;12;24))',2026],
['JOURSEM(DATE(2026;12;24))',5],['SOUS.TOTAL(9;A1:A4)',10],['INDIRECT("A2")',2],['SOMME(DECALER(A1;1;0;2;1))',5]];

document.querySelector('#diag').onclick = essayer(async () => {
  const wb = api.getActiveWorkbook(), ws = wb.create('Diagnostic ' + Date.now() % 10000, 100, 8);
  wb.setActiveSheet(ws);
  ws.getRange('A1:B4').setValues([[1,'a'],[2,'b'],[3,'c'],[4,'d']]);
  CAS.forEach(([f], i) => ws.getRange(i, 3).setValue({ f: saisieVersEn('=' + f) }));
  dire('Calcul en cours…');
  await new Promise(r => setTimeout(r, 4000));
  const echecs = CAS.flatMap(([f, attendu], i) => {
    const v = ws.getRange(i, 3).getValue();
    const ok = attendu === null ? v != null && !String(v).startsWith('#') : v === attendu;
    return ok ? [] : [`${f} : obtenu ${v}, attendu ${attendu ?? 'une valeur'}`];
  });
  dire(`${CAS.length - echecs.length}/${CAS.length} réussis (${m || 'Bureau'})\n${echecs.join('\n')}`);
});
