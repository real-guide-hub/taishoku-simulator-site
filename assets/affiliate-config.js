(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AffiliateConfig = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * アフィリエイト・導線リンク一元管理ファイル
   * ------------------------------------------------------------
   * URLを差し替える手順:
   * 1. 下記の url に ASP の発行URL（https://...）を貼り付ける
   * 2. is_active を true に変更する
   * 3. ./deploy.sh "Update affiliate URLs" を実行する
   * ※ is_active が false または url が空の場合は、自動的に公式noteへ安全フォールバックされます。
   */
  return {
    prNotice: '※本ページにはプロモーション（PR）が含まれます',
    fallbackSlot: 'official_note_taishoku',
    slots: {
      insurance_fp: {
        id: 'insurance_fp',
        label: '無料相談（PR）',
        title: '退職後の保険・年金・家計をFPに無料相談する',
        description: '国保・任意継続の切り替えや加給年金・繰下げ戦略など、あなたの世帯条件に合わせた最適解をプロに無料で確認できます。',
        ctaText: '保険・家計の無料相談をチェック',
        url: 'https://px.a8.net/svt/ejp?a8mat=4BJ32B+201GZ6+4GN2+1NJK7M',
        is_active: true,
        is_pr: true
      },
      taishoku_agency: {
        id: 'taishoku_agency',
        label: '無料相談（PR）',
        title: '退職手続き・円満退職の無料相談を活用する',
        description: '「言い出しづらい」「退職日や有給消化で損したくない」方は、退職サポートの無料相談で段取りを確認しておくと安心です。',
        ctaText: '退職サポートの無料相談を見る',
        url: '',
        is_active: false,
        is_pr: true
      },
      official_note_taishoku: {
        id: 'official_note_taishoku',
        label: '公式ガイド',
        title: '公式note「やさしい退職ガイド」で手続きチェックリストを見る',
        description: '失業保険・健康保険・年金の「損しない手続き順番」を図解とチェックリストでわかりやすく解説しています。',
        ctaText: '公式note「やさしい退職ガイド」を読む',
        url: 'https://note.com/yasashii_taishok',
        is_active: true,
        is_pr: false
      },
      official_note_jikka: {
        id: 'official_note_jikka',
        label: '姉妹ガイド',
        title: '公式note「やさしい実家じまいと相続の手続き」も見る',
        description: '退職前後に向き合うことが多い親の介護・実家じまい・相続のお金の整理をやさしく解説しています。',
        ctaText: '「実家じまいと相続」公式noteを見る',
        url: 'https://note.com/yasashii_jikka',
        is_active: true,
        is_pr: false
      }
    }
  };
}));
