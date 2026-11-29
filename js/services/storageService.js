(function () {
  'use strict';

  angular.module('patolaApp').factory('StorageService', function () {
    var PREFIX = 'patolahaat_v1_';

    return {
      get: function (key, fallback) {
        try {
          var raw = window.localStorage.getItem(PREFIX + key);
          if (raw === null || raw === undefined) return fallback;
          return JSON.parse(raw);
        } catch (e) {
          return fallback;
        }
      },
      set: function (key, value) {
        try {
          window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
          return true;
        } catch (e) {
          return false;
        }
      },
      remove: function (key) {
        try {
          window.localStorage.removeItem(PREFIX + key);
        } catch (e) { /* ignore */ }
      },
      clearAll: function () {
        try {
          var keys = [];
          for (var i = 0; i < window.localStorage.length; i++) {
            var k = window.localStorage.key(i);
            if (k && k.indexOf(PREFIX) === 0) keys.push(k);
          }
          keys.forEach(function (k) { window.localStorage.removeItem(k); });
        } catch (e) { /* ignore */ }
      }
    };
  });
})();
