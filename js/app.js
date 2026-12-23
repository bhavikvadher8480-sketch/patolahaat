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
    '$rootScope', '$scope', '$location', '$timeout', '$interval', 'AuthService', 'CartService', 'WishlistService', 'DataService', 'SellerService', 'ProductService', 'OrderService', 'NotificationService', 'PushNotificationService',
    function ($rootScope, $scope, $location, $timeout, $interval, AuthService, CartService, WishlistService, DataService, SellerService, ProductService, OrderService, NotificationService, PushNotificationService) {
      $scope.mobileDrawerOpen = false;
      $scope.portalSidebarOpen = false;
      $scope.openDropdown = '';
      $scope.globalSearch = '';
      $scope.toasts = NotificationService.toasts;
      $scope.modalState = NotificationService.modalState;
      var notifiedOrderEvents = {};
      var notificationPollFailed = false;

      function loadOrderNotifications() {
        if (!AuthService.isAuthenticated()) return;
        OrderService.fetchNotifications().then(function (notifications) {
          notificationPollFailed = false;
          notifications.filter(function (item) { return !item.readAt; }).slice(0, 5).reverse().forEach(function (item) {
            if (notifiedOrderEvents[item.id]) return;
            notifiedOrderEvents[item.id] = true;
            NotificationService.info(item.message, item.title);
            OrderService.markNotificationRead(item.id).then(angular.noop, function () {
              if (!notificationPollFailed) {
                notificationPollFailed = true;
                NotificationService.error('Could not mark an order notification as read.');
              }
            });
          });
        }, function (error) {
          if (!notificationPollFailed) {
            notificationPollFailed = true;
            NotificationService.error(OrderService.getErrorMessage(error, 'Could not load order notifications.'));
          }
        });
      }

      var notificationPoll = $interval(loadOrderNotifications, 60000);
      $scope.$on('$destroy', function () {
        $interval.cancel(notificationPoll);
      });

      // Global Full-Screen Patola Showroom / Rack Detail Experience
      $scope.rackSizes = [34, 36, 38, 40, 42];
      $scope.quickView = {
        open: false,
        product: null,
        seller: null,
        list: [],
        bgItems: [],
        index: 0,
        images: [],
        activeImage: '',
        activeIndex: 0,
        viewSide: 'front',
        hasBackView: false,
        selectedSize: null,
        sizePromptPulse: false,
        showAvailability: false
      };

      function loadQuickViewIndex(idx) {
        var list = $scope.quickView.list || [];
        if (!list.length) return;
        var safeIdx = ((idx % list.length) + list.length) % list.length;
        var prod = list[safeIdx];
        var rawImgs = (prod.rackGallery && prod.rackGallery.length)
          ? prod.rackGallery
          : ((prod.images && prod.images.length) ? prod.images : [prod.image]);
        var imgs = [];
        rawImgs.forEach(function (src) {
          if (src && imgs.indexOf(src) === -1) imgs.push(src);
        });
        if (!imgs.length && (prod.rackDisplayImage || prod.image)) imgs.push(prod.rackDisplayImage || prod.image);
        // Show this saree's design, standing model, and seated model views
        imgs = imgs.slice(0, 3);

        $scope.quickView.index = safeIdx;
        $scope.quickView.product = prod;
        $scope.quickView.seller = SellerService.getById(prod.sellerId);
        $scope.quickView.images = imgs;
        $scope.quickView.activeImage = imgs[0] || '';
        $scope.quickView.activeIndex = 0;
        $scope.quickView.archivalSource = prod.archivalSource || '';
        $scope.quickView.viewSide = 'front';
        $scope.quickView.hasBackView = imgs.length > 1;
        $scope.quickView.selectedSize = null;
        $scope.quickView.sizePromptPulse = false;
        $scope.quickView.showAvailability = false;
        $scope.quickView.bgItems = list.filter(function (p) { return p.id !== prod.id; }).slice(0, 6);
      }

      function runQuickViewEntrance(originRect) {
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) return;
        $timeout(function () {
          var frameEl = document.querySelector('.showroom-saree-frame');
          var detailsEl = document.querySelector('.showroom-product-details');
          if (!frameEl) return;

          if (originRect && originRect.width > 0 && originRect.height > 0) {
            var dest = frameEl.getBoundingClientRect();
            if (dest.width > 0 && dest.height > 0) {
              var dx = (originRect.left + originRect.width / 2) - (dest.left + dest.width / 2);
              var dy = (originRect.top + originRect.height / 2) - (dest.top + dest.height / 2);
              var scale = Math.max(0.28, Math.min(0.88, originRect.width / dest.width));
              frameEl.style.transition = 'none';
              frameEl.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0) scale(' + scale.toFixed(3) + ')';
              frameEl.style.opacity = '0.55';
              if (detailsEl) {
                detailsEl.style.transition = 'none';
                detailsEl.style.opacity = '0';
                detailsEl.style.transform = 'translate3d(0, 18px, 0)';
              }
              void frameEl.offsetWidth;
              window.requestAnimationFrame(function () {
                frameEl.style.transition = 'transform 0.54s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease';
                frameEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
                frameEl.style.opacity = '1';
                if (detailsEl) {
                  detailsEl.style.transition = 'opacity 0.42s ease 0.1s, transform 0.48s cubic-bezier(0.22, 1, 0.36, 1) 0.1s';
                  detailsEl.style.opacity = '1';
                  detailsEl.style.transform = 'translate3d(0, 0, 0)';
                }
              });
              return;
            }
          }

          frameEl.style.transition = 'none';
          frameEl.style.transform = 'translate3d(0, 26px, 0) scale(0.92)';
          frameEl.style.opacity = '0';
          void frameEl.offsetWidth;
          window.requestAnimationFrame(function () {
            frameEl.style.transition = 'transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease';
            frameEl.style.transform = 'translate3d(0, 0, 0) scale(1)';
            frameEl.style.opacity = '1';
          });
        }, 16);
      }

      function runQuickViewStep(dir) {
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) return;
        $timeout(function () {
          var visual = document.querySelector('.showroom-hanger-visual');
          if (!visual) return;
          visual.style.transition = 'none';
          visual.style.transform = 'translate3d(' + (dir * 28) + 'px, 0, 0) scale(0.98)';
          visual.style.opacity = '0.5';
          void visual.offsetWidth;
          window.requestAnimationFrame(function () {
            visual.style.transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease';
            visual.style.transform = 'translate3d(0, 0, 0) scale(1)';
            visual.style.opacity = '1';
          });
        }, 0);
      }

      $scope.openQuickView = function (product, productList, originRect) {
        if (!product) return;
        var list = (productList && productList.length)
          ? productList.slice()
          : ProductService.getAll(false, false);
        var idx = -1;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === product.id) { idx = i; break; }
        }
        if (idx === -1) {
          list.unshift(product);
          idx = 0;
        }
        $scope.quickView.list = list;
        loadQuickViewIndex(idx);
        $scope.quickView.open = true;
        runQuickViewEntrance(originRect);
      };
      $rootScope.openQuickView = $scope.openQuickView;

      // While the product box is open the rack behind it stays locked (no scroll, no clicks)
      $scope.$watch('quickView.open', function (isOpen) {
        document.body.classList.toggle('showroom-open', !!isOpen);
      });

      $scope.closeQuickView = function () {
        $scope.quickView.open = false;
      };

      $scope.prevQuickView = function () {
        loadQuickViewIndex($scope.quickView.index - 1);
        runQuickViewStep(-1);
      };

      $scope.nextQuickView = function () {
        loadQuickViewIndex($scope.quickView.index + 1);
        runQuickViewStep(1);
      };

      $scope.setQuickViewSide = function (side) {
        var imgs = $scope.quickView.images || [];
        if (side === 'back' && imgs.length > 1) {
          $scope.quickView.viewSide = 'back';
          $scope.quickView.activeImage = imgs[1];
        } else {
          $scope.quickView.viewSide = 'front';
          $scope.quickView.activeImage = imgs[0] || ($scope.quickView.product && ($scope.quickView.product.rackDisplayImage || $scope.quickView.product.image));
        }
      };

      $scope.selectQuickViewImage = function (img, idx) {
        $scope.quickView.activeImage = img;
        $scope.quickView.activeIndex = idx;
        $scope.quickView.viewSide = (idx === 1 && $scope.quickView.hasBackView) ? 'back' : 'front';
      };

      $scope.selectQuickViewSize = function (sz) {
        $scope.quickView.selectedSize = ($scope.quickView.selectedSize === sz) ? null : sz;
        $scope.quickView.sizePromptPulse = false;
      };

      $scope.toggleQuickViewAvailability = function () {
        $scope.quickView.showAvailability = !$scope.quickView.showAvailability;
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
        NotificationService.success('Added "' + p.name + '" to your bag.');
      };

      $scope.quickViewGoToProduct = function (p) {
        if (!p) return;
        $scope.closeQuickView();
        $location.path('/product/' + p.id);
      };

      // Subtle Antique Gold Scroll Progress Thread & Transparent Hero Header State
      $scope.isScrolled = false;
      var progressEl = document.getElementById('scroll-progress-thread');
      var scrollRafId = null;
      function flushScrollProgress() {
        scrollRafId = null;
        var y = window.scrollY || window.pageYOffset || 0;
        var scrolled = y > 48;
        if ($scope.isScrolled !== scrolled) {
          $scope.$applyAsync(function () {
            $scope.isScrolled = scrolled;
          });
        }
        if (!progressEl) return;
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
        progressEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }
      function updateScrollProgress() {
        if (scrollRafId !== null) return;
        scrollRafId = window.requestAnimationFrame(flushScrollProgress);
      }
      window.addEventListener('scroll', updateScrollProgress, { passive: true });

      // Close dropdowns or modals on Escape / navigate fullscreen showroom on Arrow keys
      function handleKeyDown(e) {
        if (e.key === 'Escape') {
          $scope.$applyAsync(function () {
            $scope.openDropdown = '';
            $scope.mobileDrawerOpen = false;
            $scope.quickView.open = false;
          });
        } else if ($scope.quickView.open && e.key === 'ArrowLeft') {
          $scope.$applyAsync(function () { $scope.prevQuickView(); });
        } else if ($scope.quickView.open && e.key === 'ArrowRight') {
          $scope.$applyAsync(function () { $scope.nextQuickView(); });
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
        if (scrollRafId !== null) window.cancelAnimationFrame(scrollRafId);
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

      $scope.isHomeRoute = function () {
        var path = $scope.currentPath();
        return path === '/' || path === '';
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
        AuthService.quickDemoLogin(role).then(function (res) {
          var user = res.user;
          $scope.closeAllMenus();
          NotificationService.success('Signed in as ' + role.charAt(0).toUpperCase() + role.slice(1) + ' (' + user.name + ').');
          $location.path(AuthService.redirectForRole(role)).search({});
        }, function (error) {
          var message = error && error.data && error.data.error
            ? error.data.error
            : 'Could not connect to the PatolaHaat server.';
          NotificationService.error(message, 'Sign In Failed');
        });
      };

      $scope.logout = function () {
        $scope.closeAllMenus();
        AuthService.logout().then(function () {
          NotificationService.info('You have been signed out.');
        }, function (error) {
          var message = error && error.data && error.data.error
            ? error.data.error
            : 'The server session could not be closed. Your local session has been cleared.';
          NotificationService.error(message, 'Sign Out Issue');
        });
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
        var currentUser = AuthService.getCurrentUser();
        if (currentUser && currentUser.role === 'seller') {
          PushNotificationService.connect(function (notification) {
            if (notification.refresh) {
              loadOrderNotifications();
            } else {
              NotificationService.info(notification.message, notification.title);
            }
          });
        } else {
          PushNotificationService.disconnect();
        }
        loadOrderNotifications();
        $timeout(function () {
          updateScrollProgress();
        }, 80);
      });
    }
  ]);
})();
