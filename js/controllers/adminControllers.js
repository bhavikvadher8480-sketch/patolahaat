(function () {
  'use strict';

  var app = angular.module('patolaApp');

  app.controller('AdminDashboardCtrl', [
    '$scope', 'SellerService', 'ProductService', 'OrderService', 'CustomerService', 'CommissionService',
    function ($scope, SellerService, ProductService, OrderService, CustomerService, CommissionService) {
      var sellers = SellerService.getAll(true);
      var products = ProductService.getAll(true);
      var customers = CustomerService.getAll();
      var platform = CommissionService.getPlatformSummary();
      $scope.orders = [];

      $scope.stats = {
        totalSellers: sellers.length,
        verifiedSellers: sellers.filter(function (s) { return s.verified; }).length,
        pendingSellers: sellers.filter(function (s) { return s.status === 'pending'; }).length,
        totalProducts: products.length,
        pendingProducts: products.filter(function (p) { return p.status === 'pending'; }).length,
        totalOrders: 0,
        gmv: platform.gmv,
        commission: platform.commission,
        commissionRate: platform.commissionRate,
        totalCustomers: customers.length
      };

      $scope.pendingSellerList = sellers.filter(function (s) { return s.status === 'pending'; });
      $scope.pendingProductList = products.filter(function (p) { return p.status === 'pending'; });
      $scope.recentOrders = [];
      OrderService.fetchAll().then(function (orders) {
        $scope.orders = orders;
        $scope.recentOrders = orders.slice(0, 6);
        $scope.stats.totalOrders = orders.length;
        $scope.stats.gmv = orders.reduce(function (sum, order) { return sum + Number(order.total || 0); }, 0);
        $scope.stats.commission = orders.reduce(function (sum, order) { return sum + Number(order.commissionAmount || 0); }, 0);
      }, function (error) {
        $scope.orderError = OrderService.getErrorMessage(error, 'Could not load platform orders.');
      });
    }
  ]);

  app.controller('AdminSellersCtrl', [
    '$scope', 'SellerService', 'ProductService', 'NotificationService',
    function ($scope, SellerService, ProductService, NotificationService) {
      $scope.searchText = '';
      $scope.statusFilter = '';

      $scope.reload = function () {
        $scope.loadingSellers = true;
        return SellerService.fetchAdminSellers().then(function (sellers) {
          $scope.sellers = sellers;
          $scope.loadingSellers = false;
        }, function (error) {
          $scope.loadingSellers = false;
          $scope.sellerError = error && error.data && error.data.error
            ? error.data.error
            : 'Could not load seller applications.';
        });
      };
      $scope.reload();

      $scope.filtered = function () {
        var q = ($scope.searchText || '').trim().toLowerCase();
        return ($scope.sellers || []).filter(function (s) {
          if ($scope.statusFilter && s.status !== $scope.statusFilter) return false;
          if (q && (s.shopName + ' ' + s.ownerName + ' ' + (s.city || '')).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
      };

      $scope.productCount = function (sid) {
        var seller = ($scope.sellers || []).filter(function (s) { return s.id === sid; })[0];
        if (seller) return seller.productCount;
        return ProductService.getBySeller(sid, true).length;
      };

      $scope.approve = function (s) {
        SellerService.updateAdminStatus(s.id, 'approved', 'Admin approved seller account.')
          .then(function () {
            return $scope.reload();
          })
          .then(function () { NotificationService.success('Approved seller "' + s.shopName + '".'); })
          .catch(function (error) {
            NotificationService.error(error && error.data && error.data.error
              ? error.data.error
              : 'Could not approve this seller.');
          });
      };

      $scope.reject = function (s) {
        NotificationService.confirm({
          title: 'Reject / Suspend Seller',
          message: 'Mark seller "' + s.shopName + '" as rejected? Their listings will remain hidden from public pages.',
          confirmText: 'Reject Seller',
          danger: true
        }).then(function () {
          SellerService.updateAdminStatus(s.id, 'rejected', 'Admin rejected seller application.')
            .then(function () { return $scope.reload(); })
            .then(function () { NotificationService.warning('Seller "' + s.shopName + '" marked as rejected.'); })
            .catch(function (error) {
              NotificationService.error(error && error.data && error.data.error
                ? error.data.error
                : 'Could not reject this seller.');
            });
        });
      };

      $scope.suspend = function (s) {
        NotificationService.confirm({
          title: 'Suspend Seller',
          message: 'Suspend "' + s.shopName + '"? They will no longer be able to fulfill orders.',
          confirmText: 'Suspend',
          danger: true
        }).then(function () {
          SellerService.updateAdminStatus(s.id, 'suspended', 'Admin suspended seller account.')
            .then(function () { return $scope.reload(); })
            .then(function () { NotificationService.warning('Seller "' + s.shopName + '" suspended.'); })
            .catch(function (error) {
              NotificationService.error(error && error.data && error.data.error
                ? error.data.error
                : 'Could not suspend this seller.');
            });
        });
      };
    }
  ]);

  app.controller('AdminSellerDetailCtrl', [
    '$scope', '$routeParams', 'SellerService', 'ProductService', 'OrderService', 'NotificationService',
    function ($scope, $routeParams, SellerService, ProductService, OrderService, NotificationService) {
      $scope.products = [];
      $scope.orders = [];
      $scope.audit = [];

      $scope.reload = function () {
        return SellerService.fetchAdminSeller($routeParams.id).then(function (seller) {
          $scope.seller = seller;
          $scope.products = ProductService.getBySeller($scope.seller.id, true);
          $scope.orders = [];
          $scope.audit = [];
          SellerService.fetchAdminAudit($scope.seller.id).then(function (audit) {
            $scope.audit = audit;
          }, function (error) {
            NotificationService.error(error && error.data && error.data.error
              ? error.data.error
              : 'Could not load seller audit history.');
          });
          return OrderService.fetchAll().then(function (orders) {
            $scope.orders = orders.filter(function (order) { return order.sellerId === $scope.seller.id; });
          }, function (error) {
            NotificationService.error(OrderService.getErrorMessage(error, 'Could not load seller orders.'));
          });
        }, function (error) {
          $scope.seller = null;
          NotificationService.error(error && error.data && error.data.error
            ? error.data.error
            : 'Could not load seller details.');
        });
      };
      $scope.reload();

      $scope.setStatus = function (status) {
        if (status === 'rejected' || status === 'suspended') {
          var action = status === 'rejected' ? 'reject' : 'suspend';
          NotificationService.confirm({
            title: action === 'reject' ? 'Reject Seller' : 'Suspend Seller',
            message: 'Are you sure you want to ' + action + ' "' + $scope.seller.shopName + '"?',
            confirmText: action === 'reject' ? 'Reject' : 'Suspend',
            danger: true
          }).then(function () {
            var statusDescription = status === 'rejected' ? 'rejected' : 'suspended';
            SellerService.updateAdminStatus($scope.seller.id, status, 'Admin ' + statusDescription + ' seller account.')
              .then(function () { return $scope.reload(); })
              .then(function () { NotificationService.warning('Seller ' + statusDescription + '.'); })
              .catch(function (error) {
                NotificationService.error(error && error.data && error.data.error
                  ? error.data.error
                  : 'Could not reject this seller.');
              });
          });
          return;
        }
        SellerService.updateAdminStatus($scope.seller.id, status, 'Admin set seller status to ' + status + '.')
          .then(function () { return $scope.reload(); })
          .then(function () { NotificationService.success('Seller status set to ' + status + '.'); })
          .catch(function (error) {
            NotificationService.error(error && error.data && error.data.error
              ? error.data.error
              : 'Could not update seller status.');
          });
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
      $scope.statuses = ['New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit',
        'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested', 'Returned', 'Refunded', 'Delivery Failed'];
      $scope.orders = [];
      $scope.loadingOrders = true;
      $scope.orderError = '';
      $scope.monitoringOnly = false;
      $scope.monitoringIds = {};

      $scope.reload = function () {
        $scope.loadingOrders = true;
        $scope.orderError = '';
        OrderService.fetchAll().then(function (orders) {
          $scope.orders = orders;
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load platform orders.');
        }).finally(function () {
          $scope.loadingOrders = false;
        });
      };
      $scope.reload();

      $scope.filtered = function () {
        var q = ($scope.searchText || '').trim().toLowerCase();
        return $scope.orders.filter(function (o) {
          if ($scope.statusFilter && o.status !== $scope.statusFilter) return false;
          if ($scope.monitoringOnly && !$scope.monitoringIds[o.id]) return false;
          if (q && (o.id + ' ' + o.customerName + ' ' + o.sellerName + ' ' +
            (o.courierCompany || '') + ' ' + (o.trackingNumber || '')).toLowerCase().indexOf(q) === -1) return false;
          return true;
        });
      };

      $scope.sellerName = function (sid) {
        var s = SellerService.getById(sid);
        return s ? s.shopName : sid;
      };

      $scope.toggleMonitoring = function () {
        if ($scope.monitoringOnly) {
          $scope.monitoringOnly = false;
          return;
        }
        OrderService.fetchAdminMonitoring().then(function (orders) {
          $scope.monitoringIds = {};
          orders.forEach(function (order) { $scope.monitoringIds[order.id] = true; });
          $scope.monitoringOnly = true;
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not load delivery monitoring.'));
        });
      };
    }
  ]);

  app.controller('AdminOrderDetailCtrl', [
    '$scope', '$routeParams', 'OrderService', 'SellerService', 'NotificationService',
    function ($scope, $routeParams, OrderService, SellerService, NotificationService) {
      $scope.order = null;
      $scope.nextStatus = '';
      $scope.seller = null;
      $scope.statuses = ['New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit',
        'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested', 'Returned', 'Refunded', 'Delivery Failed'];
      $scope.statusReason = '';
      $scope.audit = [];
      $scope.cases = [];
      $scope.orderError = '';
      $scope.loadingOrder = true;
      $scope.refreshingTracking = false;
      $scope.messages = [];
      $scope.messageDraft = '';

      function loadAudit() {
        OrderService.fetchAudit($routeParams.id).then(function (audit) {
          $scope.audit = audit;
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load the order audit history.');
        });
      }
      function loadCases() {
        OrderService.fetchCases($routeParams.id).then(function (cases) {
          $scope.cases = cases.map(function (supportCase) {
            supportCase.resolutionNote = '';
            return supportCase;
          });
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load support cases.');
        });
      }
      OrderService.fetchById($routeParams.id).then(function (order) {
        $scope.order = order;
        $scope.nextStatus = order.status;
        $scope.seller = SellerService.getById(order.sellerId);
        loadAudit();
        loadCases();
        OrderService.fetchMessages(order.id).then(function (messages) { $scope.messages = messages; });
      }, function (error) {
        $scope.orderError = OrderService.getErrorMessage(error, 'Could not load this order.');
      }).finally(function () {
        $scope.loadingOrder = false;
      });

      $scope.saveStatus = function () {
        if (!$scope.order) return;
        OrderService.correctAdminStatus($scope.order.id, $scope.nextStatus, $scope.statusReason).then(function (order) {
          $scope.order = order;
          $scope.nextStatus = order.status;
          $scope.statusReason = '';
          loadAudit();
          NotificationService.success('Order status correction saved to the audit log.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not correct this order status.'));
        });
      };

      $scope.refreshTracking = function () {
        if (!$scope.order || $scope.refreshingTracking) return;
        $scope.refreshingTracking = true;
        OrderService.refreshTracking($scope.order.id).then(function (result) {
          $scope.order = result.order;
          $scope.nextStatus = result.order.status;
          loadAudit();
          NotificationService.info(result.changed ? 'Courier update received.' : 'No new courier update was available.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not refresh tracking.'));
        }).finally(function () {
          $scope.refreshingTracking = false;
        });
      };

      $scope.sendMessage = function (recipientRole) {
        if (!$scope.order || !recipientRole || !$scope.messageDraft.trim()) return;
        OrderService.sendMessage($scope.order.id, $scope.messageDraft.trim(), recipientRole).then(function (message) {
          $scope.messages.push(message);
          $scope.messageDraft = '';
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not send the private message.'));
        });
      };

      $scope.refundOrder = function () {
        if (!$scope.order || !$scope.statusReason || $scope.statusReason.trim().length < 5) {
          NotificationService.error('Enter a refund reason of at least 5 characters.');
          return;
        }
        NotificationService.confirm({
          title: 'Refund Captured Payment',
          message: 'This will request a real gateway refund and update payout holds. Continue?',
          confirmText: 'Issue Refund',
          danger: true
        }).then(function () {
          OrderService.requestRefund($scope.order.id, $scope.statusReason).then(function (result) {
            $scope.order = result.order;
            NotificationService.success('Refund request submitted: ' + result.refundId);
            loadAudit();
          }, function (error) {
            NotificationService.error(OrderService.getErrorMessage(error, 'Refund could not be submitted.'));
          });
        });
      };

      $scope.resolveCase = function (supportCase) {
        OrderService.resolveCase($scope.order.id, supportCase.id, supportCase.resolutionNote).then(function (updatedCase) {
          angular.extend(supportCase, updatedCase);
          NotificationService.success('Support case resolved.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not resolve this support case.'));
        });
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
      $scope.orders = [];
      if ($scope.customer) {
        OrderService.fetchAll().then(function (orders) {
          $scope.orders = orders.filter(function (order) { return order.customerId === $scope.customer.id; });
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load customer orders.');
        });
      }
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
    '$scope', 'DataService', 'ProductService',
    function ($scope, DataService, ProductService) {
      $scope.categories = DataService.get('categories', []);

      $scope.countFor = function (slug) {
        return ProductService.getByCategory(slug).length;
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
