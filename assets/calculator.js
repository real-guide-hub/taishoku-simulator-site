(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    var defaultRates = require('./rates.js');
    module.exports = factory(defaultRates);
  } else {
    root.TaishokuCalc = factory(root.TaishokuRates);
  }
}(typeof self !== 'undefined' ? self : this, function (defaultRates) {
  'use strict';

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function roundYen(val) {
    return Math.round(val);
  }

  /**
   * 賃金日額から給付率を算出（2026年度目安の標準逓減モデル）
   */
  function calcBenefitRate(dailyWage, ageGroup, rates) {
    var u = rates.unemployment;
    if (ageGroup === '60to64' || ageGroup === 'pre65') {
      var t60 = u.rateThreshold60to64;
      if (dailyWage <= t60.low) return t60.maxRate;
      if (dailyWage >= t60.mid) return t60.minRate;
      var ratio60 = (dailyWage - t60.low) / (t60.mid - t60.low);
      return Number((t60.maxRate - ratio60 * (t60.maxRate - t60.minRate)).toFixed(4));
    }
    var t = u.rateThresholdUnder60;
    if (dailyWage <= t.low) return t.maxRate;
    if (dailyWage >= t.high) return t.minRate;
    var ratio = (dailyWage - t.low) / (t.high - t.low);
    return Number((t.maxRate - ratio * (t.maxRate - t.minRate)).toFixed(4));
  }

  /**
   * タブ1：失業保険「退職日で変わる損得」シミュレーター
   */
  function calcUnemployment(input, customRates) {
    var rates = customRates || defaultRates;
    var u = rates.unemployment;

    var ageGroup = input.ageGroup || '60to64';
    var monthlySalaryMan = clamp(Number(input.monthlySalary) || 30, 15, 60);
    var insuredPeriod = input.insuredPeriod || '20plus';
    var reason = input.reason === 'involuntary' ? 'involuntary' : 'voluntary';

    function computeForAge(targetAgeGroup) {
      var rawDailyWage = (monthlySalaryMan * 10000 * 6) / 180;
      var maxDaily = u.dailyWageMaxByAge[targetAgeGroup] || u.dailyWageMaxByAge['60to64'];
      var dailyWage = clamp(rawDailyWage, u.dailyWageMin, maxDaily);
      var benefitRate = calcBenefitRate(dailyWage, targetAgeGroup, rates);
      var dailyBenefit = roundYen(dailyWage * benefitRate);

      var days = 0;
      var isLumpSum = false;
      var eligible = true;

      if (targetAgeGroup === 'over65') {
        isLumpSum = true;
        days = u.over65Days[insuredPeriod] || 50;
      } else if (reason === 'voluntary') {
        days = u.voluntaryDays[insuredPeriod];
        if (days === 0) {
          eligible = false;
        }
      } else {
        var row = u.involuntaryDays[targetAgeGroup] || u.involuntaryDays['60to64'];
        days = row[insuredPeriod] || 90;
      }

      var totalAmount = dailyBenefit * days;
      return {
        ageGroup: targetAgeGroup,
        rawDailyWage: roundYen(rawDailyWage),
        dailyWage: roundYen(dailyWage),
        benefitRate: benefitRate,
        dailyBenefit: dailyBenefit,
        days: days,
        totalAmount: totalAmount,
        isLumpSum: isLumpSum,
        eligible: eligible
      };
    }

    var primary = computeForAge(ageGroup);
    var age65Comparison = null;

    if (ageGroup === '60to64' || ageGroup === 'pre65' || ageGroup === 'over65') {
      var before65 = computeForAge('pre65');
      var after65 = computeForAge('over65');
      var diff = before65.totalAmount - after65.totalAmount;
      age65Comparison = {
        before65: before65,
        after65: after65,
        difference: diff,
        betterOption: diff >= 0 ? 'before65' : 'after65'
      };
    }

    var recommendedSlot = (reason === 'voluntary') ? 'taishoku_agency' : 'insurance_fp';

    return {
      input: {
        ageGroup: ageGroup,
        monthlySalary: monthlySalaryMan,
        insuredPeriod: insuredPeriod,
        reason: reason
      },
      primary: primary,
      age65Comparison: age65Comparison,
      recommendedSlot: recommendedSlot
    };
  }

  /**
   * 給与所得控除（日本の現行税制目安）
   */
  function calcEmploymentIncome(annualYen) {
    var inc = Math.max(0, Number(annualYen) || 0);
    var deduction = 0;
    if (inc <= 1625000) {
      deduction = 550000;
    } else if (inc <= 1800000) {
      deduction = inc * 0.4 - 100000;
    } else if (inc <= 3600000) {
      deduction = inc * 0.3 + 80000;
    } else if (inc <= 6600000) {
      deduction = inc * 0.2 + 440000;
    } else if (inc <= 8500000) {
      deduction = inc * 0.1 + 1100000;
    } else {
      deduction = 1950000;
    }
    return Math.max(0, roundYen(inc - deduction));
  }

  /**
   * タブ2：健康保険「国保 vs 任意継続」年間比較シミュレーター
   */
  function calcHealthInsurance(input, customRates) {
    var rates = customRates || defaultRates;
    var h = rates.healthInsurance;

    var monthlySalaryMan = clamp(Number(input.monthlySalary) || 35, 15, 60);
    var prevAnnualMan = clamp(Number(input.prevAnnualIncome) || 450, 150, 1200);
    var dependents = clamp(Number(input.dependents) || 0, 0, 4);
    var ageGroup = input.ageGroup || '40to64';
    var reason = input.reason === 'involuntary' ? 'involuntary' : 'voluntary';
    var hasCare = (ageGroup === '40to64');

    // 1. 任意継続（標準報酬月額上限キャップ適用、扶養家族が増えても保険料不変）
    var ninkeBaseMonthly = Math.min(monthlySalaryMan * 10000, h.ninkeStdMonthlyCap);
    var ninkeRate = h.kyokaiBaseRate + (hasCare ? h.kyokaiCareRate : 0);
    var ninkeMonthly = roundYen(ninkeBaseMonthly * ninkeRate);
    var ninkeAnnual = ninkeMonthly * 12;

    // 2. 国民健康保険（給与所得控除→非自発的失業30/100特例→基礎控除43万円→所得割＋均等割）
    var rawSalaryIncome = calcEmploymentIncome(prevAnnualMan * 10000);
    var effectiveSalaryIncome = reason === 'involuntary'
      ? roundYen(rawSalaryIncome * h.involuntaryReductionRatio)
      : rawSalaryIncome;

    var taxableIncome = Math.max(0, effectiveSalaryIncome - h.kokuhoBasicDeduction);
    var members = 1 + dependents;

    var kokuhoBaseAnnual = Math.min(
      h.kokuhoAnnualCapBase,
      roundYen(taxableIncome * h.kokuhoIncomeRateBase + h.kokuhoPerCapitaBase * members)
    );
    var kokuhoCareAnnual = hasCare
      ? Math.min(
        h.kokuhoAnnualCapCare,
        roundYen(taxableIncome * h.kokuhoIncomeRateCare + h.kokuhoPerCapitaCare * members)
      )
      : 0;

    var kokuhoAnnual = kokuhoBaseAnnual + kokuhoCareAnnual;
    var kokuhoMonthly = roundYen(kokuhoAnnual / 12);

    var difference = Math.abs(kokuhoAnnual - ninkeAnnual);
    var cheaper = 'same';
    if (ninkeAnnual < kokuhoAnnual) {
      cheaper = 'ninke';
    } else if (kokuhoAnnual < ninkeAnnual) {
      cheaper = 'kokuho';
    }

    var secondYearTip = cheaper === 'ninke'
      ? '1年目は任意継続が有利ですが、退職後に収入が減った2年目は国保の方が安くなり逆転するケースが多いです。任意継続は申し出により途中で脱退して国保へ切り替え可能です。'
      : (reason === 'involuntary'
        ? '会社都合（非自発的失業）の軽減特例（前年給与所得を30/100で計算）が大きく効いて国保が有利です。離職票を持って早めに自治体窓口へ申請しましょう。'
        : '1年目から国保が有利な見込みです。扶養家族がいる場合や自治体ごとの料率差もあるため、お住まいの市区町村の試算表でも最終確認してください。');

    return {
      input: {
        monthlySalary: monthlySalaryMan,
        prevAnnualIncome: prevAnnualMan,
        dependents: dependents,
        ageGroup: ageGroup,
        reason: reason
      },
      ninke: {
        cappedStdMonthly: ninkeBaseMonthly,
        monthly: ninkeMonthly,
        annual: ninkeAnnual
      },
      kokuho: {
        rawSalaryIncome: rawSalaryIncome,
        effectiveSalaryIncome: effectiveSalaryIncome,
        taxableIncome: taxableIncome,
        members: members,
        monthly: kokuhoMonthly,
        annual: kokuhoAnnual,
        involuntaryApplied: reason === 'involuntary'
      },
      cheaper: cheaper,
      difference: difference,
      secondYearTip: secondYearTip,
      recommendedSlot: 'insurance_fp'
    };
  }

  /**
   * タブ3：年金「繰下げ待機 × 加給年金」損リスク診断
   */
  function calcPensionKakyu(input, customRates) {
    var rates = customRates || defaultRates;
    var p = rates.pension;

    var koseiYears = input.koseiYears === 'under20' ? 'under20' : '20plus';
    var startAge = clamp(Number(input.startAge) || 65, p.baseAge, p.maxDeferAge);
    var hasSpouse = Boolean(input.hasSpouse);
    var spouseAgeDiff = clamp(Number(input.spouseAgeDiff) || 0, 0, 15);
    var spouseKoseiUnder20 = Boolean(input.spouseKoseiUnder20);

    var deferYears = startAge - p.baseAge;
    var deferMonths = deferYears * 12;
    var increasePercent = Number((deferMonths * p.deferMonthlyRate * 100).toFixed(1));

    var isKakyuEligible = (koseiYears === '20plus') && hasSpouse && (spouseAgeDiff > 0) && spouseKoseiUnder20;
    var maxReceivableYears = isKakyuEligible ? spouseAgeDiff : 0;
    var lostYears = isKakyuEligible ? Math.min(deferYears, spouseAgeDiff) : 0;
    var remainingYears = Math.max(0, maxReceivableYears - lostYears);
    var lostAmount = lostYears * p.kakyuAnnual;
    var receivableAmount = remainingYears * p.kakyuAnnual;

    var riskLevel = 'safe';
    var riskLabel = '問題なし（加給年金の取りこぼしなし）';
    var advice = '';

    if (lostAmount >= p.kakyuAnnual * 2) {
      riskLevel = 'danger';
      riskLabel = '危険：加給年金を大きくもらい損ねます';
      advice = '老齢厚生年金を繰下げている間は加給年金が一切支給されません。「老齢基礎年金だけ繰下げて、老齢厚生年金は65歳から受け取る」分離受給にすれば、加給年金を満額守りつつ将来の年金額も増やせます。';
    } else if (lostAmount > 0) {
      riskLevel = 'warning';
      riskLabel = '注意：待機期間分の加給年金が消滅します';
      advice = '繰下げ待機中の加給年金は後から遡って受け取れません。厚生年金は65歳受給のままにして基礎年金だけ繰下げる方法や、損益分岐点（概ね80歳前後）を確認して判断しましょう。';
    } else if (isKakyuEligible && deferYears === 0) {
      riskLevel = 'safe';
      riskLabel = '問題なし（65歳受給で加給年金を満額確保）';
      advice = '65歳から老齢厚生年金を受け取ることで、配偶者が65歳になるまでの加給年金（年間約41.6万円目安）を無駄なく受け取れます。';
    } else {
      riskLevel = 'safe';
      riskLabel = '問題なし（加給年金の対象外条件）';
      advice = '今回の条件では加給年金のもらい損ねは発生しません。繰下げによる増額（1ヶ月＋0.7%、年＋8.4%）と税金・社会保険料のバランスを見て受給開始時期を決めましょう。';
    }

    return {
      input: {
        koseiYears: koseiYears,
        startAge: startAge,
        hasSpouse: hasSpouse,
        spouseAgeDiff: spouseAgeDiff,
        spouseKoseiUnder20: spouseKoseiUnder20
      },
      isKakyuEligible: isKakyuEligible,
      deferYears: deferYears,
      deferMonths: deferMonths,
      increasePercent: increasePercent,
      kakyuAnnual: p.kakyuAnnual,
      lostYears: lostYears,
      remainingYears: remainingYears,
      lostAmount: lostAmount,
      receivableAmount: receivableAmount,
      riskLevel: riskLevel,
      riskLabel: riskLabel,
      advice: advice,
      recommendedSlot: 'insurance_fp'
    };
  }

  /**
   * 安全フォールバック付きアフィリエイトURL解決
   * is_active が false または url が空・不正な場合は公式noteへフォールバックする
   */
  function isValidExternalUrl(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!/^https?:\/\/.+/.test(trimmed)) return false;
    if (/example\.com/i.test(trimmed)) return false;
    return true;
  }

  function resolveAffiliateLink(slotKey, config) {
    if (!config || !config.slots) {
      return {
        id: 'official_note_taishoku',
        label: '公式ガイド',
        title: '公式note「やさしい退職ガイド」を見る',
        description: '退職後の手続きと損しないお金の知恵をまとめています。',
        ctaText: '公式noteを見る',
        url: 'https://note.com/yasashii_taishok',
        is_active: true,
        is_pr: false,
        isFallback: true
      };
    }

    var target = config.slots[slotKey];
    if (target && target.is_active === true && isValidExternalUrl(target.url)) {
      return Object.assign({}, target, { isFallback: false });
    }

    var fallbackKey = config.fallbackSlot || 'official_note_taishoku';
    var fb = config.slots[fallbackKey] || config.slots.official_note_taishoku;
    return Object.assign({}, fb, { isFallback: true });
  }

  return {
    calcBenefitRate: calcBenefitRate,
    calcUnemployment: calcUnemployment,
    calcEmploymentIncome: calcEmploymentIncome,
    calcHealthInsurance: calcHealthInsurance,
    calcPensionKakyu: calcPensionKakyu,
    resolveAffiliateLink: resolveAffiliateLink
  };
}));
