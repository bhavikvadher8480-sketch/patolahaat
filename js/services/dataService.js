(function () {
  'use strict';

  angular.module('patolaApp').factory('DataService', ['StorageService', function (StorageService) {
    var DEFAULT_SETTINGS = {
      platformName: 'PatolaHaat',
      tagline: 'Connecting Tradition with the World.',
      commissionRate: 5,
      supportEmail: 'support@patolahaat.demo',
      supportPhone: '+91 79 4000 8820',
      announcementText: 'Complimentary Insured Shipping Across India Above ₹15,000 · Direct from Gujarat Master Looms',
      freeShippingThreshold: 15000,
      standardShippingFee: 250,
      autoApproveSellers: false,
      autoApproveProducts: false
    };

    var DEFAULT_FEATURED_IDS = ['prod-1', 'prod-2', 'prod-3', 'prod-4', 'prod-5', 'prod-6', 'prod-11', 'prod-13'];

    function clone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function upgradeImagePath(path) {
      if (!path || typeof path !== 'string') return path;
      return path.replace(/^(assets\/images\/(?:categories\/cat|products\/prod|products\/detail|sellers\/seller|craft-|hero-)[^.]*)\.svg$/i, '$1.webp');
    }

    function syncCategoryCatalog(mock) {
      function isUnverifiedDemoOrder(order) {
        var paymentDetails = String(order.paymentMethod || '') + ' ' + String(order.paymentStatus || '');
        return /simulated|cash\s+on\s+delivery/i.test(paymentDetails);
      }

      var orders = StorageService.get('orders', []);
      var verifiedOrders = orders.filter(function (order) { return !isUnverifiedDemoOrder(order); });
      if (verifiedOrders.length !== orders.length) StorageService.set('orders', verifiedOrders);

      var lastOrders = StorageService.get('lastOrders', []);
      var verifiedLastOrders = lastOrders.filter(function (order) { return !isUnverifiedDemoOrder(order); });
      if (verifiedLastOrders.length !== lastOrders.length) StorageService.set('lastOrders', verifiedLastOrders);

      var lastOrder = StorageService.get('lastOrder', null);
      if (lastOrder && isUnverifiedDemoOrder(lastOrder)) StorageService.set('lastOrder', null);

      var categories = clone(mock.categories || []);
      var categoryBySlug = {};
      var legacyCategoryMap = {
        'patan-patola': 'double-ikat-patola',
        'double-ikat': 'double-ikat-patola',
        'rajkot-patola': 'rajkot-single-ikat-patola',
        'single-ikat': 'rajkot-single-ikat-patola',
        'silk-sarees': 'traditional-patola-sarees',
        'traditional-textiles': 'traditional-patola-sarees',
        'dupattas': 'fancy-patola-sarees',
        'dress-materials': 'fancy-patola-sarees'
      };
      categories.forEach(function (category) {
        category.image = upgradeImagePath(category.image);
        categoryBySlug[category.slug] = category;
      });

      var mockProductsById = {};
      (mock.products || []).forEach(function (mp) {
        mockProductsById[mp.id] = mp;
      });

      var products = StorageService.get('products', clone(mock.products || []));
      var existingById = {};
      products.forEach(function (product) {
        existingById[product.id] = product;
        product.image = upgradeImagePath(product.image);
        if (Array.isArray(product.images)) {
          product.images = product.images.map(upgradeImagePath);
        }

        if (product.isLookCompanion) {
          product.categorySlug = 'look-companions';
          product.categoryName = 'Atelier Styling Companions';
          return;
        }

        // Upgrade legacy seeded items that still carry old categories/descriptions
        var mockMatch = mockProductsById[product.id];
        if (mockMatch && mockMatch.color && !product.color) {
          product.color = mockMatch.color;
        }
        if (mockMatch && (product.categorySlug === 'dress-materials' || product.categorySlug === 'dupattas' || product.categorySlug === 'traditional-textiles')) {
          product.name = mockMatch.name;
          product.categorySlug = mockMatch.categorySlug;
          product.categoryName = mockMatch.categoryName;
          product.weavingType = mockMatch.weavingType;
          product.fabric = mockMatch.fabric;
          product.description = mockMatch.description;
          product.sareeLength = mockMatch.sareeLength;
          product.blousePiece = mockMatch.blousePiece;
        }

        var weave = String(product.weavingType || '').toLowerCase();
        var categorySlug = categoryBySlug[product.categorySlug] ? product.categorySlug : legacyCategoryMap[product.categorySlug];
        if (weave.indexOf('semi') !== -1) categorySlug = 'semi-ikat-patola';
        else if (weave.indexOf('twill') !== -1) categorySlug = 'twill-ikat-sarees';
        if (!categoryBySlug[categorySlug]) categorySlug = 'fancy-patola-sarees';
        product.categorySlug = categorySlug;
        product.categoryName = categoryBySlug[categorySlug].name;
      });

      // Ensure look companions exist in existing browser storage without resetting user data
      (mock.products || []).forEach(function (mp) {
        if (mp.isLookCompanion && !existingById[mp.id]) {
          products.push(clone(mp));
        }
      });

      var sellers = StorageService.get('sellers', clone(mock.sellers || []));
      sellers.forEach(function (s) {
        s.bannerImage = upgradeImagePath(s.bannerImage);
        s.logoImage = upgradeImagePath(s.logoImage);
      });

      var cart = StorageService.get('cart', []);
      cart.forEach(function (item) {
        item.image = upgradeImagePath(item.image);
      });

      StorageService.set('categories', categories);
      StorageService.set('products', products);
      StorageService.set('sellers', sellers);
      StorageService.set('cart', cart);

      // Ensure LOOK10 bundle coupon is present in existing browser storage
      var coupons = StorageService.get('coupons', clone(mock.coupons || []));
      var hasLook10 = coupons.some(function (c) { return c.code === 'LOOK10'; });
      if (!hasLook10 && mock.coupons) {
        var lookCoupon = mock.coupons.filter(function (c) { return c.code === 'LOOK10'; })[0];
        if (lookCoupon) {
          coupons.push(clone(lookCoupon));
          StorageService.set('coupons', coupons);
        }
      }
    }

    function seedIfNeeded(force) {
      var seeded = StorageService.get('seeded', false);
      var mock = window.PATOLA_MOCK || {};
      if (seeded && !force) {
        syncCategoryCatalog(mock);
        return;
      }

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
      StorageService.set('lastOrders', []);
      StorageService.set('newsletterSubscribers', []);
      StorageService.set('contactMessages', []);
      StorageService.set('sellerPromotions', [
        { id: 'promo-1', sellerId: 'seller-1', title: 'Festive Patan Heritage Showcase', discountLabel: '10% Off Featured', productId: 'prod-1', active: true, views: 420 }
      ]);
      StorageService.set('seeded', true);
      syncCategoryCatalog(mock);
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
