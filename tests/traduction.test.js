import test from 'node:test';
import assert from 'node:assert/strict';
import { frVersEn } from '../src/formules/traduction.js';
test('traduction français vers anglais', () => {
  for (const [fr, en] of [
    ['=SOMME(A1:A3)', '=SUM(A1:A3)'],
    ['=si(A1>1,5;VRAI;"a;b")', '=IF(A1>1.5,TRUE,"a;b")'],
    ["=SOMME.SI.ENS('Été; 1,5'!$A:$A;B1;\"x\")", "=SUMIFS('Été; 1,5'!$A:$A,B1,\"x\")"],
  ]) assert.equal(frVersEn(fr), en);
  assert.throws(() => frVersEn('={1;2}'));
});

import { saisieVersEn } from '../src/formules/traduction.js';
test('saisie dans les cellules', () => {
  assert.equal(saisieVersEn('=somme(A1;B1)'), '=SUM(A1,B1)');
  assert.equal(saisieVersEn('=SUM(1,2)'), '=SUM(1,2)');
  assert.equal(saisieVersEn('=A1*1,5'), '=A1*1.5');
  assert.equal(saisieVersEn('=SOMME.SI(A1:A4;">2,5")'), '=SUMIF(A1:A4,">2.5")');
});
