(function () {
  'use strict';

  var app = angular.module('patolaApp');

  function getSellerId(AuthService) {
    var u = AuthService.getCurrentUser();
    return u ? (u.sellerId || u.id) : 'seller-1';
  }

  app.controller('SellerDashboardCtrl', [
    '$scope', 'AuthService', 'ProductService', 'OrderService', 'CommissionService', 'SellerService',
    function ($scope, AuthService, ProductService, OrderService, CommissionService, SellerService) {
      var sid = getSellerId(AuthService);
      $scope.seller = SellerService.getById(sid);
      $scope.products = ProductService.getBySeller(sid, true);
      $scope.orders = [];
      $scope.earnings = CommissionService.getSellerEarnings(sid);

      $scope.activeProductsCount = $scope.products.filter(function (p) { return p.status === 'approved'; }).length;
      $scope.pendingProductsCount = $scope.products.filter(function (p) { return p.status === 'pending'; }).length;
      $scope.monthlySales = $scope.earnings.totalSales > 0 ? Math.round($scope.earnings.totalSales * 0.42) : 0;

      $scope.salesChart = [
        { month: 'Jun', amount: 145000, pct: 48 },
        { month: 'Jul', amount: 192000, pct: 64 },
        { month: 'Aug', amount: 168000, pct: 56 },
        { month: 'Sep', amount: 248000, pct: 82 },
        { month: 'Oct', amount: 285000, pct: 95 },
        { month: 'Nov', amount: 218000, pct: 74 }
      ];

      $scope.recentActivity = [
        { text: 'Commission rate active at ' + $scope.earnings.commissionRate + '%', time: 'Active policy' },
        { text: 'Seller orders are securely loaded from the server.', time: 'Order management' },
        { text: $scope.pendingProductsCount + ' product(s) awaiting admin moderation', time: 'Catalog status' }
      ];
      OrderService.fetchAll().then(function (orders) {
        $scope.orders = orders;
        $scope.recentActivity[1].text = orders.length + ' order(s) recorded for your atelier';
      }, function (error) {
        $scope.orderError = OrderService.getErrorMessage(error, 'Could not load seller orders.');
      });
    }
  ]);

  app.controller('SellerProductsCtrl', [
    '$scope', 'AuthService', 'ProductService', 'NotificationService',
    function ($scope, AuthService, ProductService, NotificationService) {
      var sid = getSellerId(AuthService);
      $scope.searchQuery = '';
      $scope.statusFilter = '';

      $scope.reload = function () {
        $scope.products = ProductService.getBySeller(sid, true);
      };
      $scope.reload();

      $scope.filteredProducts = function () {
        var q = ($scope.searchQuery || '').trim().toLowerCase();
        return $scope.products.filter(function (p) {
          if ($scope.statusFilter && p.status !== $scope.statusFilter) return false;
          if (q && (p.name + ' ' + p.sku + ' ' + p.pattern).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
      };

      $scope.updateStock = function (prod, delta) {
        var next = Math.max(0, Number(prod.stock || 0) + delta);
        prod.stock = next;
        ProductService.saveProduct(prod);
        NotificationService.success('Stock updated to ' + next + ' for "' + prod.name + '".');
      };

      $scope.deleteProduct = function (prod) {
        NotificationService.confirm({
          title: 'Delete Product',
          message: 'Permanently remove "' + prod.name + '" (' + prod.sku + ') from your catalog?',
          confirmText: 'Delete Product',
          danger: true
        }).then(function () {
          ProductService.deleteProduct(prod.id);
          $scope.reload();
          NotificationService.success('Product deleted.');
        });
      };
    }
  ]);

  app.controller('SellerProductFormCtrl', [
    '$scope', '$routeParams', '$location', 'AuthService', 'DataService', 'ProductService', 'SellerService', 'NotificationService',
    function ($scope, $routeParams, $location, AuthService, DataService, ProductService, SellerService, NotificationService) {
      var sid = getSellerId(AuthService);
      var seller = SellerService.getById(sid);
      $scope.categories = DataService.get('categories', []);
      $scope.isEdit = !!$routeParams.id;

      if ($scope.isEdit) {
        var existing = ProductService.getById($routeParams.id);
        if (!existing) {
          NotificationService.error('Product not found.');
          $location.path('/seller-dashboard/products');
          return;
        }
        $scope.form = angular.copy(existing);
        if (!$scope.form.images) $scope.form.images = [$scope.form.image];
      } else {
        $scope.form = {
          name: '',
          description: '',
          categorySlug: $scope.categories.length ? $scope.categories[0].slug : 'double-ikat-patola',
          price: '',
          discountPrice: '',
          stock: 3,
          sku: 'PH-' + Math.floor(1000 + Math.random() * 9000),
          fabric: 'Pure Mulberry Silk',
          weavingType: 'Double Ikat',
          pattern: 'Navratna',
          sareeLength: '6.3 meters (including blouse piece)',
          blousePiece: 'Included (Unstitched)',
          origin: seller ? (seller.city + ', ' + seller.state) : 'Patan, Gujarat',
          authenticityDetails: 'Handloom woven with documented motif lineage and fiber transparency.',
          images: ['assets/images/products/prod-1.webp'],
          videoUrl: '',
          shippingInfo: 'Dispatched within 3-5 business days in protective muslin packaging (demo).',
          returnEligibility: '7-day return eligibility for unused items with intact tags (demo).',
          sellerId: sid
        };
      }

      $scope.onImagesSelected = function (files) {
        if (!files || !files.length) return;
        $scope.form.images = $scope.form.images || [];
        files.forEach(function (f) {
          $scope.form.images.push(f.dataUrl);
        });
        NotificationService.success(files.length + ' local image preview(s) loaded via FileReader.');
      };

      $scope.removeImage = function (idx) {
        $scope.form.images.splice(idx, 1);
      };

      $scope.saveProduct = function () {
        if (!$scope.form.name || !$scope.form.price || !$scope.form.sku) {
          NotificationService.error('Please fill in product name, SKU, and price.');
          return;
        }
        var cat = $scope.categories.filter(function (c) { return c.slug === $scope.form.categorySlug; })[0];
        if (!cat) {
          NotificationService.error('Please select one of the six Patola product categories.');
          return;
        }
        $scope.form.categoryName = cat.name;
        $scope.form.sellerId = $scope.form.sellerId || sid;
        $scope.form.price = Number($scope.form.price);
        $scope.form.discountPrice = $scope.form.discountPrice ? Number($scope.form.discountPrice) : null;
        $scope.form.stock = Number($scope.form.stock || 0);
        if (!$scope.form.images || !$scope.form.images.length) {
          $scope.form.images = ['assets/images/products/prod-1.webp'];
        }
        $scope.form.image = $scope.form.images[0];

        ProductService.saveProduct($scope.form).then(function () {
          NotificationService.success($scope.isEdit ? 'Product updated successfully.' : 'New product submitted for admin approval.');
          $location.path('/seller-dashboard/products');
        }, function (error) {
          NotificationService.error(error.data && error.data.error ? error.data.error : 'Could not save the product.');
        });
      };
    }
  ]);

  app.controller('SellerProductPreviewCtrl', [
    '$scope', '$routeParams', 'ProductService',
    function ($scope, $routeParams, ProductService) {
      $scope.product = ProductService.getById($routeParams.id);
    }
  ]);

  app.controller('SellerOrdersCtrl', [
    '$scope', 'AuthService', 'OrderService', 'NotificationService',
    function ($scope, AuthService, OrderService, NotificationService) {
      $scope.statusFilter = '';
      $scope.statuses = window.PATOLA_MOCK.orderStatuses || ['New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit', 'Out for Delivery', 'Delivered', 'Cancelled', 'Delivery Failed'];
      $scope.orders = [];
      $scope.loadingOrders = true;
      $scope.orderError = '';

      $scope.reload = function () {
        $scope.loadingOrders = true;
        $scope.orderError = '';
        OrderService.fetchAll().then(function (orders) {
          $scope.orders = orders;
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load seller orders.');
        }).finally(function () {
          $scope.loadingOrders = false;
        });
      };
      $scope.reload();

      $scope.filteredOrders = function () {
        if (!$scope.statusFilter) return $scope.orders;
        return $scope.orders.filter(function (o) { return o.status === $scope.statusFilter; });
      };

      $scope.changeStatus = function (order, newStatus, reason) {
        OrderService.updateSellerStatus(order.id, newStatus, reason).then(function () {
          $scope.reload();
          NotificationService.success('Order ' + order.id + ' updated to "' + newStatus + '".');
        }, function (error) {
          $scope.reload();
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not update this order.'));
        });
      };
    }
  ]);

  app.controller('SellerOrderDetailCtrl', [
    '$scope', '$routeParams', 'OrderService', 'NotificationService',
    function ($scope, $routeParams, OrderService, NotificationService) {
      $scope.order = null;
      $scope.loadingOrder = true;
      $scope.orderError = '';
      $scope.actionBusy = false;
      $scope.manualEvent = { description: '' };
      $scope.messages = [];
      $scope.messageDraft = '';
      $scope.shipping = {
        courierCompany: 'Delhivery',
        otherCourier: '',
        trackingNumber: '',
        shipmentDate: new Date(),
        trackingUrl: ''
      };

      function reloadOrder() {
        $scope.loadingOrder = true;
        OrderService.fetchById($routeParams.id).then(function (order) {
          $scope.order = order;
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load this order.');
        }).finally(function () {
          $scope.loadingOrder = false;
        });
      }
      reloadOrder();
      OrderService.fetchMessages($routeParams.id).then(function (messages) {
        $scope.messages = messages;
      });

      $scope.sendMessage = function () {
        if (!$scope.order || $scope.actionBusy || !$scope.messageDraft.trim()) return;
        $scope.actionBusy = true;
        OrderService.sendMessage($scope.order.id, $scope.messageDraft.trim()).then(function (message) {
          $scope.messages.push(message);
          $scope.messageDraft = '';
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not send the private message.'));
        }).finally(function () {
          $scope.actionBusy = false;
        });
      };

      $scope.changeStatus = function (status, reason) {
        if (!$scope.order || $scope.actionBusy) return;
        $scope.actionBusy = true;
        OrderService.updateSellerStatus($scope.order.id, status, reason).then(function (order) {
          $scope.order = order;
          NotificationService.success('Order status updated to ' + status + '.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not update this order.'));
        }).finally(function () {
          $scope.actionBusy = false;
        });
      };

      $scope.markAsShipped = function () {
        if (!$scope.order || $scope.actionBusy) return;
        $scope.actionBusy = true;
        var shipping = angular.copy($scope.shipping);
        if (shipping.shipmentDate instanceof Date) {
          var year = shipping.shipmentDate.getFullYear();
          var month = String(shipping.shipmentDate.getMonth() + 1).padStart(2, '0');
          var day = String(shipping.shipmentDate.getDate()).padStart(2, '0');
          shipping.shipmentDate = year + '-' + month + '-' + day;
        }
        OrderService.shipOrder($scope.order.id, shipping).then(function (order) {
          $scope.order = order;
          NotificationService.success('Shipment details saved and the order is marked as shipped.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not save shipment details.'));
        }).finally(function () {
          $scope.actionBusy = false;
        });
      };

      $scope.addManualTrackingEvent = function () {
        if (!$scope.order || $scope.actionBusy) return;
        $scope.actionBusy = true;
        OrderService.addManualTrackingEvent($scope.order.id, $scope.manualEvent).then(function (order) {
          $scope.order = order;
          $scope.manualEvent.description = '';
          NotificationService.success('Manual tracking update added.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not add the tracking update.'));
        }).finally(function () {
          $scope.actionBusy = false;
        });
      };

      $scope.refreshTracking = function () {
        if (!$scope.order || $scope.actionBusy) return;
        $scope.actionBusy = true;
        OrderService.refreshTracking($scope.order.id).then(function (result) {
          $scope.order = result.order;
          NotificationService.info(result.changed ? 'Courier tracking information updated.' : 'No new courier tracking update was available.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not refresh courier tracking.'));
        }).finally(function () {
          $scope.actionBusy = false;
        });
      };
    }
  ]);

  app.controller('SellerEarningsCtrl', [
    '$scope', 'AuthService', 'CommissionService', 'OrderService',
    function ($scope, AuthService, CommissionService, OrderService) {
      var sid = getSellerId(AuthService);
      $scope.earnings = CommissionService.getSellerEarnings(sid);
      $scope.payouts = [];
      OrderService.fetchSellerPayouts().then(function (payouts) { $scope.payouts = payouts; });
    }
  ]);

  app.controller('SellerTransactionsCtrl', [
    '$scope', 'AuthService', 'CommissionService', 'OrderService',
    function ($scope, AuthService, CommissionService, OrderService) {
      var sid = getSellerId(AuthService);
      $scope.earnings = CommissionService.getSellerEarnings(sid);
      $scope.payouts = [];
      OrderService.fetchSellerPayouts().then(function (payouts) {
        $scope.payouts = payouts;
        $scope.payoutStatus = function (orderId) {
          var match = payouts.filter(function (payout) { return payout.orderId === orderId; })[0];
          return match ? match.status : 'Pending Payment';
        };
      });
    }
  ]);

  app.controller('SellerPromotionsCtrl', [
    '$scope', 'AuthService', 'DataService', 'ProductService', 'NotificationService',
    function ($scope, AuthService, DataService, ProductService, NotificationService) {
      var sid = getSellerId(AuthService);
      $scope.products = ProductService.getBySeller(sid, true);
      $scope.form = { title: '', discountLabel: '10% Off Festive', productId: $scope.products.length ? $scope.products[0].id : '' };

      $scope.reload = function () {
        $scope.promotions = DataService.get('sellerPromotions', []).filter(function (p) { return p.sellerId === sid; });
      };
      $scope.reload();

      $scope.createPromo = function () {
        if (!$scope.form.title) {
          NotificationService.error('Enter a campaign title.');
          return;
        }
        var all = DataService.get('sellerPromotions', []);
        all.unshift({
          id: window.PatolaUtils.uid('promo'),
          sellerId: sid,
          title: $scope.form.title,
          discountLabel: $scope.form.discountLabel,
          productId: $scope.form.productId,
          active: true,
          views: 0
        });
        DataService.set('sellerPromotions', all);
        $scope.form.title = '';
        $scope.reload();
        NotificationService.success('Demo promotion created.');
      };

      $scope.togglePromo = function (promo) {
        var all = DataService.get('sellerPromotions', []);
        for (var i = 0; i < all.length; i++) {
          if (all[i].id === promo.id) all[i].active = !all[i].active;
        }
        DataService.set('sellerPromotions', all);
        $scope.reload();
      };

      $scope.productName = function (pid) {
        var p = ProductService.getById(pid);
        return p ? p.name : 'All Products';
      };
    }
  ]);

  app.controller('SellerReviewsCtrl', [
    '$scope', 'AuthService', 'DataService', 'ProductService',
    function ($scope, AuthService, DataService, ProductService) {
      var sid = getSellerId(AuthService);
      $scope.reviews = DataService.get('reviews', []).filter(function (r) { return r.sellerId === sid; });
      $scope.productName = function (pid) {
        var p = ProductService.getById(pid);
        return p ? p.name : pid;
      };
    }
  ]);

  app.controller('SellerProfileCtrl', [
    '$scope', 'AuthService', 'SellerService', 'NotificationService',
    function ($scope, AuthService, SellerService, NotificationService) {
      var sid = getSellerId(AuthService);
      $scope.seller = angular.copy(SellerService.getById(sid));

      $scope.onLogoRead = function (files) {
        if (files && files.length) {
          $scope.seller.logoImage = files[0].dataUrl;
          NotificationService.success('Shop logo preview updated.');
        }
      };

      $scope.onBannerRead = function (files) {
        if (files && files.length) {
          $scope.seller.bannerImage = files[0].dataUrl;
          NotificationService.success('Cover banner preview updated.');
        }
      };

      $scope.saveProfile = function () {
        SellerService.updateSeller(sid, $scope.seller);
        AuthService.updateSessionProfile({ shopName: $scope.seller.shopName, name: $scope.seller.ownerName });
        NotificationService.success('Shop profile saved to LocalStorage.');
      };
    }
  ]);

  app.controller('SellerSettingsCtrl', [
    '$scope', 'AuthService', 'StorageService', 'NotificationService', 'PushNotificationService',
    function ($scope, AuthService, StorageService, NotificationService, PushNotificationService) {
      var sid = getSellerId(AuthService);
      $scope.pushBusy = false;
      $scope.pushPermission = ('Notification' in window) ? window.Notification.permission : 'unsupported';
      $scope.settings = StorageService.get('seller_settings_' + sid, {
        dispatchDays: '3-5 business days',
        vacationMode: false,
        emailAlerts: true,
        defaultReturnPolicy: '7-day return eligibility for unused items with tags intact.'
      });

      $scope.saveSettings = function () {
        StorageService.set('seller_settings_' + sid, $scope.settings);
        NotificationService.success('Seller preferences saved.');
      };

      $scope.enablePushNotifications = function () {
        if ($scope.pushBusy) return;
        $scope.pushBusy = true;
        PushNotificationService.enable().then(function () {
          $scope.pushPermission = 'granted';
          NotificationService.success('This device is registered for seller sale notifications.');
        }, function (error) {
          if ('Notification' in window) $scope.pushPermission = window.Notification.permission;
          NotificationService.error(error.message || 'Could not enable push notifications.');
        }).finally(function () {
          $scope.pushBusy = false;
        });
      };
    }
  ]);

  app.controller('SellerHelpCtrl', ['$scope', function ($scope) {
    $scope.guides = [
      { title: 'How to Upload Local Product Previews', body: 'In Add Product or Edit Product, click the image upload box to pick local JPEG/PNG/SVG files. Browser FileReader previews them instantly without a backend server.' },
      { title: 'Understanding the Marketplace Commission', body: 'Every paid non-cancelled order deducts the server-configured platform commission from gross sales to calculate the seller payout.' },
      { title: 'Order Status Lifecycle', body: 'Confirm incoming orders, move them through Processing and Packed, then submit courier details to mark them Shipped. Only a verified courier update or an audited admin override can mark an order Delivered.' }
    ];
  }]);
})();
