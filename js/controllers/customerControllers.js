(function () {
  'use strict';

  var app = angular.module('patolaApp');

  app.controller('CustomerDashboardCtrl', [
    '$scope', 'CustomerService', 'OrderService', 'WishlistService', 'DataService', 'AuthService',
    function ($scope, CustomerService, OrderService, WishlistService, DataService, AuthService) {
      $scope.user = AuthService.getCurrentUser();
      $scope.customer = CustomerService.getCurrentCustomer();
      var custId = $scope.customer ? $scope.customer.id : $scope.user.id;
      $scope.orders = [];
      OrderService.fetchAll().then(function (orders) {
        $scope.orders = orders;
      }, function (error) {
        $scope.orderError = OrderService.getErrorMessage(error, 'Could not load your orders.');
      });
      $scope.wishlistCount = WishlistService.getCount();
      $scope.addressCount = ($scope.customer && $scope.customer.addresses) ? $scope.customer.addresses.length : 0;
      $scope.myReviews = DataService.get('reviews', []).filter(function (r) { return r.customerId === custId; });
    }
  ]);

  app.controller('CustomerProfileCtrl', [
    '$scope', 'CustomerService', 'AuthService', 'NotificationService',
    function ($scope, CustomerService, AuthService, NotificationService) {
      var u = AuthService.getCurrentUser();
      $scope.customer = angular.copy(CustomerService.getCurrentCustomer() || {
        id: u.id, name: u.name, email: u.email, phone: '', city: 'Ahmedabad', state: 'Gujarat'
      });

      $scope.saveProfile = function () {
        CustomerService.updateCustomer($scope.customer.id, {
          name: $scope.customer.name,
          phone: $scope.customer.phone,
          city: $scope.customer.city,
          state: $scope.customer.state
        });
        NotificationService.success('Customer profile updated in LocalStorage.');
      };
    }
  ]);

  app.controller('CustomerAddressesCtrl', [
    '$scope', 'CustomerService', 'AuthService', 'NotificationService',
    function ($scope, CustomerService, AuthService, NotificationService) {
      var u = AuthService.getCurrentUser();
      var custId = u.customerId || u.id;
      $scope.customer = CustomerService.getById(custId);
      $scope.addresses = ($scope.customer && $scope.customer.addresses) ? $scope.customer.addresses : [];
      $scope.editing = false;
      $scope.addrForm = { label: 'Home', fullName: u.name, phone: '', line1: '', city: 'Ahmedabad', state: 'Gujarat', pincode: '', isDefault: false };

      $scope.editAddress = function (a) {
        $scope.editing = true;
        $scope.addrForm = angular.copy(a);
      };

      $scope.resetForm = function () {
        $scope.editing = false;
        $scope.addrForm = { label: 'Home', fullName: u.name, phone: '', line1: '', city: 'Ahmedabad', state: 'Gujarat', pincode: '', isDefault: false };
      };

      $scope.saveAddress = function () {
        if (!$scope.addrForm.fullName || !$scope.addrForm.line1 || !$scope.addrForm.city || !$scope.addrForm.pincode) {
          NotificationService.error('Please fill in all address fields.');
          return;
        }
        $scope.addresses = CustomerService.saveAddress(custId, angular.copy($scope.addrForm));
        $scope.resetForm();
        NotificationService.success('Address saved.');
      };

      $scope.removeAddress = function (addr) {
        NotificationService.confirm({
          title: 'Delete Address',
          message: 'Remove "' + addr.label + '" (' + addr.line1 + ') from your saved addresses?',
          confirmText: 'Delete',
          danger: true
        }).then(function () {
          $scope.addresses = CustomerService.deleteAddress(custId, addr.id);
          NotificationService.success('Address removed.');
        });
      };
    }
  ]);

  app.controller('CustomerOrdersCtrl', [
    '$scope', 'OrderService', 'AuthService',
    function ($scope, OrderService, AuthService) {
      $scope.orders = [];
      $scope.loadingOrders = true;
      $scope.orderError = '';
      $scope.statusFilter = '';
      $scope.statuses = ['New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit',
        'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested', 'Returned', 'Refunded', 'Delivery Failed'];

      $scope.reloadOrders = function () {
        $scope.loadingOrders = true;
        $scope.orderError = '';
        OrderService.fetchAll().then(function (orders) {
          $scope.orders = orders;
        }, function (error) {
          $scope.orderError = OrderService.getErrorMessage(error, 'Could not load your orders.');
        }).finally(function () {
          $scope.loadingOrders = false;
        });
      };
      $scope.reloadOrders();

      $scope.filteredOrders = function () {
        if (!$scope.statusFilter) return $scope.orders;
        return $scope.orders.filter(function (o) { return o.status === $scope.statusFilter; });
      };
    }
  ]);

  app.controller('CustomerOrderDetailCtrl', [
    '$scope', '$routeParams', 'OrderService', 'SellerService', 'NotificationService',
    function ($scope, $routeParams, OrderService, SellerService, NotificationService) {
      $scope.order = null;
      $scope.loadingOrder = true;
      $scope.orderError = '';
      $scope.trackingBusy = false;
      $scope.caseBusy = false;
      $scope.cases = [];
      $scope.caseError = '';
      $scope.caseForm = { subject: '', description: '' };
      $scope.caseFormOpen = false;
      $scope.messages = [];
      $scope.messageDraft = '';
      $scope.messageBusy = false;
      $scope.steps = [
        { status: 'New', label: 'Order Placed' },
        { status: 'Confirmed', label: 'Order Confirmed' },
        { status: 'Processing', label: 'Processing' },
        { status: 'Packed', label: 'Packed' },
        { status: 'Shipped', label: 'Shipped' },
        { status: 'In Transit', label: 'In Transit' },
        { status: 'Out for Delivery', label: 'Out for Delivery' },
        { status: 'Delivered', label: 'Delivered' }
      ];
      OrderService.fetchById($routeParams.id).then(function (order) {
        $scope.order = order;
      }, function (error) {
        $scope.orderError = OrderService.getErrorMessage(error, 'Could not load order details.');
      }).finally(function () {
        $scope.loadingOrder = false;
      });
      OrderService.fetchCases($routeParams.id).then(function (cases) {
        $scope.cases = cases;
      }, function (error) {
        $scope.cases = [];
        $scope.caseError = OrderService.getErrorMessage(error, 'Could not load support cases.');
      });
      OrderService.fetchMessages($routeParams.id).then(function (messages) {
        $scope.messages = messages;
      }, function () {
        $scope.messages = [];
      });

      $scope.stepDone = function (step) {
        if (!$scope.order || $scope.order.status === 'Cancelled') return false;
        if (['Return Requested', 'Returned', 'Refunded', 'Delivery Failed'].indexOf($scope.order.status) !== -1) {
          return $scope.order.trackingEvents.some(function (event) { return event.status === step.status; });
        }
        if (step.status === 'Delivered') {
          return $scope.order.hasVerifiedDelivery || $scope.order.adminDeliveryOverride;
        }
        var progress = $scope.steps.map(function (item) { return item.status; });
        return progress.indexOf(step.status) <= progress.indexOf($scope.order.status);
      };

      $scope.stepEvent = function (step) {
        if (!$scope.order) return null;
        var matches = $scope.order.trackingEvents.filter(function (event) {
          return event.status === step.status;
        });
        return matches.length ? matches[matches.length - 1] : null;
      };

      $scope.sellerName = function (id) {
        var s = SellerService.getById(id);
        return s ? s.shopName : 'Verified Seller';
      };

      $scope.refreshTracking = function () {
        if (!$scope.order || $scope.trackingBusy) return;
        $scope.trackingBusy = true;
        OrderService.refreshTracking($scope.order.id).then(function (result) {
          $scope.order = result.order;
          NotificationService.info(result.changed ? 'Courier tracking information updated.' : 'No new courier tracking update was available.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not refresh courier tracking.'));
        }).finally(function () {
          $scope.trackingBusy = false;
        });
      };

      $scope.sendMessage = function () {
        if (!$scope.order || $scope.messageBusy || !$scope.messageDraft.trim()) return;
        $scope.messageBusy = true;
        OrderService.sendMessage($scope.order.id, $scope.messageDraft.trim()).then(function (message) {
          $scope.messages.push(message);
          $scope.messageDraft = '';
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not send the private message.'));
        }).finally(function () {
          $scope.messageBusy = false;
        });
      };

      $scope.submitSupportCase = function () {
        if (!$scope.order || $scope.caseBusy) return;
        $scope.caseBusy = true;
        OrderService.openCase($scope.order.id, $scope.caseForm).then(function (supportCase) {
          $scope.cases.unshift(supportCase);
          $scope.caseForm = { subject: '', description: '' };
          $scope.caseFormOpen = false;
          NotificationService.success('Your order support request has been sent to PatolaHaat.');
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not send your support request.'));
        }).finally(function () {
          $scope.caseBusy = false;
        });
      };
    }
  ]);

  app.controller('CustomerWishlistCtrl', [
    '$scope', 'WishlistService', 'CartService', 'NotificationService',
    function ($scope, WishlistService, CartService, NotificationService) {
      $scope.reload = function () {
        $scope.items = WishlistService.getProducts();
      };
      $scope.reload();

      $scope.moveToCart = function (prod) {
        CartService.addItem(prod, 1);
        WishlistService.remove(prod.id);
        $scope.reload();
        NotificationService.success('Moved "' + prod.name + '" to cart.');
      };

      $scope.removeWish = function (prod) {
        WishlistService.remove(prod.id);
        $scope.reload();
        NotificationService.info('Removed from wishlist.');
      };
    }
  ]);

  app.controller('CartCtrl', [
    '$scope', 'CartService', 'SellerService', 'DataService', 'NotificationService',
    function ($scope, CartService, SellerService, DataService, NotificationService) {
      $scope.couponInput = '';
      $scope.couponError = '';
      $scope.availableCoupons = DataService.get('coupons', []).filter(function (c) { return c.active; });

      function refreshCart() {
        $scope.cartItems = CartService.getItems();
        $scope.cartSummary = CartService.getSummary();
      }
      refreshCart();

      $scope.items = function () { return $scope.cartItems; };
      $scope.summary = function () { return $scope.cartSummary; };

      $scope.sellerName = function (id) {
        var s = SellerService.getById(id);
        return s ? s.shopName : 'PatolaHaat Seller';
      };

      $scope.updateQty = function (productId, nextQty) {
        CartService.updateQty(productId, nextQty);
        refreshCart();
      };

      $scope.removeItem = function (item) {
        NotificationService.confirm({
          title: 'Remove Item',
          message: 'Remove "' + item.productName + '" from your shopping cart?',
          confirmText: 'Remove',
          danger: true
        }).then(function () {
          CartService.removeItem(item.productId);
          refreshCart();
          NotificationService.info('Item removed from cart.');
        });
      };

      $scope.applyCoupon = function (codeOverride) {
        $scope.couponError = '';
        var code = codeOverride || $scope.couponInput;
        if (!code) {
          $scope.couponError = 'Enter a coupon code.';
          return;
        }
        var res = CartService.applyCoupon(code);
        if (!res.ok) {
          $scope.couponError = res.message;
          return;
        }
        $scope.couponInput = '';
        refreshCart();
        NotificationService.success('Coupon ' + res.coupon.code + ' applied!');
      };

      $scope.removeCoupon = function () {
        CartService.removeCoupon();
        refreshCart();
        NotificationService.info('Coupon removed.');
      };
    }
  ]);

  app.controller('CheckoutCtrl', [
    '$scope', '$location', 'CartService', 'CustomerService', 'NotificationService', 'OrderService',
    function ($scope, $location, CartService, CustomerService, NotificationService, OrderService) {
      $scope.items = CartService.getItems();
      $scope.summary = function () { return CartService.getSummary(); };
      $scope.customer = CustomerService.getCurrentCustomer() || CustomerService.getById('cust-1');
      $scope.savedAddresses = ($scope.customer && $scope.customer.addresses) ? $scope.customer.addresses : [];
      $scope.paymentBusy = false;

      $scope.selectedAddressId = $scope.savedAddresses.length ? $scope.savedAddresses[0].id : 'custom';
      $scope.customAddress = {
        fullName: $scope.customer ? $scope.customer.name : 'Demo Buyer',
        phone: $scope.customer ? $scope.customer.phone : '+91 98790 11223',
        line1: '14 Heritage Courtyard Avenue',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380015'
      };

      $scope.selectAddress = function (id) {
        $scope.selectedAddressId = id;
      };

      $scope.placeOrder = function () {
        if ($scope.paymentBusy || !$scope.items.length) return;
        var address = $scope.selectedAddressId === 'custom'
          ? angular.copy($scope.customAddress)
          : $scope.savedAddresses.filter(function (item) { return item.id === $scope.selectedAddressId; })[0];
        if (!address) {
          NotificationService.error('Select or enter a complete shipping address.');
          return;
        }
        address.postcode = address.postcode || address.pincode;
        $scope.paymentBusy = true;
        OrderService.createOrder({
          address: address,
          couponCode: $scope.summary().coupon ? $scope.summary().coupon.code : ''
        }).then(function (orders) {
          var gateway = window.__lastCheckoutGateway;
          if (!gateway || !window.Razorpay) {
            NotificationService.error('Secure payment checkout could not be opened. No payment was taken.');
            $scope.paymentBusy = false;
            return;
          }
          var options = {
            key: gateway.keyId,
            amount: gateway.amount,
            currency: gateway.currency,
            name: 'PatolaHaat',
            description: 'Patola marketplace order',
            order_id: gateway.orderId,
            handler: function () {
              CartService.clearCart();
              $location.path('/payment-result').search({ status: 'pending' });
              $scope.$applyAsync();
            },
            modal: {
              ondismiss: function () {
                $scope.paymentBusy = false;
                $scope.$applyAsync();
              }
            },
            prefill: {
              name: address.fullName,
              contact: address.phone,
              email: $scope.customer ? $scope.customer.email : ''
            },
            theme: { color: '#581C32' }
          };
          new window.Razorpay(options).open();
        }, function (error) {
          NotificationService.error(OrderService.getErrorMessage(error, 'Could not create the secure checkout.'));
          $scope.paymentBusy = false;
        });
      };
    }
  ]);

  app.controller('CustomerReviewsCtrl', [
    '$scope', 'DataService', 'ProductService', 'AuthService', 'NotificationService',
    function ($scope, DataService, ProductService, AuthService, NotificationService) {
      var u = AuthService.getCurrentUser();
      var custId = u.customerId || u.id;
      $scope.products = ProductService.getAll(false);
      $scope.form = { productId: $scope.products.length ? $scope.products[0].id : '', rating: 5, title: '', comment: '' };

      $scope.reload = function () {
        $scope.reviews = DataService.get('reviews', []).filter(function (r) { return r.customerId === custId; });
      };
      $scope.reload();

      $scope.productName = function (pid) {
        var p = ProductService.getById(pid);
        return p ? p.name : pid;
      };

      $scope.submitReview = function () {
        if (!$scope.form.productId || !$scope.form.title || !$scope.form.comment) {
          NotificationService.error('Complete all review fields.');
          return;
        }
        var p = ProductService.getById($scope.form.productId);
        ProductService.addReview({
          productId: $scope.form.productId,
          sellerId: p ? p.sellerId : 'seller-1',
          customerId: custId,
          customerName: u.name,
          rating: Number($scope.form.rating),
          title: $scope.form.title,
          comment: $scope.form.comment
        });
        $scope.form.title = '';
        $scope.form.comment = '';
        $scope.reload();
        NotificationService.success('Review published.');
      };
    }
  ]);

  app.controller('CustomerSettingsCtrl', ['$scope', 'AuthService', 'StorageService', 'NotificationService', function ($scope, AuthService, StorageService, NotificationService) {
    $scope.user = AuthService.getCurrentUser();
    $scope.prefs = StorageService.get('cust_prefs_' + $scope.user.id, {
      orderUpdates: true,
      newCollections: true,
      priceDrops: false
    });

    $scope.savePrefs = function () {
      StorageService.set('cust_prefs_' + $scope.user.id, $scope.prefs);
      NotificationService.success('Notification preferences saved locally.');
    };
  }]);
})();
