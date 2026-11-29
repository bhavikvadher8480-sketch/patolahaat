(function () {
  'use strict';

  angular.module('patolaApp').factory('OrderService', ['DataService', 'CartService', 'CommissionService', function (DataService, CartService, CommissionService) {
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

    function placeDemoOrder(payload) {
      var cartItems = CartService.getItems();
      if (!cartItems.length) return null;

      var summary = CartService.getSummary();
      var rate = CommissionService.getRate();
      var orders = getAll();
      var products = DataService.get('products', []);

      // Group or create order using primary sellerId of first item (and list all items)
      var primarySellerId = cartItems[0].sellerId;
      var commissionAmount = Math.round((summary.total * rate) / 100);
      var newOrder = {
        id: 'ORD-' + Math.floor(26200 + Math.random() * 7000),
        customerId: payload.customerId || 'cust-1',
        customerName: payload.address.fullName,
        sellerId: primarySellerId,
        items: angular.copy(cartItems),
        subtotal: summary.subtotal,
        discount: summary.discount,
        shipping: summary.shipping,
        couponCode: summary.coupon ? summary.coupon.code : '',
        total: summary.total,
        commissionRate: rate,
        commissionAmount: commissionAmount,
        sellerNet: summary.total - commissionAmount,
        status: 'New',
        createdAt: new Date().toISOString().slice(0, 10),
        paymentMethod: payload.paymentMethod || 'Simulated UPI',
        paymentStatus: 'Paid (Simulated)',
        shippingAddress: angular.copy(payload.address)
      };

      // Decrement product stock
      cartItems.forEach(function (item) {
        for (var i = 0; i < products.length; i++) {
          if (products[i].id === item.productId) {
            products[i].stock = Math.max(0, (products[i].stock || 1) - item.quantity);
          }
        }
      });

      orders.unshift(newOrder);
      DataService.set('products', products);
      DataService.set('orders', orders);
      DataService.set('lastOrder', newOrder);
      CartService.clearCart();
      return newOrder;
    }

    function getLastOrder() {
      return DataService.get('lastOrder', null);
    }

    return {
      getAll: getAll,
      getById: getById,
      getByCustomer: getByCustomer,
      getBySeller: getBySeller,
      updateStatus: updateStatus,
      placeDemoOrder: placeDemoOrder,
      getLastOrder: getLastOrder
    };
  }]);
})();
