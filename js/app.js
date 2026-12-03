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
            NotificationService.warning('Please sign in with a ' + requiredRole + ' demo account to access that portal.', 'Simulated Role Guard');
            $location.path('/login').search({ role: requiredRole, next: $location.path() });
          }
        }
      });

      $rootScope.$on('$routeChangeSuccess', function (event, current) {
        if (current && current.$$route && current.$$route.title) {
          document.title = current.$$route.title + ' | PatolaHaat';
        } else {
          document.title = 'PatolaHaat – Connecting Tradition with the World';
        }
        window.scrollTo(0, 0);
      });
    }
  ]);

  app.controller('MainCtrl', [
    '$scope', '$location', '$timeout', 'AuthService', 'CartService', 'WishlistService', 'DataService', 'NotificationService',
    function ($scope, $location, $timeout, AuthService, CartService, WishlistService, DataService, NotificationService) {
      $scope.mobileDrawerOpen = false;
      $scope.portalSidebarOpen = false;
      $scope.globalSearch = '';
      $scope.toasts = NotificationService.toasts;
      $scope.modalState = NotificationService.modalState;

      // Session-once cinematic preloader
      var seenPreloader = false;
      try { seenPreloader = !!window.sessionStorage.getItem('patolahaat_preloader_seen'); } catch (e) { /* ignore */ }
      $scope.showPreloader = !seenPreloader;
      $scope.preloaderClosing = false;

      $scope.skipPreloader = function () {
        if (!$scope.showPreloader || $scope.preloaderClosing) return;
        $scope.preloaderClosing = true;
        try { window.sessionStorage.setItem('patolahaat_preloader_seen', '1'); } catch (e) { /* ignore */ }
        $timeout(function () {
          $scope.showPreloader = false;
        }, 620);
      };

      if ($scope.showPreloader) {
        $timeout(function () {
          $scope.skipPreloader();
        }, 1250);
      }

      // Golden thread scroll progress bar
      var progressEl = document.getElementById('scroll-progress-thread');
      function updateScrollProgress() {
        if (!progressEl) return;
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
        progressEl.style.width = pct.toFixed(2) + '%';
      }
      window.addEventListener('scroll', updateScrollProgress, { passive: true });

      // Ambient luxury cursor (fine pointers only)
      var dot = document.getElementById('cursor-dot');
      var ring = document.getElementById('cursor-ring');
      if (dot && ring && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        var mx = -100, my = -100, rx = -100, ry = -100;
        var cursorVisible = false;

        window.addEventListener('pointermove', function (e) {
          mx = e.clientX;
          my = e.clientY;
          if (!cursorVisible) {
            cursorVisible = true;
            dot.classList.add('active');
            ring.classList.add('active');
          }
          dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';

          var target = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
          if (target) {
            ring.classList.add('expanded');
            ring.textContent = target.getAttribute('data-cursor') || '';
          } else {
            ring.classList.remove('expanded');
            ring.textContent = '';
          }
        }, { passive: true });

        (function followRing() {
          rx += (mx - rx) * 0.16;
          ry += (my - ry) * 0.16;
          ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
          window.requestAnimationFrame(followRing);
        })();
      }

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
          NotificationService.success('Signed in as Demo ' + role.charAt(0).toUpperCase() + role.slice(1) + ' (' + user.name + ').');
          $location.path(AuthService.redirectForRole(role)).search({});
        }
      };

      $scope.logout = function () {
        $scope.closeAllMenus();
        AuthService.logout();
        NotificationService.info('You have been signed out of the demo session.');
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
        $timeout(function () {
          updateScrollProgress();
          if (window.ScrollTrigger) {
            window.ScrollTrigger.refresh();
          }
        }, 120);
      });
    }
  ]);
})();
