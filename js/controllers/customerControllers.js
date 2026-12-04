(function () {
  'use strict';

  var app = angular.module('patolaApp');

  app.controller('CustomerDashboardCtrl', [
    '$scope', 'CustomerService', 'OrderService', 'WishlistService', 'DataService', 'AuthService',
    function ($scope, CustomerService, OrderService, WishlistService, DataService, AuthService) {
      $scope.user = AuthService.getCurrentUser();
      $scope.customer = CustomerService.getCurrentCustomer();
      var custId = $scope.customer ? $scope.customer.id : $scope.user.id;
      $scope.orders = OrderService.getByCustomer(custId);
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
      var u = AuthService.getCurrentUser();
      $scope.orders = OrderService.getByCustomer(u.customerId || u.id);
      $scope.statusFilter = '';

      $scope.filteredOrders = function () {
        if (!$scope.statusFilter) return $scope.orders;
        return $scope.orders.filter(function (o) { return o.status === $scope.statusFilter; });
      };
    }
  ]);

  app.controller('CustomerOrderDetailCtrl', [
    '$scope', '$routeParams', 'OrderService', 'SellerService',
    function ($scope, $routeParams, OrderService, SellerService) {
      $scope.order = OrderService.getById($routeParams.id);
      $scope.steps = ['New', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

      $scope.stepDone = function (step) {
        if (!$scope.order || $scope.order.status === 'Cancelled') return false;
        return $scope.steps.indexOf(step) <= $scope.steps.indexOf($scope.order.status);
      };

      $scope.sellerName = function (id) {
        var s = SellerService.getById(id);
        return s ? s.shopName : 'Verified Seller';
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
    '$scope', '$location', 'CartService', 'CustomerService', 'AuthService', 'OrderService', 'NotificationService',
    function ($scope, $location, CartService, CustomerService, AuthService, OrderService, NotificationService) {
      $scope.items = CartService.getItems();
      $scope.summary = function () { return CartService.getSummary(); };
      $scope.user = AuthService.getCurrentUser();
      $scope.customer = CustomerService.getCurrentCustomer() || CustomerService.getById('cust-1');
      $scope.savedAddresses = ($scope.customer && $scope.customer.addresses) ? $scope.customer.addresses : [];

      $scope.selectedAddressId = $scope.savedAddresses.length ? $scope.savedAddresses[0].id : 'custom';
      $scope.customAddress = {
        fullName: $scope.customer ? $scope.customer.name : 'Demo Buyer',
        phone: $scope.customer ? $scope.customer.phone : '+91 98790 11223',
        line1: '14 Heritage Courtyard Avenue',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380015'
      };

      $scope.paymentMethod = 'Simulated UPI';
      $scope.paymentOptions = [
        { id: 'Simulated UPI', label: 'Simulated UPI (GPay / PhonePe Demo)', icon: 'fa-mobile-screen' },
        { id: 'Simulated Credit/Debit Card', label: 'Simulated Credit / Debit Card', icon: 'fa-credit-card' },
        { id: 'Simulated NetBanking', label: 'Simulated NetBanking', icon: 'fa-building-columns' },
        { id: 'Simulated Cash on Delivery', label: 'Simulated Cash on Delivery', icon: 'fa-money-bill-wave' }
      ];

      $scope.selectAddress = function (id) {
        $scope.selectedAddressId = id;
      };

      $scope.placeOrder = function () {
        if (!$scope.items.length) {
          NotificationService.error('Your cart is empty.');
          return;
        }
        var address = $scope.customAddress;
        if ($scope.selectedAddressId !== 'custom') {
          var found = $scope.savedAddresses.filter(function (a) { return a.id === $scope.selectedAddressId; })[0];
          if (found) address = found;
        }
        if (!address.fullName || !address.line1 || !address.city || !address.pincode) {
          NotificationService.error('Please enter complete shipping address details.');
          return;
        }
        var order = OrderService.placeDemoOrder({
          customerId: $scope.customer ? $scope.customer.id : 'cust-1',
          address: address,
          paymentMethod: $scope.paymentMethod
        });
        if (order) {
          NotificationService.success('Demo order ' + order.id + ' placed!');
          $location.path('/payment-result');
        }
      };
    }
  ]);

  app.controller('PaymentResultCtrl', ['$scope', 'OrderService', 'AuthService', function ($scope, OrderService, AuthService) {
    $scope.order = OrderService.getLastOrder();
    $scope.user = AuthService.getCurrentUser();
  }]);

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
        NotificationService.success('Demo review published.');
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
