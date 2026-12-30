#!/usr/bin/env node
'use strict';

const assert = require('assert');
const Rates = require('../assets/rates.js');
const Calc = require('../assets/calculator.js');
const AffConfig = require('../assets/affiliate-config.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
}

// 1. 64歳11ヶ月（前々日）vs 65歳以降：150日対50日の大差比較
test('T01: 65歳前々日(150日) vs 65歳以降(50日) で大差比較が算出される', () => {
  const res = Calc.calcUnemployment({
    ageGroup: 'pre65',
    monthlySalary: 30,
    insuredPeriod: '20plus',
    reason: 'voluntary'
  }, Rates);
  assert.strictEqual(res.primary.days, 150);
  assert.ok(res.age65Comparison !== null);
  assert.strictEqual(res.age65Comparison.before65.days, 150);
  assert.strictEqual(res.age65Comparison.after65.days, 50);
  assert.ok(res.age65Comparison.difference > 400000, '差額が40万円超であること');
});

// 2. 65歳以降の一時金（1年未満30日、1年以上50日）
test('T02: 65歳以降の一時金は1年未満30日・1年以上50日', () => {
  const rUnder1 = Calc.calcUnemployment({ ageGroup: 'over65', monthlySalary: 25, insuredPeriod: 'under1', reason: 'voluntary' }, Rates);
  const rOver1 = Calc.calcUnemployment({ ageGroup: 'over65', monthlySalary: 25, insuredPeriod: '1to4', reason: 'voluntary' }, Rates);
  assert.strictEqual(rUnder1.primary.days, 30);
  assert.strictEqual(rUnder1.primary.isLumpSum, true);
  assert.strictEqual(rOver1.primary.days, 50);
});

// 3. 自己都合1年未満は受給対象外（0日）
test('T03: 60歳未満・自己都合・1年未満は0日（対象外）', () => {
  const res = Calc.calcUnemployment({ ageGroup: '30to44', monthlySalary: 25, insuredPeriod: 'under1', reason: 'voluntary' }, Rates);
  assert.strictEqual(res.primary.days, 0);
  assert.strictEqual(res.primary.totalAmount, 0);
  assert.strictEqual(res.primary.eligible, false);
});

// 4. 会社都合（45〜59歳・20年以上）は最大330日
test('T04: 会社都合・45〜59歳・20年以上は330日かつ賃金日額上限クリップ適用', () => {
  const res = Calc.calcUnemployment({ ageGroup: '45to59', monthlySalary: 60, insuredPeriod: '20plus', reason: 'involuntary' }, Rates);
  assert.strictEqual(res.primary.days, 330);
  assert.strictEqual(res.primary.dailyWage, Rates.unemployment.dailyWageMaxByAge['45to59']);
  assert.ok(res.primary.totalAmount > 2500000);
});

// 5. 健康保険：会社都合（非自発的失業）の30/100軽減で国保が大幅に下がる
test('T05: 会社都合（非自発的失業）の30/100軽減で国保年額が大幅に下がる', () => {
  const vol = Calc.calcHealthInsurance({ monthlySalary: 40, prevAnnualIncome: 600, dependents: 1, ageGroup: '40to64', reason: 'voluntary' }, Rates);
  const inv = Calc.calcHealthInsurance({ monthlySalary: 40, prevAnnualIncome: 600, dependents: 1, ageGroup: '40to64', reason: 'involuntary' }, Rates);
  assert.strictEqual(inv.kokuho.involuntaryApplied, true);
  assert.ok(inv.kokuho.annual < vol.kokuho.annual * 0.6, '軽減後は大幅に下がること');
});

// 6. 健康保険：任意継続は扶養家族が増えても保険料不変＆標準報酬月額上限キャップ適用
test('T06: 任意継続は扶養人数が増えても同額・上限32万円キャップ適用', () => {
  const d0 = Calc.calcHealthInsurance({ monthlySalary: 50, prevAnnualIncome: 700, dependents: 0, ageGroup: '40to64', reason: 'voluntary' }, Rates);
  const d3 = Calc.calcHealthInsurance({ monthlySalary: 50, prevAnnualIncome: 700, dependents: 3, ageGroup: '40to64', reason: 'voluntary' }, Rates);
  assert.strictEqual(d0.ninke.cappedStdMonthly, Rates.healthInsurance.ninkeStdMonthlyCap);
  assert.strictEqual(d0.ninke.annual, d3.ninke.annual);
  assert.ok(d3.kokuho.annual > d0.kokuho.annual, '国保は扶養人数で均等割が増える');
});

