(function () {
  'use strict';

  angular.module('patolaApp').factory('DataService', ['StorageService', function (StorageService) {
    var DEFAULT_SETTINGS = {
      platformName: 'PatolaHaat',
      tagline: 'Connecting Tradition with the World.',
      commissionRate: 5,
      supportEmail: 'support@patolahaat.demo',
      supportPhone: '+91 79 4000 8820',
      announcementText: 'Discover the timeless beauty of Patola – Explore collections from independent sellers.',
      freeShippingThreshold: 15000,
      standardShippingFee: 250,
      autoApproveSellers: false,
      autoApproveProducts: false
    };

    var DEFAULT_FEATURED_IDS = ['prod-1', 'prod-2', 'prod-3', 'prod-4', 'prod-5', 'prod-6'];

    function clone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function seedIfNeeded(force) {
      var seeded = StorageService.get('seeded', false);
      if (seeded && !force) return;

      var mock = window.PATOLA_MOCK || {};
      StorageService.set('categories', clone(mock.categories || []));
      StorageService.set('sellers', clone(mock.sellers || []));
      StorageService.set('products', clone(mock.products || []));
      StorageService.set('customers', clone(mock.customers || []));
      StorageService.set('orders', clone(mock.orders || []));
      StorageService.set('reviews', clone(mock.reviews || []));
      StorageService.set('coupons', clone(mock.coupons || []));
      StorageService.set('settings', clone(DEFAULT_SETTINGS));
      StorageService.set('featuredIds', clone(DEFAULT_FEATURED_IDS));
      StorageService.set('cart', []);
      StorageService.set('wishlist', ['prod-1', 'prod-4']);
      StorageService.set('appliedCoupon', null);
      StorageService.set('lastOrder', null);
      StorageService.set('newsletterSubscribers', []);
      StorageService.set('contactMessages', []);
      StorageService.set('sellerPromotions', [
        { id: 'promo-1', sellerId: 'seller-1', title: 'Festive Patan Heritage Showcase', discountLabel: '10% Off Featured', productId: 'prod-1', active: true, views: 420 }
      ]);
      StorageService.set('seeded', true);
    }

    seedIfNeeded(false);

    return {
      ensureSeeded: function () { seedIfNeeded(false); },
      resetDemoData: function () {
        StorageService.clearAll();
        seedIfNeeded(true);
      },
      get: function (key, fallback) {
        return StorageService.get(key, fallback);
      },
      set: function (key, val) {
        return StorageService.set(key, val);
      },
      getSettings: function () {
        return StorageService.get('settings', clone(DEFAULT_SETTINGS));
      },
      saveSettings: function (settings) {
        return StorageService.set('settings', settings);
      }
    };
  }]);
})();
