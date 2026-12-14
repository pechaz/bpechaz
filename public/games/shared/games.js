/* Tiny shared runtime for the arcade games: language, digits, best scores, and a score bridge to the site.
 * No network, no accounts. Everything stays in this browser (localStorage).
 *
 *   const G = PipGames.init({ game: 'runner', strings: { en: {...}, fa: {...} } });
 *   G.t('key', {n: 3})   G.fmt(1234)   G.best()   G.setBest(v)   G.post('score', {value})
 */
(function (root) {
  'use strict';

  var PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

  function init(config) {
    var params = new URLSearchParams(location.search);
    var lang = params.get('lang') === 'fa' ? 'fa' : 'en';
    var dict = (config.strings && config.strings[lang]) || {};
    var fallback = (config.strings && config.strings.en) || {};
    var embedded = false;
    try {
      embedded = window.parent !== window;
    } catch (e) {
      embedded = true;
    }

    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'fa' ? 'rtl' : 'ltr';
    html.classList.add('lang-' + lang);
    if (embedded) html.classList.add('is-embedded');

    function t(key, vars) {
      var s = dict[key];
      if (s === undefined) s = fallback[key];
      if (s === undefined) return key;
      if (vars) {
        s = s.replace(/\{(\w+)\}/g, function (_, k) {
          return vars[k] === undefined ? '' : vars[k];
        });
      }
      return s;
    }

    function fmt(value) {
      var s = typeof value === 'number' ? Math.round(value).toLocaleString('en-US') : String(value);
      if (lang !== 'fa') return s;
      return s.replace(/\d/g, function (d) {
        return PERSIAN[Number(d)];
      }).replace(/,/g, '٬');
    }

    var key = 'pip-games:best:' + config.game;
    function best() {
      try {
        return Number(localStorage.getItem(key)) || 0;
      } catch (e) {
        return 0;
      }
    }
    function setBest(value) {
      var prev = best();
      if (value <= prev) return false;
      try {
        localStorage.setItem(key, String(value));
      } catch (e) {
        /* private mode: the score simply is not remembered */
      }
      return true;
    }

    function post(type, payload) {
      if (!embedded) return;
      try {
        window.parent.postMessage(
          Object.assign({ source: 'pip-games', game: config.game, type: type }, payload || {}),
          location.origin
        );
      } catch (e) {
        /* the parent page is optional */
      }
    }

    /* Replace [data-i18n] text and [data-i18n-attr="attr:key"] attributes inside the page. */
    function apply(scope) {
      (scope || document).querySelectorAll('[data-i18n]').forEach(function (el) {
        el.textContent = t(el.getAttribute('data-i18n'));
      });
      (scope || document).querySelectorAll('[data-i18n-attr]').forEach(function (el) {
        el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
          var bits = pair.split(':');
          if (bits.length === 2) el.setAttribute(bits[0].trim(), t(bits[1].trim()));
        });
      });
      if (config.titleKey) document.title = t(config.titleKey);
    }

    var api = { lang: lang, rtl: lang === 'fa', embedded: embedded, t: t, fmt: fmt, best: best, setBest: setBest, post: post, apply: apply };
    root.PipGameRuntime = api;
    return api;
  }

  root.PipGames = { init: init };
})(window);
