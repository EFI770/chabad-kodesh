import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parashaCard, parashaKey } from '../parasha-key.mjs';

const weekA = { title: 'ראשונה' };
const weekB = { title: 'שנייה' };
const joint = { title: 'מחוברות' };
const data = { ויגש: weekA, ויחי: weekB, 'מטות מסעי': joint };

test('same card for service label, decorated name, and full heading', () => {
  for (const label of ['פרשת ויגש', 'וַיִּגַּשׁ', 'פרשת השבוע: פרשת ויגש']) {
    assert.equal(parashaCard(label, data), weekA);
  }
});

test('changes with the heading, matches doubles without guessing a single, and never guesses a missing card', () => {
  assert.equal(parashaCard('פרשת ויחי', data), weekB);
  assert.equal(parashaCard('פרשת מטות־מסעי', data), joint);
  assert.equal(parashaCard('פרשת מטות', data), null);
  assert.equal(parashaCard(null, data), null);
  assert.equal(parashaCard('toString', data), null);
});

test('known Hebrew spellings converge', () => {
  assert.equal(parashaKey('פרשת בהעלתך'), parashaKey('פרשת בהעלותך'));
  assert.equal(parashaKey('פרשת שלח'), parashaKey('פרשת שלח־לך'));
});

import { israelShabbat, weeklyTeaching } from '../parasha-key.mjs';

const now = new Date('2026-12-13T18:00:00Z');
const schedule = {weeks:{'2026-12-19':'פרשת ויגש','2026-12-26':'פרשת ויחי','2027-04-24':null}};
const approved = {approved:true, parasha:'ויגש', title:'בדיקה', paragraphs:['תוכן לבדיקה.'], citation:'מראה מקום', sourceUrl:'https://www.chabadlibrary.org/books/1301410046'};
test('Israel midnight controls week even while still Saturday elsewhere', () => {
  assert.equal(israelShabbat(new Date('2026-12-19T21:59:59Z')), '2026-12-19');
  assert.equal(israelShabbat(new Date('2026-12-19T22:00:00Z')), '2026-12-26');
  assert.equal(israelShabbat(new Date('2027-07-31T21:00:00Z')), '2027-08-07');
});
test('only an approved dated entry with the matching parasha is eligible', () => {
  assert.equal(weeklyTeaching(now,schedule,{'2026-12-19':approved}).entry, approved);
  for (const entry of [{...approved,approved:false},{...approved,parasha:'ויחי'},{...approved,sourceUrl:'https://not-chabad.example/'},{...approved,paragraphs:[]}]) {
    assert.equal(weeklyTeaching(now,schedule,{'2026-12-19':entry}).entry, null);
  }
  assert.equal(weeklyTeaching(new Date('2026-12-20T18:00:00Z'),schedule,{'2026-12-19':approved}).entry, null);
});
test('festival, offline approval, and missing calendar data fail closed', () => {
  const festive = new Date('2027-04-24T09:00:00Z');
  assert.deepEqual(weeklyTeaching(festive,schedule,{'2027-04-24':approved}), {known:true,date:'2027-04-24',label:null,entry:null});
  assert.equal(weeklyTeaching(now,schedule,null).entry, null);
  assert.equal(weeklyTeaching(now,null,{'2026-12-19':approved}).known, false);
});
