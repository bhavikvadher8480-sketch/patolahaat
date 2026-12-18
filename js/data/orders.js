(function () {
  'use strict';

  window.PATOLA_MOCK = window.PATOLA_MOCK || {};

  var statuses = ['Delivered', 'Shipped', 'Processing', 'Confirmed', 'New', 'Cancelled'];
  window.PATOLA_MOCK.orders = [];

  window.PATOLA_MOCK.orderStatuses = statuses;
})();
