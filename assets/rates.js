(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TaishokuRates = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * 2026年度目安 公的制度係数テーブル
   * ※一般的な公的制度に基づく概算目安。毎年の8月改定・自治体・健保組合により変動します。
   */
  return {
    fiscalYearLabel: '2026年度目安',
    unemployment: {
      // 賃金日額の下限・年齢帯別上限（円・目安）
      dailyWageMin: 2869,
      dailyWageMaxByAge: {
        under30: 14300,
        '30to44': 15890,
        '45to59': 17480,
        '60to64': 16670,
        pre65: 16670,
        over65: 15890
      },
      // 給付率計算のしきい値（円・目安）
      rateThresholdUnder60: {
        low: 5110,
        high: 12580,
        maxRate: 0.80,
        minRate: 0.50
      },
      rateThreshold60to64: {
        low: 5110,
        mid: 11340,
        maxRate: 0.80,
        minRate: 0.45
      },
      // 所定給付日数マトリクス（自己都合）
      voluntaryDays: {
        under1: 0,
        '1to4': 90,
        '5to9': 90,
        '10to19': 120,
        '20plus': 150
      },
      // 所定給付日数マトリクス（会社都合・特定受給・特定理由）
      involuntaryDays: {
        under30: { under1: 90, '1to4': 90, '5to9': 120, '10to19': 180, '20plus': 180 },
        '30to44': { under1: 90, '1to4': 120, '5to9': 180, '10to19': 210, '20plus': 240 },
        '45to59': { under1: 90, '1to4': 180, '5to9': 240, '10to19': 270, '20plus': 330 },
        '60to64': { under1: 90, '1to4': 150, '5to9': 180, '10to19': 210, '20plus': 240 },
        pre65: { under1: 90, '1to4': 150, '5to9': 180, '10to19': 210, '20plus': 240 }
      },
      // 65歳以降（高年齢求職者給付金：一時金）
      over65Days: {
        under1: 30,
        '1to4': 50,
        '5to9': 50,
        '10to19': 50,
        '20plus': 50
      }
    },
    healthInsurance: {
      // 協会けんぽ全国平均目安（事業主＋本人合算の全額自己負担）
      kyokaiBaseRate: 0.100, // 医療分 10.0%目安
      kyokaiCareRate: 0.016, // 40〜64歳 介護保険分 1.6%目安
      ninkeStdMonthlyCap: 320000, // 任意継続 標準報酬月額上限目安（32万円）
      // 国民健康保険 全国標準モデル目安
      kokuhoBasicDeduction: 430000, // 基礎控除43万円
      kokuhoIncomeRateBase: 0.098, // 医療＋後期支援 所得割目安 9.8%
      kokuhoIncomeRateCare: 0.021, // 40〜64歳 介護分 所得割目安 2.1%
      kokuhoPerCapitaBase: 55000, // 医療＋後期支援 均等割目安（1人年額）
      kokuhoPerCapitaCare: 17000, // 40〜64歳 介護分 均等割目安（対象者年額）
      kokuhoAnnualCapBase: 920000, // 医療＋支援 賦課上限目安
      kokuhoAnnualCapCare: 170000, // 介護 賦課上限目安
      involuntaryReductionRatio: 0.30 // 非自発的失業の給与所得30/100軽減特例
    },
    pension: {
      kakyuAnnual: 415900, // 加給年金 年額目安（特別加算含む・2026年度目安）
      deferMonthlyRate: 0.007, // 繰下げ増額率 0.7%/月（年8.4%）
      baseAge: 65,
      maxDeferAge: 70
    }
  };
}));
