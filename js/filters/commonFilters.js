(function () {
  'use strict';

  angular.module('patolaApp')
    .filter('inr', function () {
      return function (amount) {
        return window.PatolaUtils.formatINR(amount);
      };
    })
    .filter('discountPct', function () {
      return function (product) {
        if (!product) return 0;
        return window.PatolaUtils.discountPercent(product.price, product.discountPrice);
      };
    })
    .filter('statusBadgeClass', function () {
      return function (status) {
        var s = String(status || '').toLowerCase();
        if (s === 'approved' || s === 'delivered' || s === 'active' || s === 'paid' || s === 'captured') return 'badge-success';
        if (s === 'pending' || s === 'new' || s === 'processing' || s === 'confirmed') return 'badge-warning';
        if (s === 'shipped') return 'badge-info';
        if (s === 'rejected' || s === 'cancelled' || s === 'suspended' || s === 'inactive') return 'badge-danger';
        return 'badge-neutral';
      };
    });
})();
