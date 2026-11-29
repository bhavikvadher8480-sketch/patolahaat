(function () {
  'use strict';

  window.PatolaUtils = {
    formatINR: function (amount) {
      var num = Number(amount || 0);
      if (isNaN(num)) num = 0;
      return '₹' + Math.round(num).toLocaleString('en-IN');
    },
    slugify: function (text) {
      return String(text || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    },
    uid: function (prefix) {
      return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    },
    discountPercent: function (price, discountPrice) {
      if (!discountPrice || discountPrice >= price || price <= 0) return 0;
      return Math.round(((price - discountPrice) / price) * 100);
    }
  };
})();
