(function () {
  'use strict';

  var app = angular.module('patolaApp', ['ngRoute', 'ngAnimate']);

  app.run(['$rootScope', '$location', 'AuthService', 'DataService', 'NotificationService',
    function ($rootScope, $location, AuthService, DataService, NotificationService) {
      DataService.ensureSeeded();

      $rootScope.$on('$routeChangeStart', function (event, next) {
        if (!next || !next.$$route) return;
        var requiredRole = next.$$route.requiredRole;
        if (requiredRole) {
          var user = AuthService.getCurrentUser();
          if (!user || user.role !== requiredRole) {
            event.preventDefault();
            NotificationService.warning('Please sign in with a ' + requiredRole + ' account to access that portal.', 'Account Access');
            $location.path('/login').search({ role: requiredRole, next: $location.path() });
          }
        }
      });

      $rootScope.$on('$routeChangeSuccess', function (event, current) {
        if (current && current.$$route && current.$$route.title) {
          document.title = current.$$route.title + ' | PatolaHaat';
        } else {
          document.title = 'PatolaHaat – India\'s Patola Marketplace';
        }
        window.scrollTo(0, 0);
      });
    }
  ]);

  app.controller('MainCtrl', [
    '$rootScope', '$scope', '$location', '$timeout', 'AuthService', 'CartService', 'WishlistService', 'DataService', 'SellerService', 'ProductService', 'NotificationService',
    function ($rootScope, $scope, $location, $timeout, AuthService, CartService, WishlistService, DataService, SellerService, ProductService, NotificationService) {
      $scope.mobileDrawerOpen = false;
      $scope.portalSidebarOpen = false;
      $scope.openDropdown = '';
      $scope.globalSearch = '';
      $scope.toasts = NotificationService.toasts;
      $scope.modalState = NotificationService.modalState;

      // Global Quick View Modal State
      $scope.quickView = {
        open: false,
        product: null,
        seller: null
      };

      $scope.openQuickView = function (product) {
        if (!product) return;
        $scope.quickView.product = product;
        $scope.quickView.seller = SellerService.getById(product.sellerId);
        $scope.quickView.open = true;
      };
      $rootScope.openQuickView = $scope.openQuickView;

      $scope.closeQuickView = function () {
        $scope.quickView.open = false;
      };

      $scope.quickViewEffectivePrice = function (p) {
        return p ? ProductService.effectivePrice(p) : 0;
      };

      $scope.quickViewIsWished = function (p) {
        return p ? WishlistService.contains(p.id) : false;
      };

      $scope.quickViewToggleWish = function (p) {
        if (!p) return;
        var added = WishlistService.toggle(p.id);
        NotificationService.success(added ? 'Saved to your wishlist.' : 'Removed from wishlist.');
      };

      $scope.quickViewAddToCart = function (p) {
        if (!p || p.stock <= 0) return;
        CartService.addItem(p, 1);
        NotificationService.success('Added "' + p.name + '" to your cart.');
      };

      $scope.quickViewGoToProduct = function (p) {
        if (!p) return;
        $scope.closeQuickView();
        $location.path('/product/' + p.id);
      };

      // Subtle Antique Gold Scroll Progress Thread
      var progressEl = document.getElementById('scroll-progress-thread');
      function updateScrollProgress() {
        if (!progressEl) return;
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
        progressEl.style.width = pct.toFixed(2) + '%';
      }
      window.addEventListener('scroll', updateScrollProgress, { passive: true });

      // Close dropdowns or modals on Escape / outside click
      function handleKeyDown(e) {
        if (e.key === 'Escape') {
          $scope.$applyAsync(function () {
            $scope.openDropdown = '';
            $scope.mobileDrawerOpen = false;
            $scope.quickView.open = false;
          });
        }
      }
      function handleDocClick(e) {
        if ($scope.openDropdown && e.target && e.target.closest && !e.target.closest('.nav-dropdown-wrap')) {
          $scope.$applyAsync(function () {
            $scope.openDropdown = '';
          });
        }
      }
      window.addEventListener('keydown', handleKeyDown);
      document.addEventListener('click', handleDocClick);
      $scope.$on('$destroy', function () {
        window.removeEventListener('scroll', updateScrollProgress);
        window.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('click', handleDocClick);
      });

      $scope.toggleDropdown = function (name, event) {
        if (event) {
          event.stopPropagation();
        }
        $scope.openDropdown = ($scope.openDropdown === name) ? '' : name;
      };

      $scope.closeDropdowns = function () {
        $scope.openDropdown = '';
      };

      $scope.navCategories = DataService.get('categories', []);

      $scope.dismissToast = function (id) {
        NotificationService.dismiss(id);
      };

      $scope.confirmModal = function (res) {
        NotificationService.resolveConfirm(res);
      };

      $scope.settings = function () {
        return DataService.getSettings();
      };

      $scope.currentUser = function () {
        return AuthService.getCurrentUser();
      };

      $scope.cartCount = function () {
        return CartService.getCount();
      };

      $scope.wishlistCount = function () {
        return WishlistService.getCount();
      };

      $scope.currentPath = function () {
        return $location.path() || '/';
      };

      $scope.isActiveRoute = function (prefix, exact) {
        var path = $scope.currentPath();
        if (exact) return path === prefix;
        return path === prefix || path.indexOf(prefix + '/') === 0;
      };

      $scope.layoutMode = function () {
        var path = $scope.currentPath();
        if (path === '/admin' || path.indexOf('/admin/') === 0) return 'admin';
        if (path === '/seller-dashboard' || path.indexOf('/seller-dashboard/') === 0) return 'seller';
        if (path === '/account' || path.indexOf('/account/') === 0) return 'customer';
        return 'public';
      };

      $scope.toggleMobileDrawer = function (val) {
        $scope.mobileDrawerOpen = angular.isDefined(val) ? val : !$scope.mobileDrawerOpen;
      };

      $scope.togglePortalSidebar = function (val) {
        $scope.portalSidebarOpen = angular.isDefined(val) ? val : !$scope.portalSidebarOpen;
      };

      $scope.closeAllMenus = function () {
        $scope.mobileDrawerOpen = false;
        $scope.portalSidebarOpen = false;
        $scope.openDropdown = '';
        $scope.quickView.open = false;
      };

      $scope.submitGlobalSearch = function () {
        var q = ($scope.globalSearch || '').trim();
        $scope.mobileDrawerOpen = false;
        $location.path('/shop').search(q ? { q: q } : {});
      };

      $scope.quickSwitchRole = function (role) {
        var user = AuthService.quickDemoLogin(role);
        if (user) {
          $scope.closeAllMenus();
          NotificationService.success('Signed in as ' + role.charAt(0).toUpperCase() + role.slice(1) + ' (' + user.name + ').');
          $location.path(AuthService.redirectForRole(role)).search({});
        }
      };

      $scope.logout = function () {
        $scope.closeAllMenus();
        AuthService.logout();
        NotificationService.info('You have been signed out.');
      };

      $scope.goToAccount = function () {
        var u = AuthService.getCurrentUser();
        if (!u) {
          $location.path('/login');
          return;
        }
        $location.path(AuthService.redirectForRole(u.role));
      };

      $scope.$on('$routeChangeSuccess', function () {
        $scope.closeAllMenus();
        $scope.navCategories = DataService.get('categories', []);
        $timeout(function () {
          updateScrollProgress();
        }, 80);
      });
    }
  ]);
})();
