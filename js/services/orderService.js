(function () {
  'use strict';

  angular.module('patolaApp').factory('OrderService', ['DataService', 'CartService', 'CommissionService', '$http', function (DataService, CartService, CommissionService, $http) {
    function getAll() {
      return DataService.get('orders', []);
    }

    function getById(id) {
      var list = getAll();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    }

    function getByCustomer(customerId) {
      return getAll().filter(function (o) { return o.customerId === customerId; });
    }

    function getBySeller(sellerId) {
      return getAll().filter(function (o) { return o.sellerId === sellerId; });
    }

    function updateStatus(orderId, newStatus) {
      var list = getAll();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === orderId) {
          list[i].status = newStatus;
          if (newStatus === 'Cancelled') list[i].paymentStatus = 'Refunded (Demo)';
          DataService.set('orders', list);
          return list[i];
        }
      }
      return null;
    }

    function placeOrder(payload) {
      var cartItems = CartService.getItems();
      if (!cartItems.length) return null;
      var summary = CartService.getSummary();
      return $http.post('/api/orders', {
        items: cartItems.map(function (item) {
          return { productId: item.productId, quantity: item.quantity };
        }),
        shippingAddress: angular.copy(payload.address),
        paymentMethod: payload.paymentMethod || 'Simulated UPI',
        couponCode: summary.coupon ? summary.coupon.code : ''
      }).then(function (response) {
        var orders = response.data.orders || [];
        if (!orders.length) throw new Error('The server did not return the created orders.');
        DataService.set('lastOrders', orders);
        DataService.set('lastOrder', orders[0]);
        CartService.clearCart();
        return orders;
      });
    }

    function getLastOrder() {
      return DataService.get('lastOrder', null);
    }

    function getLastOrders() {
      return DataService.get('lastOrders', []);
    }

    return {
      getAll: getAll,
      getById: getById,
      getByCustomer: getByCustomer,
      getBySeller: getBySeller,
      fetchAll: function () {
        return $http.get('/api/orders').then(function (response) { return response.data.orders; });
      },
      fetchById: function (id) {
        return $http.get('/api/orders/' + encodeURIComponent(id)).then(function (response) { return response.data.order; });
      },
      fetchCases: function (id) {
        return $http.get('/api/orders/' + encodeURIComponent(id) + '/cases').then(function (response) { return response.data.cases; });
      },
      openCase: function (id, supportCase) {
        return $http.post('/api/orders/' + encodeURIComponent(id) + '/cases', supportCase)
          .then(function (response) { return response.data.supportCase; });
      },
      resolveCase: function (orderId, caseId, resolutionNote) {
        return $http.patch('/api/orders/' + encodeURIComponent(orderId) + '/cases/' + encodeURIComponent(caseId), { resolutionNote: resolutionNote })
          .then(function (response) { return response.data.supportCase; });
      },
      fetchAudit: function (id) {
        return $http.get('/api/orders/' + encodeURIComponent(id) + '/audit').then(function (response) { return response.data.audit; });
      },
      createOrder: placeOrder,
      updateSellerStatus: function (id, status, reason) {
        return $http.patch('/api/orders/' + encodeURIComponent(id) + '/status', { status: status, reason: reason || '' })
          .then(function (response) { return response.data.order; });
      },
      shipOrder: function (id, shipping) {
        return $http.post('/api/orders/' + encodeURIComponent(id) + '/shipping', shipping)
          .then(function (response) { return response.data.order; });
      },
      addManualTrackingEvent: function (id, event) {
        return $http.post('/api/orders/' + encodeURIComponent(id) + '/tracking-events', event)
          .then(function (response) { return response.data.order; });
      },
      refreshTracking: function (id) {
        return $http.post('/api/orders/' + encodeURIComponent(id) + '/tracking/refresh')
          .then(function (response) { return response.data; });
      },
      correctAdminStatus: function (id, status, reason) {
        return $http.patch('/api/orders/' + encodeURIComponent(id) + '/admin-status', { status: status, reason: reason })
          .then(function (response) { return response.data.order; });
      },
      fetchAdminMonitoring: function () {
        return $http.get('/api/orders/admin/monitoring').then(function (response) { return response.data.orders; });
      },
      fetchNotifications: function () {
        return $http.get('/api/notifications').then(function (response) { return response.data.notifications; });
      },
      markNotificationRead: function (id) {
        return $http.post('/api/notifications/' + encodeURIComponent(id) + '/read');
      },
      getErrorMessage: function (error, fallback) {
        return error && error.data && error.data.error ? error.data.error : (fallback || 'Could not load order information.');
      },
      updateStatus: updateStatus,
      placeDemoOrder: placeOrder,
      getLastOrder: getLastOrder,
      getLastOrders: getLastOrders
    };
  }]);
})();
