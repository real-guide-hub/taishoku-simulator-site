(function () {
  'use strict';

  var Calc = window.TaishokuCalc;
  var Rates = window.TaishokuRates;
  var Config = window.AffiliateConfig;

  function formatYen(amount) {
    return Math.round(amount).toLocaleString('ja-JP') + '円';
  }

  function formatMan(amount) {
    var man = amount / 10000;
    return '約' + (Math.round(man * 10) / 10).toLocaleString('ja-JP') + '万円';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildPrCardHtml(recommendedSlotKey) {
    var link = Calc.resolveAffiliateLink(recommendedSlotKey, Config);
    var noteTaishoku = Calc.resolveAffiliateLink('official_note_taishoku', Config);
    var noteJikka = Calc.resolveAffiliateLink('official_note_jikka', Config);

    var prNotice = (Config && Config.prNotice) ? Config.prNotice : '※本ページにはプロモーション（PR）が含まれます';

    return (
      '<div class="pr-wrapper">' +
        '<p class="pr-notice">' + escapeHtml(prNotice) + '</p>' +
        '<div class="cta-card">' +
          '<span class="cta-badge">' + escapeHtml(link.label) + '</span>' +
          '<h3 class="cta-title">' + escapeHtml(link.title) + '</h3>' +
          '<p class="cta-desc">' + escapeHtml(link.description) + '</p>' +
          '<a class="cta-btn" href="' + escapeHtml(link.url) + '" target="_blank" rel="noopener noreferrer' + (link.is_pr ? ' sponsored' : '') + '">' +
            escapeHtml(link.ctaText) + ' →' +
          '</a>' +
          '<div class="secondary-links">' +
            '<a class="sub-link-btn" href="' + escapeHtml(noteTaishoku.url) + '" target="_blank" rel="noopener noreferrer">公式note「やさしい退職ガイド」</a>' +
            '<a class="sub-link-btn" href="' + escapeHtml(noteJikka.url) + '" target="_blank" rel="noopener noreferrer">姉妹note「実家じまいと相続」</a>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildActionsHtml(copyId) {
    return (
      '<div class="action-row">' +
        '<button type="button" class="action-btn js-copy-btn" data-copy-target="' + copyId + '">結果をコピー（メモ用）</button>' +
        '<button type="button" class="action-btn js-print-btn">結果を印刷・PDF保存</button>' +
      '</div>' +
      '<div class="copy-toast" id="toast-' + copyId + '" aria-live="polite"></div>' +
      '<div class="disclaimer-box" style="margin-top:12px;margin-bottom:0;">' +
        '※一般的な公的制度に基づく概算目安であり、自治体・健保組合・年度改定・個別条件により異なります。最終確認はハローワーク・年金事務所・自治体窓口等へご確認ください。' +
      '</div>'
    );
  }

  var latestCopyTexts = {
    unemployment: '',
    health: '',
    pension: ''
  };

  /* ================= タブ1：失業保険 ================= */
  function renderUnemployment() {
    var ageGroup = document.getElementById('u-age').value;
    var monthlySalary = Number(document.getElementById('u-salary').value);
    var insuredPeriod = document.getElementById('u-period').value;
    var reasonEl = document.querySelector('input[name="u-reason"]:checked');
    var reason = reasonEl ? reasonEl.value : 'voluntary';

    document.getElementById('u-salary-val').textContent = monthlySalary + '万円';

    var res = Calc.calcUnemployment({
      ageGroup: ageGroup,
      monthlySalary: monthlySalary,
      insuredPeriod: insuredPeriod,
      reason: reason
    }, Rates);

    var p = res.primary;
    var typeLabel = p.isLumpSum ? '高年齢求職者給付金（一時金）' : '基本手当（失業保険）';

    var compHtml = '';
    if (res.age65Comparison) {
      var c = res.age65Comparison;
      var maxVal = Math.max(c.before65.totalAmount, c.after65.totalAmount, 1);
      var pctBefore = Math.round((c.before65.totalAmount / maxVal) * 100);
      var pctAfter = Math.round((c.after65.totalAmount / maxVal) * 100);
      var absDiff = Math.abs(c.difference);

      compHtml =
        '<div class="highlight-box">' +
          '<h3 class="highlight-title">【目玉比較】退職日1日の違いで「' + formatYen(absDiff) + '」の差！</h3>' +
          '<p style="margin:0 0 10px;font-size:0.93rem;">同じ月収・加入期間でも、<strong>65歳誕生日の前々日退職（' + c.before65.days + '日分）</strong>と<strong>65歳以降退職（一時金' + c.after65.days + '日分）</strong>では受給総額が大きく変わります。</p>' +
          '<div class="bar-group">' +
            '<div class="bar-item">' +
              '<div class="bar-label-row"><span>65歳誕生日の前々日退職（' + c.before65.days + '日分）</span><span>' + formatYen(c.before65.totalAmount) + '</span></div>' +
              '<div class="bar-track"><div class="bar-fill" style="width:' + pctBefore + '%"></div></div>' +
            '</div>' +
            '<div class="bar-item">' +
              '<div class="bar-label-row"><span>65歳到達日以降退職（一時金 ' + c.after65.days + '日分）</span><span>' + formatYen(c.after65.totalAmount) + '</span></div>' +
              '<div class="bar-track"><div class="bar-fill accent" style="width:' + pctAfter + '%"></div></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    var ineligibleHtml = !p.eligible
      ? '<div class="highlight-box danger"><h3 class="highlight-title">加入期間1年未満の自己都合退職は原則受給対象外です</h3><p style="margin:0;font-size:0.92rem;">自己都合の場合、原則として退職前2年間に通算12ヶ月以上の加入が必要です（特定受給・特定理由の場合は6ヶ月以上）。</p></div>'
      : '';

    var html =
      '<div class="result-header">' +
        '<span class="result-badge">' + typeLabel + '</span>' +
        '<span style="font-size:0.85rem;color:#475569;">' + Rates.fiscalYearLabel + '</span>' +
      '</div>' +
      '<div class="result-main-amount">' + formatYen(p.totalAmount) + ' <span class="unit">（' + formatMan(p.totalAmount) + '）</span></div>' +
      '<div class="result-subgrid">' +
        '<div class="stat-box"><div class="stat-label">基本手当日額（目安）</div><div class="stat-val">' + formatYen(p.dailyBenefit) + '</div></div>' +
        '<div class="stat-box"><div class="stat-label">所定給付日数</div><div class="stat-val">' + p.days + '日分</div></div>' +
        '<div class="stat-box"><div class="stat-label">目安給付率</div><div class="stat-val">' + Math.round(p.benefitRate * 100) + '%</div></div>' +
      '</div>' +
      ineligibleHtml +
      compHtml +
      buildActionsHtml('unemployment') +
      buildPrCardHtml(res.recommendedSlot);

    document.getElementById('u-result').innerHTML = html;

    latestCopyTexts.unemployment =
      '【失業保険 概算結果（やさしい退職ガイド）】\n' +
      '・区分：' + typeLabel + '\n' +
      '・受給総額目安：' + formatYen(p.totalAmount) + '（日額 ' + formatYen(p.dailyBenefit) + ' × ' + p.days + '日）\n' +
      (res.age65Comparison ? '・65歳前々日 vs 65歳以降 差額：' + formatYen(Math.abs(res.age65Comparison.difference)) + '\n' : '') +
      '※2026年度目安の概算です。最終確認はハローワークへ。';
  }

  /* ================= タブ2：健康保険 ================= */
  function renderHealth() {
    var monthlySalary = Number(document.getElementById('h-monthly').value);
    var prevAnnualIncome = Number(document.getElementById('h-annual').value);
    var dependents = Number(document.getElementById('h-dependents').value);
    var ageGroup = document.getElementById('h-age').value;
    var reasonEl = document.querySelector('input[name="h-reason"]:checked');
    var reason = reasonEl ? reasonEl.value : 'voluntary';

    document.getElementById('h-monthly-val').textContent = monthlySalary + '万円';
    document.getElementById('h-annual-val').textContent = prevAnnualIncome + '万円';

    var res = Calc.calcHealthInsurance({
      monthlySalary: monthlySalary,
      prevAnnualIncome: prevAnnualIncome,
      dependents: dependents,
      ageGroup: ageGroup,
      reason: reason
    }, Rates);

    var maxAnnual = Math.max(res.ninke.annual, res.kokuho.annual, 1);
    var pctNinke = Math.round((res.ninke.annual / maxAnnual) * 100);
    var pctKokuho = Math.round((res.kokuho.annual / maxAnnual) * 100);

    var winnerText = res.cheaper === 'ninke'
      ? '1年目は「任意継続」が年間 ' + formatYen(res.difference) + ' お得！'
      : (res.cheaper === 'kokuho'
        ? '1年目は「国民健康保険」が年間 ' + formatYen(res.difference) + ' お得！'
        : '1年目は「ほぼ同額」です');

    var html =
      '<div class="result-header">' +
        '<span class="result-badge">1年目の年間保険料比較</span>' +
        '<span style="font-size:0.85rem;color:#475569;">加入人数 ' + res.kokuho.members + '人</span>' +
      '</div>' +
      '<div class="result-main-amount" style="font-size:1.55rem;">' + winnerText + '</div>' +
      '<div class="bar-group">' +
        '<div class="bar-item">' +
          '<div class="bar-label-row"><span>任意継続（年額 / 月額目安）</span><span>' + formatYen(res.ninke.annual) + '（月 ' + formatYen(res.ninke.monthly) + '）</span></div>' +
          '<div class="bar-track"><div class="bar-fill ' + (res.cheaper === 'ninke' ? '' : 'muted') + '" style="width:' + pctNinke + '%"></div></div>' +
        '</div>' +
        '<div class="bar-item">' +
          '<div class="bar-label-row"><span>国民健康保険（年額 / 月額目安）</span><span>' + formatYen(res.kokuho.annual) + '（月 ' + formatYen(res.kokuho.monthly) + '）</span></div>' +
          '<div class="bar-track"><div class="bar-fill ' + (res.cheaper === 'kokuho' ? 'accent' : 'muted') + '" style="width:' + pctKokuho + '%"></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="highlight-box safe">' +
        '<h3 class="highlight-title">2年目の逆転ポイント・手続きアドバイス</h3>' +
        '<p style="margin:0;font-size:0.93rem;">' + escapeHtml(res.secondYearTip) + '</p>' +
      '</div>' +
      buildActionsHtml('health') +
      buildPrCardHtml(res.recommendedSlot);

    document.getElementById('h-result').innerHTML = html;

    latestCopyTexts.health =
      '【健康保険 1年目比較（やさしい退職ガイド）】\n' +
      '・判定：' + winnerText + '\n' +
      '・任意継続 年額目安：' + formatYen(res.ninke.annual) + '（月 ' + formatYen(res.ninke.monthly) + '）\n' +
      '・国民健康保険 年額目安：' + formatYen(res.kokuho.annual) + '（月 ' + formatYen(res.kokuho.monthly) + '）\n' +
      '※全国標準モデル目安です。最終確認はお住まいの自治体・健保組合へ。';
  }

  /* ================= タブ3：年金繰下げ×加給年金 ================= */
  function renderPension() {
    var koseiEl = document.querySelector('input[name="p-kosei"]:checked');
    var koseiYears = koseiEl ? koseiEl.value : '20plus';
    var startAge = Number(document.getElementById('p-start-age').value);
    var spouseEl = document.querySelector('input[name="p-spouse"]:checked');
    var hasSpouse = spouseEl ? (spouseEl.value === 'yes') : true;
    var spouseAgeDiff = Number(document.getElementById('p-age-diff').value);
    var spouseKoseiEl = document.querySelector('input[name="p-spouse-kosei"]:checked');
    var spouseKoseiUnder20 = spouseKoseiEl ? (spouseKoseiEl.value === 'yes') : true;

    document.getElementById('p-start-age-val').textContent = startAge + '歳';
    document.getElementById('p-age-diff-val').textContent = spouseAgeDiff + '歳年下';
    document.getElementById('p-spouse-details').style.display = hasSpouse ? 'block' : 'none';

    var res = Calc.calcPensionKakyu({
      koseiYears: koseiYears,
      startAge: startAge,
      hasSpouse: hasSpouse,
      spouseAgeDiff: spouseAgeDiff,
      spouseKoseiUnder20: spouseKoseiUnder20
    }, Rates);

    var boxClass = res.riskLevel === 'danger' ? 'danger' : (res.riskLevel === 'warning' ? '' : 'safe');

    var html =
      '<div class="result-header">' +
        '<span class="result-badge">繰下げ × 加給年金リスク診断</span>' +
        '<span style="font-size:0.85rem;color:#475569;">繰下げ増額率 ＋' + res.increasePercent + '%</span>' +
      '</div>' +
      '<div class="result-main-amount" style="color:' + (res.lostAmount > 0 ? '#B91C1C' : '#14532D') + ';">' +
        (res.lostAmount > 0 ? '失う加給年金：' + formatYen(res.lostAmount) : 'もらい損ね：0円') +
      '</div>' +
      '<div class="result-subgrid">' +
        '<div class="stat-box"><div class="stat-label">もらい損ね年数</div><div class="stat-val">' + res.lostYears + '年分</div></div>' +
        '<div class="stat-box"><div class="stat-label">繰下げ増額率</div><div class="stat-val">＋' + res.increasePercent + '%</div></div>' +
        '<div class="stat-box"><div class="stat-label">加給年金 年額目安</div><div class="stat-val">' + formatYen(res.kakyuAnnual) + '</div></div>' +
      '</div>' +
      '<div class="highlight-box ' + boxClass + '">' +
        '<h3 class="highlight-title">' + escapeHtml(res.riskLabel) + '</h3>' +
        '<p style="margin:0;font-size:0.93rem;">' + escapeHtml(res.advice) + '</p>' +
      '</div>' +
      buildActionsHtml('pension') +
      buildPrCardHtml(res.recommendedSlot);

    document.getElementById('p-result').innerHTML = html;

    latestCopyTexts.pension =
      '【年金繰下げ×加給年金 診断結果（やさしい退職ガイド）】\n' +
      '・判定：' + res.riskLabel + '\n' +
      '・失う加給年金目安：' + formatYen(res.lostAmount) + '（' + res.lostYears + '年分）\n' +
      '・繰下げ増額率（' + startAge + '歳開始）：＋' + res.increasePercent + '%\n' +
      '※2026年度目安の概算です。最終確認は年金事務所へ。';
  }

  /* ================= イベント設定 ================= */
  function bindEvents() {
    // タブ切り替え
    var tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-tab');
        tabButtons.forEach(function (b) {
          var isActive = b === btn;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        document.querySelectorAll('.tab-panel').forEach(function (panel) {
          panel.classList.toggle('active', panel.id === 'panel-' + target);
        });
      });
    });

    // 増減ボタン（ステッパー）
    document.querySelectorAll('.step-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-target');
        var step = Number(btn.getAttribute('data-step'));
        var input = document.getElementById(targetId);
        if (!input) return;
        var next = Number(input.value) + step;
        var min = Number(input.min);
        var max = Number(input.max);
        input.value = String(Math.max(min, Math.min(max, next)));
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    // 入力変更監視
    ['u-age', 'u-salary', 'u-period'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', renderUnemployment);
      document.getElementById(id).addEventListener('change', renderUnemployment);
    });
    document.querySelectorAll('input[name="u-reason"]').forEach(function (el) {
      el.addEventListener('change', renderUnemployment);
    });

    ['h-monthly', 'h-annual', 'h-dependents', 'h-age'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', renderHealth);
      document.getElementById(id).addEventListener('change', renderHealth);
    });
    document.querySelectorAll('input[name="h-reason"]').forEach(function (el) {
      el.addEventListener('change', renderHealth);
    });

    ['p-start-age', 'p-age-diff'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', renderPension);
      document.getElementById(id).addEventListener('change', renderPension);
    });
    document.querySelectorAll('input[name="p-kosei"], input[name="p-spouse"], input[name="p-spouse-kosei"]').forEach(function (el) {
      el.addEventListener('change', renderPension);
    });

    // コピー・印刷ボタン（イベント委譲）
    document.addEventListener('click', function (e) {
      var copyBtn = e.target.closest('.js-copy-btn');
      if (copyBtn) {
        var key = copyBtn.getAttribute('data-copy-target');
        var text = latestCopyTexts[key] || '';
        var toast = document.getElementById('toast-' + key);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            if (toast) toast.textContent = 'コピーしました！メモやLINEに貼り付けて保存できます。';
          }).catch(function () {
            if (toast) toast.textContent = 'コピーに失敗しました。印刷ボタンをご利用ください。';
          });
        } else if (toast) {
          toast.textContent = 'このブラウザでは自動コピー非対応です。印刷ボタンをご利用ください。';
        }
        return;
      }

      if (e.target.closest('.js-print-btn')) {
        window.print();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    renderUnemployment();
    renderHealth();
    renderPension();
  });
})();