// 7. 年金：加給年金対象者が70歳まで繰下げ→もらい損ね総額>0＆危険フラグ
test('T07: 加給年金対象者が70歳まで繰下げるともらい損ね総額>0で危険フラグ', () => {
  const res = Calc.calcPensionKakyu({
    koseiYears: '20plus',
    startAge: 70,
    hasSpouse: true,
    spouseAgeDiff: 4,
    spouseKoseiUnder20: true
  }, Rates);
  assert.strictEqual(res.isKakyuEligible, true);
  assert.strictEqual(res.lostYears, 4);
  assert.strictEqual(res.lostAmount, Rates.pension.kakyuAnnual * 4);
  assert.strictEqual(res.increasePercent, 42.0);
  assert.strictEqual(res.riskLevel, 'danger');
});

// 8. 年金：65歳受給ならもらい損ね0円＆安全フラグ
test('T08: 加給年金対象者が65歳受給ならもらい損ね0円で問題なし', () => {
  const res = Calc.calcPensionKakyu({
    koseiYears: '20plus',
    startAge: 65,
    hasSpouse: true,
    spouseAgeDiff: 5,
    spouseKoseiUnder20: true
  }, Rates);
  assert.strictEqual(res.lostYears, 0);
  assert.strictEqual(res.lostAmount, 0);
  assert.strictEqual(res.riskLevel, 'safe');
});

// 9. 年金：配偶者の厚生年金が20年以上なら対象外（もらい損ね0円）
test('T09: 配偶者の厚生年金が20年以上なら加給年金対象外で0円', () => {
  const res = Calc.calcPensionKakyu({
    koseiYears: '20plus',
    startAge: 70,
    hasSpouse: true,
    spouseAgeDiff: 5,
    spouseKoseiUnder20: false
  }, Rates);
  assert.strictEqual(res.isKakyuEligible, false);
  assert.strictEqual(res.lostAmount, 0);
  assert.strictEqual(res.riskLevel, 'safe');
});

// 10. アフィリエイト：is_active:false の枠は公式noteへ安全フォールバック
test('T10: is_active:falseの枠は公式noteへ安全フォールバックする', () => {
  const fp = Calc.resolveAffiliateLink('insurance_fp', AffConfig);
  const ag = Calc.resolveAffiliateLink('taishoku_agency', AffConfig);
  assert.strictEqual(fp.url, 'https://note.com/yasashii_taishok');
  assert.strictEqual(fp.isFallback, true);
  assert.strictEqual(ag.url, 'https://note.com/yasashii_taishok');
  assert.strictEqual(ag.isFallback, true);
});

// 11. アフィリエイト：有効URL＋is_active:trueならそのURLを返す
test('T11: is_active:trueかつ有効URLなら対象枠をそのまま返す', () => {
  const customCfg = {
    fallbackSlot: 'official_note_taishoku',
    slots: {
      insurance_fp: { id: 'insurance_fp', url: 'https://partner.real-service.jp/fp', is_active: true, is_pr: true },
      official_note_taishoku: { id: 'official_note_taishoku', url: 'https://note.com/yasashii_taishok', is_active: true, is_pr: false }
    }
  };
  const fp = Calc.resolveAffiliateLink('insurance_fp', customCfg);
  assert.strictEqual(fp.url, 'https://partner.real-service.jp/fp');
  assert.strictEqual(fp.isFallback, false);
});

// 12. アフィリエイト：ダミーURL(example.com)はis_active:trueでも安全フォールバック
test('T12: example.comのダミーURLは安全フォールバックされる', () => {
  const badCfg = {
    fallbackSlot: 'official_note_taishoku',
    slots: {
      insurance_fp: { id: 'insurance_fp', url: 'https://example.com/dummy', is_active: true, is_pr: true },
      official_note_taishoku: { id: 'official_note_taishoku', url: 'https://note.com/yasashii_taishok', is_active: true, is_pr: false }
    }
  };
  const fp = Calc.resolveAffiliateLink('insurance_fp', badCfg);
  assert.strictEqual(fp.url, 'https://note.com/yasashii_taishok');
  assert.strictEqual(fp.isFallback, true);
});

console.log(`OK (${passed}/${passed} tests passed)`);
