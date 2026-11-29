(function () {
  'use strict';

  angular.module('patolaApp').factory('CommissionService', ['DataService', function (DataService) {
    function getRate() {
      var settings = DataService.getSettings();
      return Number(settings.commissionRate || 5);
    }

    function setRate(rate) {
      var num = Math.max(0, Math.min(30, Number(rate || 5)));
      var settings = DataService.getSettings();
      settings.commissionRate = num;
      DataService.saveSettings(settings);
      return num;
    }

    function getSellerEarnings(sellerId) {
      var orders = DataService.get('orders', []).filter(function (o) {
        return o.sellerId === sellerId && o.status !== 'Cancelled';
      });
      var totalSales = 0;
      var totalCommission = 0;
      var completedPayouts = 0;
      var pendingPayouts = 0;

      orders.forEach(function (o) {
        totalSales += o.total;
        totalCommission += o.commissionAmount;
        if (o.status === 'Delivered') completedPayouts += o.sellerNet;
        else pendingPayouts += o.sellerNet;
      });

      return {
        orderCount: orders.length,
        totalSales: totalSales,
        platformCommission: totalCommission,
        netEarnings: totalSales - totalCommission,
        completedPayouts: completedPayouts,
        pendingPayouts: pendingPayouts,
        commissionRate: getRate(),
        orders: orders
      };
    }

    function getPlatformSummary() {
      var orders = DataService.get('orders', []).filter(function (o) { return o.status !== 'Cancelled'; });
      var gmv = 0;
      var commission = 0;
      orders.forEach(function (o) {
        gmv += o.total;
        commission += o.commissionAmount;
      });
      return {
        gmv: gmv,
        commission: commission,
        sellerPayoutTotal: gmv - commission,
        commissionRate: getRate(),
        activeOrderCount: orders.length
      };
    }

    return {
      getRate: getRate,
      setRate: setRate,
      getSellerEarnings: getSellerEarnings,
      getPlatformSummary: getPlatformSummary
    };
  }]);
})();
