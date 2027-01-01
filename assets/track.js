window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'AW-18290344841');

      // ===== 追蹤與營業時間設定（規則：01_Docs_策略企劃/13_追蹤與落地頁規則.md）=====
      const JX_CONFIG = {
        // 營業時間唯一定義處。週五店休與國定假日店休見下方 fridayClosed、holidays；2027 年 3 月起未定，定案後要改這裡。openDays: 0=日 … 6=六
        hours: { open: '14:00', close: '22:00', lastBooking: '21:00', openDays: [1, 2, 3, 4] },
        // 店休日唯一定義處（要跟 LINE 機器人 line_server.js 的 FRIDAY_CLOSED_*、HOLIDAY_CLOSURES 一致）
        fridayClosed: { from: '2026-11-01', until: '2027-02-28' },
        holidays: {
          '2027-01-01': '元旦', '2027-02-04': '春節連假', '2027-02-05': '春節連假', '2027-02-06': '春節連假',
          '2027-02-07': '春節連假', '2027-02-08': '春節連假', '2027-02-09': '春節連假', '2027-02-10': '春節連假'
        },
        // Google Ads 轉換（官網_預約完成 / 官網_LINE點擊 / 官網_電話點擊）
        conv: {
          booking_complete: { send_to: 'AW-18290344841/i-G1CP6e_LYdEImHwpFE', value: 600 },
          line_click:       { send_to: 'AW-18290344841/u5HBCIGf_LYdEImHwpFE', value: 100 },
          phone_click:      { send_to: 'AW-18290344841/ZlD8CISf_LYdEImHwpFE', value: 100 }
        },
        // 第三方工具：ID 為空就不載入任何腳本（ID 由 Raymond 提供後才填）
        clarityId: 'zdjbmlbjca',   // Microsoft Clarity「江夏板橋館 落地頁」（2026-11-14 建立）
        metaPixelId: '807209556150747',   // Meta 像素「Lai Guan-Ru new 的像素」（商家組合：小白行銷人；2026-11-14 啟用）
        metaPixelId2: '1961558765011341'   // 第二組 Meta 像素（總監；2026-12-22 加在舊官網，2027-01-01 補到新官網）。要停用就清空
      };

      // UTM：進站時存入 sessionStorage，隨每個事件送出
      const JX_UTM = (function () {
        try {
          const p = new URLSearchParams(location.search);
          const saved = JSON.parse(sessionStorage.getItem('jx_utm') || '{}');
          ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) {
            const v = p.get(k); if (v) saved[k] = String(v).slice(0, 80);
          });
          sessionStorage.setItem('jx_utm', JSON.stringify(saved));
          return saved;
        } catch (e) { return {}; }
      })();

      // 統一事件函式：type = line_click | phone_click | booking_complete；不得放個人資料
      const JX_LOCATIONS = { header: 1, hero: 1, pricing: 1, location: 1, floating: 1, booking_modal: 1, booking_success: 1, footer: 1, blog: 1 };
      function jxTrack(type, location) {
        const loc = JX_LOCATIONS[location] ? location : 'other';
        try {
          const c = JX_CONFIG.conv[type];
          if (c && typeof gtag === 'function') {
            gtag('event', 'conversion', { send_to: c.send_to, value: c.value, currency: 'TWD', transport_type: 'beacon' });
            gtag('event', type, Object.assign({ cta_location: loc, page: 'blog', transport_type: 'beacon' }, JX_UTM));
          }
          // Meta 用標準事件（可當廣告優化目標）：LINE／電話＝Contact，預約完成＝Schedule；content_name 區分是哪一種
          if (window.fbq && JX_CONFIG.metaPixelId) {
            fbq('track', type === 'booking_complete' ? 'Schedule' : 'Contact', { content_name: type, cta_location: loc });
          }
        } catch (e) { /* 追蹤失敗絕不可影響跳轉 */ }
      }

      // 相容既有按鈕的呼叫方式：trackConversion(名稱, 網址, 是否外開)
      const JX_LEGACY_LOC = {
        'Header Dial': 'header', 'Header LINE': 'header', 'Hero LINE CTA': 'hero', 'Hero Call CTA': 'hero',
        'Pricing Flagship LINE': 'pricing', 'Pricing LINE': 'pricing', 'Booking Modal LINE': 'booking_modal', 'Location Phone Call': 'location',
        'Floating Call': 'floating', 'Floating LINE CTA': 'floating', '官網線上預約完成': 'booking_success'
      };
      function trackConversion(actionName, targetUrl, isExternal) {
        const loc = JX_LEGACY_LOC[actionName] || 'other';
        const type = !targetUrl ? 'booking_complete' : (String(targetUrl).indexOf('tel:') === 0 ? 'phone_click' : 'line_click');
        jxTrack(type, loc);
        if (targetUrl) {
          if (isExternal) { window.open(targetUrl, '_blank', 'noopener,noreferrer'); }
          else { window.location.href = targetUrl; }
        }
      }

      // 店休原因：dStr = 'YYYY-MM-DD'；回傳 null 表示有營業
      function jxClosedReason(dStr) {
        const d = new Date(dStr + 'T00:00:00').getDay(), F = JX_CONFIG.fridayClosed;
        if (JX_CONFIG.holidays[dStr]) return { type: 'holiday', text: JX_CONFIG.holidays[dStr] + '店休' };
        if (d === 5 && dStr >= F.from && dStr <= F.until) return { type: 'friday', text: '每週五店休｜賴師傅回總部支援' };
        if (d === 0 || d === 6) return { type: 'weekend', text: '週末公休' };
        return null;
      }
      function jxDateStr(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }

      // 動態營業狀態（以台北時間判斷；文字由 JX_CONFIG.hours 產生）
      function jxOpenStatus(now) {
        const t = new Date((now || new Date()).toLocaleString('en-US', { timeZone: 'Asia/Taipei' }));
        const d = t.getDay(), mins = t.getHours() * 60 + t.getMinutes();
        const hm = function (s) { const a = s.split(':'); return +a[0] * 60 + +a[1]; };
        const H = JX_CONFIG.hours, reason = jxClosedReason(jxDateStr(t));
        const isOpenDay = !reason && H.openDays.indexOf(d) >= 0;
        if (isOpenDay && mins >= hm(H.open) && mins < hm(H.close)) return { open: true, text: '營業中｜今日營業至 ' + H.close };
        if (isOpenDay && mins < hm(H.open)) return { open: false, text: '今日 ' + H.open + ' 開始營業｜預約優先制' };
        // 找下一個營業日（跳過週五、週末、國定假日店休）
        const n = new Date(t.getFullYear(), t.getMonth(), t.getDate());
        let gap = 0;
        do { n.setDate(n.getDate() + 1); gap++; } while (gap < 30 && (jxClosedReason(jxDateStr(n)) || H.openDays.indexOf(n.getDay()) < 0));
        const nextText = gap === 1 ? '明天 ' + H.open + ' 營業'
          : '下次營業：' + (gap > 6 ? (n.getMonth() + 1) + '/' + n.getDate() + '（' + '日一二三四五六'[n.getDay()] + '）' : '週' + '日一二三四五六'[n.getDay()]) + ' ' + H.open;
        if (reason && reason.type === 'holiday') return { open: false, text: reason.text + '｜' + nextText };
        if (d === 5) return { open: false, text: '週五師傅回總部支援｜' + nextText };
        if (d === 6 || d === 0) return { open: false, text: '週末公休｜' + nextText };
        return { open: false, text: '今日營業已結束｜' + nextText };
      }
      function jxRenderStatus() {
        const s = jxOpenStatus();
        const nm = ['日', '一', '二', '三', '四', '五', '六'], H = JX_CONFIG.hours, ds = H.openDays;
        const hoursText = '週' + nm[ds[0]] + '至週' + nm[ds[ds.length - 1]] + ' ' + H.open + '–' + H.close + '（最後預約 ' + H.lastBooking + '）｜週五師傅回總部支援、週末公休';
        document.querySelectorAll('[data-jx-hours]').forEach(function (el) { el.textContent = hoursText; });
        document.querySelectorAll('[data-jx-status]').forEach(function (el) { el.textContent = s.text; });
        document.querySelectorAll('[data-jx-dot]').forEach(function (el) {
          el.classList.toggle('bg-emerald-500', s.open); el.classList.toggle('bg-slate-300', !s.open);
        });
      }
      document.addEventListener('DOMContentLoaded', function () { jxRenderStatus(); setInterval(jxRenderStatus, 60000); });

      // 第三方工具（ID 為空不載入）
      if (JX_CONFIG.clarityId) {
        (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
          t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
          y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', JX_CONFIG.clarityId);
      }
      if (JX_CONFIG.metaPixelId) {
        !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
          if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
          t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }
        (window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', JX_CONFIG.metaPixelId); if (JX_CONFIG.metaPixelId2) fbq('init', JX_CONFIG.metaPixelId2); fbq('track', 'PageView');
      }
    