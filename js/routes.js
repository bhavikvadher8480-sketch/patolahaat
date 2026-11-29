(function () {
  'use strict';

  angular.module('patolaApp').config(['$routeProvider', '$locationProvider', function ($routeProvider, $locationProvider) {
    $locationProvider.hashPrefix('!');

    $routeProvider
      // A. PUBLIC WEBSITE (16 routes)
      .when('/', {
        templateUrl: 'views/public/home.html',
        controller: 'HomeCtrl',
        title: 'Home – Connecting Tradition with the World'
      })
      .when('/shop', {
        templateUrl: 'views/public/shop.html',
        controller: 'ShopCtrl',
        title: 'Explore Patola Shop'
      })
      .when('/product/:id', {
        templateUrl: 'views/public/product-detail.html',
        controller: 'ProductDetailCtrl',
        title: 'Product Details'
      })
      .when('/categories', {
        templateUrl: 'views/public/categories.html',
        controller: 'CategoriesCtrl',
        title: 'Categories'
      })
      .when('/category/:slug', {
        templateUrl: 'views/public/category-detail.html',
        controller: 'CategoryDetailCtrl',
        title: 'Category Collection'
      })
      .when('/sellers', {
        templateUrl: 'views/public/sellers.html',
        controller: 'SellersCtrl',
        title: 'Explore Sellers'
      })
      .when('/seller/:id', {
        templateUrl: 'views/public/seller-store.html',
        controller: 'SellerStoreCtrl',
        title: 'Seller Store'
      })
      .when('/about', {
        templateUrl: 'views/public/about.html',
        controller: 'StaticPublicCtrl',
        title: 'About Us'
      })
      .when('/contact', {
        templateUrl: 'views/public/contact.html',
        controller: 'ContactCtrl',
        title: 'Contact Us'
      })
      .when('/faq', {
        templateUrl: 'views/public/faq.html',
        controller: 'FaqCtrl',
        title: 'Frequently Asked Questions'
      })
      .when('/how-it-works', {
        templateUrl: 'views/public/how-it-works.html',
        controller: 'StaticPublicCtrl',
        title: 'How It Works'
      })
      .when('/become-a-seller', {
        templateUrl: 'views/public/become-a-seller.html',
        controller: 'StaticPublicCtrl',
        title: 'Become a Seller'
      })
      .when('/privacy-policy', {
        templateUrl: 'views/public/privacy-policy.html',
        controller: 'StaticPublicCtrl',
        title: 'Privacy Policy'
      })
      .when('/terms', {
        templateUrl: 'views/public/terms.html',
        controller: 'StaticPublicCtrl',
        title: 'Terms and Conditions'
      })
      .when('/refund-policy', {
        templateUrl: 'views/public/refund-policy.html',
        controller: 'StaticPublicCtrl',
        title: 'Return and Refund Policy'
      })
      .when('/shipping-policy', {
        templateUrl: 'views/public/shipping-policy.html',
        controller: 'StaticPublicCtrl',
        title: 'Shipping Policy'
      })

      // B. AUTHENTICATION PAGES (5 routes)
      .when('/login', {
        templateUrl: 'views/auth/login.html',
        controller: 'AuthCtrl',
        title: 'Sign In (Demo)'
      })
      .when('/register', {
        templateUrl: 'views/auth/register.html',
        controller: 'AuthCtrl',
        title: 'Customer Registration'
      })
      .when('/seller-register', {
        templateUrl: 'views/auth/seller-register.html',
        controller: 'AuthCtrl',
        title: 'Seller Registration'
      })
      .when('/forgot-password', {
        templateUrl: 'views/auth/forgot-password.html',
        controller: 'AuthCtrl',
        title: 'Forgot Password'
      })
      .when('/reset-password', {
        templateUrl: 'views/auth/reset-password.html',
        controller: 'AuthCtrl',
        title: 'Password Reset Demo'
      })

      // C. CUSTOMER PORTAL (11 routes)
      .when('/account', {
        templateUrl: 'views/customer/dashboard.html',
        controller: 'CustomerDashboardCtrl',
        requiredRole: 'customer',
        title: 'Customer Dashboard'
      })
      .when('/account/profile', {
        templateUrl: 'views/customer/profile.html',
        controller: 'CustomerProfileCtrl',
        requiredRole: 'customer',
        title: 'My Profile'
      })
      .when('/account/addresses', {
        templateUrl: 'views/customer/addresses.html',
        controller: 'CustomerAddressesCtrl',
        requiredRole: 'customer',
        title: 'My Addresses'
      })
      .when('/account/orders', {
        templateUrl: 'views/customer/orders.html',
        controller: 'CustomerOrdersCtrl',
        requiredRole: 'customer',
        title: 'My Orders'
      })
      .when('/account/orders/:id', {
        templateUrl: 'views/customer/order-detail.html',
        controller: 'CustomerOrderDetailCtrl',
        requiredRole: 'customer',
        title: 'Order Details'
      })
      .when('/account/wishlist', {
        templateUrl: 'views/customer/wishlist.html',
        controller: 'CustomerWishlistCtrl',
        requiredRole: 'customer',
        title: 'My Wishlist'
      })
      .when('/cart', {
        templateUrl: 'views/customer/cart.html',
        controller: 'CartCtrl',
        title: 'Shopping Cart'
      })
      .when('/checkout', {
        templateUrl: 'views/customer/checkout.html',
        controller: 'CheckoutCtrl',
        title: 'Simulated Checkout'
      })
      .when('/payment-result', {
        templateUrl: 'views/customer/payment-result.html',
        controller: 'PaymentResultCtrl',
        title: 'Payment Result Demo'
      })
      .when('/account/reviews', {
        templateUrl: 'views/customer/reviews.html',
        controller: 'CustomerReviewsCtrl',
        requiredRole: 'customer',
        title: 'My Product Reviews'
      })
      .when('/account/settings', {
        templateUrl: 'views/customer/settings.html',
        controller: 'CustomerSettingsCtrl',
        requiredRole: 'customer',
        title: 'Account Settings'
      })

      // D. SELLER PORTAL (14 routes)
      .when('/seller-dashboard', {
        templateUrl: 'views/seller/dashboard.html',
        controller: 'SellerDashboardCtrl',
        requiredRole: 'seller',
        title: 'Seller Dashboard'
      })
      .when('/seller-dashboard/products', {
        templateUrl: 'views/seller/products.html',
        controller: 'SellerProductsCtrl',
        requiredRole: 'seller',
        title: 'My Products'
      })
      .when('/seller-dashboard/products/add', {
        templateUrl: 'views/seller/product-form.html',
        controller: 'SellerProductFormCtrl',
        requiredRole: 'seller',
        title: 'Add New Product'
      })
      .when('/seller-dashboard/products/:id/edit', {
        templateUrl: 'views/seller/product-form.html',
        controller: 'SellerProductFormCtrl',
        requiredRole: 'seller',
        title: 'Edit Product'
      })
      .when('/seller-dashboard/products/:id', {
        templateUrl: 'views/seller/product-preview.html',
        controller: 'SellerProductPreviewCtrl',
        requiredRole: 'seller',
        title: 'Product Details Preview'
      })
      .when('/seller-dashboard/orders', {
        templateUrl: 'views/seller/orders.html',
        controller: 'SellerOrdersCtrl',
        requiredRole: 'seller',
        title: 'Manage Orders'
      })
      .when('/seller-dashboard/orders/:id', {
        templateUrl: 'views/seller/order-detail.html',
        controller: 'SellerOrderDetailCtrl',
        requiredRole: 'seller',
        title: 'Seller Order Details'
      })
      .when('/seller-dashboard/earnings', {
        templateUrl: 'views/seller/earnings.html',
        controller: 'SellerEarningsCtrl',
        requiredRole: 'seller',
        title: 'Seller Earnings'
      })
      .when('/seller-dashboard/transactions', {
        templateUrl: 'views/seller/transactions.html',
        controller: 'SellerTransactionsCtrl',
        requiredRole: 'seller',
        title: 'Transactions'
      })
      .when('/seller-dashboard/promotions', {
        templateUrl: 'views/seller/promotions.html',
        controller: 'SellerPromotionsCtrl',
        requiredRole: 'seller',
        title: 'Seller Promotions'
      })
      .when('/seller-dashboard/reviews', {
        templateUrl: 'views/seller/reviews.html',
        controller: 'SellerReviewsCtrl',
        requiredRole: 'seller',
        title: 'Customer Reviews'
      })
      .when('/seller-dashboard/profile', {
        templateUrl: 'views/seller/profile.html',
        controller: 'SellerProfileCtrl',
        requiredRole: 'seller',
        title: 'Shop Profile'
      })
      .when('/seller-dashboard/settings', {
        templateUrl: 'views/seller/settings.html',
        controller: 'SellerSettingsCtrl',
        requiredRole: 'seller',
        title: 'Shop Settings'
      })
      .when('/seller-dashboard/help', {
        templateUrl: 'views/seller/help.html',
        controller: 'SellerHelpCtrl',
        requiredRole: 'seller',
        title: 'Seller Help Center'
      })

      // E. ADMIN PORTAL (16 routes)
      .when('/admin', {
        templateUrl: 'views/admin/dashboard.html',
        controller: 'AdminDashboardCtrl',
        requiredRole: 'admin',
        title: 'Admin Dashboard'
      })
      .when('/admin/sellers', {
        templateUrl: 'views/admin/sellers.html',
        controller: 'AdminSellersCtrl',
        requiredRole: 'admin',
        title: 'Manage Sellers'
      })
      .when('/admin/sellers/:id', {
        templateUrl: 'views/admin/seller-detail.html',
        controller: 'AdminSellerDetailCtrl',
        requiredRole: 'admin',
        title: 'Seller Details'
      })
      .when('/admin/products', {
        templateUrl: 'views/admin/products.html',
        controller: 'AdminProductsCtrl',
        requiredRole: 'admin',
        title: 'Manage Products'
      })
      .when('/admin/products/:id', {
        templateUrl: 'views/admin/product-detail.html',
        controller: 'AdminProductDetailCtrl',
        requiredRole: 'admin',
        title: 'Product Review Details'
      })
      .when('/admin/orders', {
        templateUrl: 'views/admin/orders.html',
        controller: 'AdminOrdersCtrl',
        requiredRole: 'admin',
        title: 'Manage Orders'
      })
      .when('/admin/orders/:id', {
        templateUrl: 'views/admin/order-detail.html',
        controller: 'AdminOrderDetailCtrl',
        requiredRole: 'admin',
        title: 'Admin Order Details'
      })
      .when('/admin/customers', {
        templateUrl: 'views/admin/customers.html',
        controller: 'AdminCustomersCtrl',
        requiredRole: 'admin',
        title: 'Manage Customers'
      })
      .when('/admin/customers/:id', {
        templateUrl: 'views/admin/customer-detail.html',
        controller: 'AdminCustomerDetailCtrl',
        requiredRole: 'admin',
        title: 'Customer Details'
      })
      .when('/admin/commissions', {
        templateUrl: 'views/admin/commissions.html',
        controller: 'AdminCommissionsCtrl',
        requiredRole: 'admin',
        title: 'Commission Management'
      })
      .when('/admin/promotions', {
        templateUrl: 'views/admin/promotions.html',
        controller: 'AdminPromotionsCtrl',
        requiredRole: 'admin',
        title: 'Featured Listings'
      })
      .when('/admin/reports', {
        templateUrl: 'views/admin/reports.html',
        controller: 'AdminReportsCtrl',
        requiredRole: 'admin',
        title: 'Reports and Analytics'
      })
      .when('/admin/categories', {
        templateUrl: 'views/admin/categories.html',
        controller: 'AdminCategoriesCtrl',
        requiredRole: 'admin',
        title: 'Manage Categories'
      })
      .when('/admin/coupons', {
        templateUrl: 'views/admin/coupons.html',
        controller: 'AdminCouponsCtrl',
        requiredRole: 'admin',
        title: 'Manage Coupons'
      })
      .when('/admin/settings', {
        templateUrl: 'views/admin/settings.html',
        controller: 'AdminSettingsCtrl',
        requiredRole: 'admin',
        title: 'Platform Settings'
      })
      .when('/admin/profile', {
        templateUrl: 'views/admin/profile.html',
        controller: 'AdminProfileCtrl',
        requiredRole: 'admin',
        title: 'Admin Profile'
      })
      .otherwise({ redirectTo: '/' });
  }]);
})();
