(function () {
  'use strict';

  var app = angular.module('patolaApp');

  app.controller('AdminDashboardCtrl', [
    '$scope', 'SellerService', 'ProductService', 'OrderService', 'CustomerService', 'CommissionService',
    function ($scope, SellerService, ProductService, OrderService, CustomerService, CommissionService) {
      var sellers = SellerService.getAll(true);
      var products = ProductService.getAll(true);
      var orders = OrderService.getAll();
      var customers = CustomerService.getAll();
      var platform = CommissionService.getPlatformSummary();

      $scope.stats = {
        totalSellers: sellers.length,
        verifiedSellers: sellers.filter(function (s) { return s.verified; }).length,
        pendingSellers: sellers.filter(function (s) { return s.status === 'pending'; }).length,
        totalProducts: products.length,
        pendingProducts: products.filter(function (p) { return p.status === 'pending'; }).length,
        totalOrders: orders.length,
        gmv: platform.gmv,
        commission: platform.commission,
        commissionRate: platform.commissionRate,
        totalCustomers: customers.length
      };

      $scope.pendingSellerList = sellers.filter(function (s) { return s.status === 'pending'; });
      $scope.pendingProductList = products.filter(function (p) { return p.status === 'pending'; });
      $scope.recentOrders = orders.slice(0, 6);
    }
  ]);

  app.controller('AdminSellersCtrl', [
    '$scope', 'SellerService', 'ProductService', 'NotificationService',
    function ($scope, SellerService, ProductService, NotificationService) {
      $scope.searchText = '';
      $scope.statusFilter = '';

      $scope.reload = function () {
        $scope.sellers = SellerService.getAll(true);
      };
      $scope.reload();

      $scope.filtered = function () {
        var q = ($scope.searchText || '').trim().toLowerCase();
        return $scope.sellers.filter(function (s) {
          if ($scope.statusFilter && s.status !== $scope.statusFilter) return false;
          if (q && (s.shopName + ' ' + s.ownerName + ' ' + s.city).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
      };

      $scope.productCount = function (sid) {
        return ProductService.getBySeller(sid, true).length;
      };

      $scope.approve = function (s) {
        SellerService.setStatus(s.id, 'approved');
        $scope.reload();
        NotificationService.success('Approved seller "' + s.shopName + '".');
      };

      $scope.reject = function (s) {
        NotificationService.confirm({
          title: 'Reject / Suspend Seller',
          message: 'Mark seller "' + s.shopName + '" as rejected? Their listings will remain hidden from public pages.',
          confirmText: 'Reject Seller',
          danger: true
        }).then(function () {
          SellerService.setStatus(s.id, 'rejected');
          $scope.reload();
          NotificationService.warning('Seller "' + s.shopName + '" marked as rejected.');
        });
      };
    }
  ]);

  app.controller('AdminSellerDetailCtrl', [
    '$scope', '$routeParams', 'SellerService', 'ProductService', 'OrderService', 'NotificationService',
    function ($scope, $routeParams, SellerService, ProductService, OrderService, NotificationService) {
      $scope.reload = function () {
        $scope.seller = SellerService.getById($routeParams.id);
        if ($scope.seller) {
          $scope.products = ProductService.getBySeller($scope.seller.id, true);
          $scope.orders = OrderService.getBySeller($scope.seller.id);
        }
      };
      $scope.reload();

      $scope.setStatus = function (status) {
        if (status === 'rejected') {
          NotificationService.confirm({
            title: 'Reject Seller',
            message: 'Are you sure you want to reject "' + $scope.seller.shopName + '"?',
            confirmText: 'Reject',
            danger: true
          }).then(function () {
            SellerService.setStatus($scope.seller.id, status);
            $scope.reload();
            NotificationService.warning('Seller rejected.');
          });
          return;
        }
        SellerService.setStatus($scope.seller.id, status);
        $scope.reload();
        NotificationService.success('Seller status set to ' + status + '.');
      };
    }
  ]);

  app.controller('AdminProductsCtrl', [
    '$scope', 'ProductService', 'SellerService', 'NotificationService',
    function ($scope, ProductService, SellerService, NotificationService) {
      $scope.searchText = '';
      $scope.statusFilter = '';

      $scope.reload = function () {
        $scope.products = ProductService.getAll(true);
      };
      $scope.reload();

      $scope.filtered = function () {
        var q = ($scope.searchText || '').trim().toLowerCase();
        return $scope.products.filter(function (p) {
          if ($scope.statusFilter && p.status !== $scope.statusFilter) return false;
          if (q && (p.name + ' ' + p.sku + ' ' + p.pattern).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
      };

      $scope.sellerName = function (sid) {
        var s = SellerService.getById(sid);
        return s ? s.shopName : sid;
      };

      $scope.approve = function (p) {
        ProductService.updateStatus(p.id, 'approved');
        $scope.reload();
        NotificationService.success('Approved "' + p.name + '".');
      };

      $scope.reject = function (p) {
        NotificationService.confirm({
          title: 'Reject Product Listing',
          message: 'Reject "' + p.name + '"? It will be hidden from the public catalog.',
          confirmText: 'Reject',
          danger: true
        }).then(function () {
          ProductService.updateStatus(p.id, 'rejected');
          $scope.reload();
          NotificationService.warning('Product rejected.');
        });
      };

      $scope.deleteProd = function (p) {
        NotificationService.confirm({
          title: 'Delete Product Permanently',
          message: 'Delete "' + p.name + '" from LocalStorage?',
          confirmText: 'Delete',
          danger: true
        }).then(function () {
          ProductService.deleteProduct(p.id);
          $scope.reload();
          NotificationService.success('Product deleted.');
        });
      };
    }
  ]);

  app.controller('AdminProductDetailCtrl', [
    '$scope', '$routeParams', 'ProductService', 'SellerService', 'NotificationService',
    function ($scope, $routeParams, ProductService, SellerService, NotificationService) {
      $scope.reload = function () {
        $scope.product = ProductService.getById($routeParams.id);
        $scope.seller = $scope.product ? SellerService.getById($scope.product.sellerId) : null;
      };
      $scope.reload();

      $scope.moderate = function (status) {
        if (status === 'rejected') {
          NotificationService.confirm({
            title: 'Reject Product',
            message: 'Mark "' + $scope.product.name + '" as rejected?',
            confirmText: 'Reject',
            danger: true
          }).then(function () {
            ProductService.updateStatus($scope.product.id, 'rejected');
            $scope.reload();
            NotificationService.warning('Product rejected.');
          });
          return;
        }
        ProductService.updateStatus($scope.product.id, status);
        $scope.reload();
        NotificationService.success('Product marked as ' + status + '.');
      };
    }
  ]);

  app.controller('AdminOrdersCtrl', [
    '$scope', 'OrderService', 'SellerService', 'NotificationService',
    function ($scope, OrderService, SellerService, NotificationService) {
      $scope.statusFilter = '';
      $scope.searchText = '';
      $scope.statuses = window.PATOLA_MOCK.orderStatuses || ['New', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
      $scope.orders = OrderService.getAll();

      $scope.filtered = function () {
        var q = ($scope.searchText || '').trim().toLowerCase();
        return $scope.orders.filter(function (o) {
          if ($scope.statusFilter && o.status !== $scope.statusFilter) return false;
          if (q && (o.id + ' ' + o.customerName).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
      };

      $scope.sellerName = function (sid) {
        var s = SellerService.getById(sid);
        return s ? s.shopName : sid;
      };

      $scope.changeStatus = function (o) {
        OrderService.updateStatus(o.id, o.status);
        NotificationService.success('Order ' + o.id + ' updated to ' + o.status + '.');
      };
    }
  ]);

  app.controller('AdminOrderDetailCtrl', [
    '$scope', '$routeParams', 'OrderService', 'SellerService', 'NotificationService',
    function ($scope, $routeParams, OrderService, SellerService, NotificationService) {
      $scope.order = OrderService.getById($routeParams.id);
      $scope.seller = $scope.order ? SellerService.getById($scope.order.sellerId) : null;
      $scope.statuses = window.PATOLA_MOCK.orderStatuses || ['New', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

      $scope.saveStatus = function () {
        OrderService.updateStatus($scope.order.id, $scope.order.status);
        NotificationService.success('Order status updated.');
      };
    }
  ]);

  app.controller('AdminCustomersCtrl', [
    '$scope', 'CustomerService', 'OrderService',
    function ($scope, CustomerService, OrderService) {
      $scope.searchText = '';
      $scope.customers = CustomerService.getAll();

      $scope.filtered = function () {
        var q = ($scope.searchText || '').trim().toLowerCase();
        return $scope.customers.filter(function (c) {
          if (!q) return true;
          return (c.name + ' ' + c.email + ' ' + c.city).toLowerCase().indexOf(q) !== -1;
        });
      };

      $scope.orderCount = function (cid) {
        return OrderService.getByCustomer(cid).length;
      };
    }
  ]);

  app.controller('AdminCustomerDetailCtrl', [
    '$scope', '$routeParams', 'CustomerService', 'OrderService',
    function ($scope, $routeParams, CustomerService, OrderService) {
      $scope.customer = CustomerService.getById($routeParams.id);
      $scope.orders = $scope.customer ? OrderService.getByCustomer($scope.customer.id) : [];
    }
  ]);

  app.controller('AdminCommissionsCtrl', [
    '$scope', 'CommissionService', 'SellerService', 'NotificationService',
    function ($scope, CommissionService, SellerService, NotificationService) {
      $scope.rate = CommissionService.getRate();
      $scope.summary = CommissionService.getPlatformSummary();
      $scope.sellerBreakdown = SellerService.getAll(false).map(function (s) {
        return {
          seller: s,
          earnings: CommissionService.getSellerEarnings(s.id)
        };
      });

      $scope.saveRate = function () {
        var next = CommissionService.setRate($scope.rate);
        $scope.rate = next;
        $scope.summary = CommissionService.getPlatformSummary();
        NotificationService.success('Demo platform commission rate updated to ' + next + '%.');
      };
    }
  ]);

  app.controller('AdminPromotionsCtrl', [
    '$scope', 'SellerService', 'ProductService', 'NotificationService',
    function ($scope, SellerService, ProductService, NotificationService) {
      $scope.reload = function () {
        $scope.sellers = SellerService.getAll(false);
        $scope.products = ProductService.getAll(false);
      };
      $scope.reload();

      $scope.toggleSellerFeatured = function (s) {
        SellerService.toggleFeatured(s.id);
        $scope.reload();
        NotificationService.success('Updated featured status for "' + s.shopName + '".');
      };

      $scope.toggleProductFeatured = function (p) {
        ProductService.toggleFeatured(p.id);
        $scope.reload();
        NotificationService.success('Updated featured listing status for "' + p.name + '".');
      };
    }
  ]);

  app.controller('AdminReportsCtrl', [
    '$scope', 'DataService', 'OrderService', 'ProductService',
    function ($scope, DataService, OrderService, ProductService) {
      var orders = OrderService.getAll();
      var products = ProductService.getAll(true);
      var categories = DataService.get('categories', []);

      $scope.statusCounts = ['New', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(function (st) {
        var count = orders.filter(function (o) { return o.status === st; }).length;
        return { status: st, count: count, pct: orders.length ? Math.round((count / orders.length) * 100) : 0 };
      });

      $scope.categoryReport = categories.map(function (c) {
        var count = products.filter(function (p) { return p.categorySlug === c.slug; }).length;
        return { name: c.name, count: count, pct: products.length ? Math.round((count / products.length) * 100) : 0 };
      });

      $scope.totalRevenue = orders.filter(function (o) { return o.status !== 'Cancelled'; })
        .reduce(function (sum, o) { return sum + o.total; }, 0);
    }
  ]);

  app.controller('AdminCategoriesCtrl', [
    '$scope', 'DataService', 'ProductService', 'NotificationService',
    function ($scope, DataService, ProductService, NotificationService) {
      $scope.form = { name: '', slug: '', description: '' };

      $scope.reload = function () {
        $scope.categories = DataService.get('categories', []);
      };
      $scope.reload();

      $scope.countFor = function (slug) {
        return ProductService.getByCategory(slug).length;
      };

      $scope.addCategory = function () {
        if (!$scope.form.name) return;
        var list = DataService.get('categories', []);
        var slug = $scope.form.slug ? window.PatolaUtils.slugify($scope.form.slug) : window.PatolaUtils.slugify($scope.form.name);
        list.push({
          id: window.PatolaUtils.uid('cat'),
          name: $scope.form.name,
          slug: slug,
          description: $scope.form.description || 'Curated Patola category.',
          image: 'assets/images/categories/cat-1.svg',
          featured: true
        });
        DataService.set('categories', list);
        $scope.form = { name: '', slug: '', description: '' };
        $scope.reload();
        NotificationService.success('Category added.');
      };

      $scope.deleteCategory = function (cat) {
        NotificationService.confirm({
          title: 'Delete Category',
          message: 'Delete category "' + cat.name + '"?',
          confirmText: 'Delete',
          danger: true
        }).then(function () {
          var list = DataService.get('categories', []).filter(function (c) { return c.id !== cat.id; });
          DataService.set('categories', list);
          $scope.reload();
          NotificationService.info('Category deleted.');
        });
      };
    }
  ]);

  app.controller('AdminCouponsCtrl', [
    '$scope', 'DataService', 'NotificationService',
    function ($scope, DataService, NotificationService) {
      $scope.form = { code: '', type: 'percent', value: 10, minOrder: 10000, maxDiscount: 10000, description: '', expiry: '2027-03-31', active: true };

      $scope.reload = function () {
        $scope.coupons = DataService.get('coupons', []);
      };
      $scope.reload();

      $scope.createCoupon = function () {
        if (!$scope.form.code || !$scope.form.value) {
          NotificationService.error('Provide coupon code and discount value.');
          return;
        }
        var list = DataService.get('coupons', []);
        list.unshift(angular.extend({ id: window.PatolaUtils.uid('cpn') }, $scope.form, {
          code: $scope.form.code.toUpperCase().trim(),
          value: Number($scope.form.value),
          minOrder: Number($scope.form.minOrder || 0),
          maxDiscount: Number($scope.form.maxDiscount || 0)
        }));
        DataService.set('coupons', list);
        $scope.form.code = '';
        $scope.form.description = '';
        $scope.reload();
        NotificationService.success('Coupon created.');
      };

      $scope.toggleActive = function (c) {
        var list = DataService.get('coupons', []);
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === c.id) list[i].active = !list[i].active;
        }
        DataService.set('coupons', list);
        $scope.reload();
      };

      $scope.deleteCoupon = function (c) {
        NotificationService.confirm({
          title: 'Delete Coupon',
          message: 'Delete promo code "' + c.code + '"?',
          confirmText: 'Delete',
          danger: true
        }).then(function () {
          var list = DataService.get('coupons', []).filter(function (x) { return x.id !== c.id; });
          DataService.set('coupons', list);
          $scope.reload();
          NotificationService.info('Coupon removed.');
        });
      };
    }
  ]);

  app.controller('AdminSettingsCtrl', [
    '$scope', 'DataService', 'NotificationService', '$route',
    function ($scope, DataService, NotificationService, $route) {
      $scope.settings = angular.copy(DataService.getSettings());

      $scope.saveSettings = function () {
        DataService.saveSettings($scope.settings);
        NotificationService.success('Platform settings saved to LocalStorage.');
      };

      $scope.resetDemoData = function () {
        NotificationService.confirm({
          title: 'Reset All Demo Data',
          message: 'This will erase custom seller products, orders, profile edits, and coupons in LocalStorage and restore the original seeded dataset. Continue?',
          confirmText: 'Reset Demo Data',
          danger: true
        }).then(function () {
          DataService.resetDemoData();
          $scope.settings = angular.copy(DataService.getSettings());
          NotificationService.success('All demo data has been reset to initial state.');
          $route.reload();
        });
      };
    }
  ]);

  app.controller('AdminProfileCtrl', ['$scope', 'AuthService', function ($scope, AuthService) {
    $scope.user = AuthService.getCurrentUser();
  }]);
})();
