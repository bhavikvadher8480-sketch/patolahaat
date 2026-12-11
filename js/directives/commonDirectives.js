(function () {
  'use strict';

  angular.module('patolaApp')
    .directive('imgFallback', function () {
      return {
        restrict: 'A',
        link: function (scope, elem, attrs) {
          var fallback = attrs.imgFallback || 'assets/images/placeholder-patola.svg';
          elem.on('error', function () {
            if (elem.attr('src') !== fallback) {
              elem.attr('src', fallback);
            }
          });
        }
      };
    })
    .directive('fileRead', function () {
      return {
        restrict: 'A',
        scope: {
          onFilesRead: '&fileRead'
        },
        link: function (scope, elem) {
          elem.on('change', function (evt) {
            var files = evt.target.files;
            if (!files || !files.length) return;
            var results = [];
            var remaining = files.length;
            Array.prototype.forEach.call(files, function (file) {
              var reader = new FileReader();
              reader.onload = function (loadEvent) {
                results.push({ name: file.name, dataUrl: loadEvent.target.result });
                remaining--;
                if (remaining === 0) {
                  scope.$apply(function () {
                    scope.onFilesRead({ files: results });
                  });
                }
              };
              reader.readAsDataURL(file);
            });
            elem.val('');
          });
        }
      };
    })
    .directive('ratingStars', function () {
      return {
        restrict: 'E',
        scope: {
          value: '='
        },
        template:
          '<span class="rating-stars" aria-label="Rated {{value}} out of 5">' +
          '<i ng-repeat="n in [1,2,3,4,5] track by $index" class="fa-star" ng-class="n <= Math.round(value || 0) ? \'fa-solid\' : \'fa-regular\'"></i>' +
          '</span>',
        link: function (scope) {
          scope.Math = window.Math;
        }
      };
    })
    .directive('productCard', ['$rootScope', 'SellerService', 'WishlistService', 'CartService', 'NotificationService', '$location',
      function ($rootScope, SellerService, WishlistService, CartService, NotificationService, $location) {
        return {
          restrict: 'E',
          scope: {
            product: '='
          },
          template:
            '<article class="product-card">' +
              '<div class="product-card-media">' +
                '<a href="" ng-click="openQuickView($event)" aria-label="Inspect {{product.name}} full-screen">' +
                  '<img ng-src="{{product.image}}" alt="{{product.name}} – {{product.weavingType}} from {{product.origin}}" img-fallback loading="lazy">' +
                '</a>' +
                '<div class="product-card-badges">' +
                  '<span class="badge badge-gold" ng-if="product.weavingType">{{product.weavingType}}</span>' +
                  '<span class="badge badge-success" ng-if="(product | discountPct) > 0">{{product | discountPct}}% OFF</span>' +
                '</div>' +
                '<button type="button" class="product-card-wishlist" ng-class="{active: isWished()}" ng-click="toggleWish($event)" aria-label="Toggle wishlist for {{product.name}}">' +
                  '<i ng-class="isWished() ? \'fa-solid fa-heart\' : \'fa-regular fa-heart\'"></i>' +
                '</button>' +
                '<div class="product-card-overlay">' +
                  '<button type="button" class="quickview-trigger" ng-click="openQuickView($event)">' +
                    '<i class="fa-solid fa-expand"></i> Full-Screen View' +
                  '</button>' +
                  '<span class="overlay-stock-tag">{{stockLabel()}}</span>' +
                '</div>' +
              '</div>' +
              '<div class="product-card-body">' +
                '<div class="product-card-meta">' +
                  '<span>{{product.categoryName}}</span>' +
                  '<span><i class="fa-solid fa-star text-gold"></i> {{product.rating | number:1}}</span>' +
                '</div>' +
                '<h3 class="product-card-title"><a href="#!/product/{{product.id}}">{{product.name}}</a></h3>' +
                '<a class="product-card-seller" href="#!/seller/{{product.sellerId}}">' +
                  '<i class="fa-solid fa-certificate text-gold" style="font-size:10px;"></i> {{sellerName()}} &middot; {{product.origin}}' +
                '</a>' +
                '<div class="product-card-price-row">' +
                  '<span class="price-current">{{effectivePrice() | inr}}</span>' +
                  '<span class="price-original" ng-if="product.discountPrice && product.discountPrice < product.price">{{product.price | inr}}</span>' +
                '</div>' +
                '<div class="product-card-actions">' +
                  '<button type="button" class="btn btn-primary btn-sm" style="flex:1;" ng-click="quickAdd()" ng-disabled="product.stock <= 0">' +
                    '<i class="fa-solid fa-bag-shopping"></i> {{product.stock > 0 ? "Add to Cart" : "Sold Out"}}' +
                  '</button>' +
                  '<a href="#!/product/{{product.id}}" class="btn btn-secondary btn-sm" aria-label="View details for {{product.name}}">Details</a>' +
                '</div>' +
              '</div>' +
            '</article>',
          link: function (scope) {
            scope.sellerName = function () {
              var s = SellerService.getById(scope.product.sellerId);
              return s ? s.shopName : 'Verified Atelier';
            };
            scope.effectivePrice = function () {
              return (scope.product.discountPrice && scope.product.discountPrice > 0)
                ? scope.product.discountPrice
                : scope.product.price;
            };
            scope.stockLabel = function () {
              var st = Number(scope.product.stock || 0);
              if (st <= 0) return 'Out of Stock';
              if (st <= 2) return 'Only ' + st + ' Left';
              return 'Authentic · In Stock';
            };
            scope.isWished = function () {
              return WishlistService.contains(scope.product.id);
            };
            scope.toggleWish = function (event) {
              if (event) {
                event.preventDefault();
                event.stopPropagation();
              }
              var added = WishlistService.toggle(scope.product.id);
              NotificationService.success(added ? 'Saved to your wishlist.' : 'Removed from wishlist.');
            };
            scope.openQuickView = function (event) {
              if (event) {
                event.preventDefault();
                event.stopPropagation();
              }
              if ($rootScope.openQuickView) {
                $rootScope.openQuickView(scope.product);
              }
            };
            scope.quickAdd = function () {
              if (scope.product.stock <= 0) return;
              CartService.addItem(scope.product, 1);
              NotificationService.success('Added "' + scope.product.name + '" to your cart.');
            };
            scope.goDetail = function () {
              $location.path('/product/' + scope.product.id);
            };
          }
        };
      }
    ]);

  angular.module('patolaApp')
    .directive('silkDraggable', ['$parse', function ($parse) {
      return {
        restrict: 'A',
        link: function (scope, elem, attrs) {
          var getIndex = $parse(attrs.silkDraggable);
          var el = elem[0];
          function onDragStart(event) {
            var index = getIndex(scope);
            event.dataTransfer.setData('text/plain', String(index));
            event.dataTransfer.effectAllowed = 'copy';
            el.classList.add('is-dragging');
          }
          function onDragEnd(event) {
            var hovered = event && document.elementFromPoint(event.clientX, event.clientY);
            var dropTarget = hovered && hovered.closest && hovered.closest('[silk-drop-target]');
            if (dropTarget) {
              dropTarget.dispatchEvent(new CustomEvent('silkdrop', {
                bubbles: true,
                detail: { index: getIndex(scope) }
              }));
            }
            el.classList.remove('is-dragging');
          }
          el.addEventListener('dragstart', onDragStart);
          el.addEventListener('dragend', onDragEnd);
          scope.$on('$destroy', function () {
            el.removeEventListener('dragstart', onDragStart);
            el.removeEventListener('dragend', onDragEnd);
          });
        }
      };
    }])
    .directive('silkDropTarget', ['$parse', function ($parse) {
      return {
        restrict: 'A',
        link: function (scope, elem, attrs) {
          var el = elem[0];
          var getDropHandler = $parse(attrs.silkDropTarget);
          var invokeDrop = $parse(attrs.silkDropTarget + '(index)');
          var targetScope = scope;
          while (targetScope && !angular.isFunction(getDropHandler(targetScope))) {
            targetScope = targetScope.$parent;
          }
          function onDragOver(event) {
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
          }
          function onDragEnter(event) {
            event.preventDefault();
            el.classList.add('is-silk-drop-active');
          }
          function onDragLeave(event) {
            if (!event.relatedTarget || !el.contains(event.relatedTarget)) {
              el.classList.remove('is-silk-drop-active');
            }
          }
          function onDropEvent(event) {
            event.preventDefault();
            el.classList.remove('is-silk-drop-active');
            var value = event.dataTransfer && event.dataTransfer.getData('text/plain');
            if (!targetScope || !/^\d+$/.test(value || '')) return;
            var index = Number(value);
            scope.$applyAsync(function () {
              invokeDrop(targetScope, { index: index });
            });
          }
          function onSilkDrop(event) {
            var index = Number(event.detail && event.detail.index);
            if (!targetScope || !Number.isInteger(index)) return;
            scope.$applyAsync(function () {
              invokeDrop(targetScope, { index: index });
            });
          }
          el.addEventListener('dragover', onDragOver);
          el.addEventListener('dragenter', onDragEnter);
          el.addEventListener('dragleave', onDragLeave);
          el.addEventListener('drop', onDropEvent);
          el.addEventListener('silkdrop', onSilkDrop);
          scope.$on('$destroy', function () {
            el.removeEventListener('dragover', onDragOver);
            el.removeEventListener('dragenter', onDragEnter);
            el.removeEventListener('dragleave', onDragLeave);
            el.removeEventListener('drop', onDropEvent);
            el.removeEventListener('silkdrop', onSilkDrop);
            el.classList.remove('is-silk-drop-active');
          });
        }
      };
    }]);
})();
