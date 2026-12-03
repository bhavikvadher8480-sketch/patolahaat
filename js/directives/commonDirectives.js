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
    .directive('productCard', ['SellerService', 'WishlistService', 'CartService', 'NotificationService', '$location',
      function (SellerService, WishlistService, CartService, NotificationService, $location) {
        return {
          restrict: 'E',
          scope: {
            product: '='
          },
          template:
            '<article class="product-card" tilt-3d data-cursor="Inspect">' +
              '<div class="product-card-media">' +
                '<a href="#!/product/{{product.id}}">' +
                  '<img ng-src="{{product.image}}" alt="{{product.name}}" img-fallback loading="lazy">' +
                '</a>' +
                '<div class="product-card-badges">' +
                  '<span class="badge badge-gold" ng-if="product.weavingType">{{product.weavingType}}</span>' +
                  '<span class="badge badge-success" ng-if="(product | discountPct) > 0">{{product | discountPct}}% OFF</span>' +
                '</div>' +
                '<button type="button" class="product-card-wishlist" ng-class="{active: isWished()}" ng-click="toggleWish()" aria-label="Toggle wishlist for {{product.name}}">' +
                  '<i ng-class="isWished() ? \'fa-solid fa-heart\' : \'fa-regular fa-heart\'"></i>' +
                '</button>' +
              '</div>' +
              '<div class="product-card-body">' +
                '<div class="product-card-meta">' +
                  '<span>{{product.categoryName}}</span>' +
                  '<span><i class="fa-solid fa-star text-gold"></i> {{product.rating | number:1}}</span>' +
                '</div>' +
                '<h3 class="product-card-title"><a href="#!/product/{{product.id}}">{{product.name}}</a></h3>' +
                '<a class="product-card-seller" href="#!/seller/{{product.sellerId}}">{{sellerName()}}</a>' +
                '<div class="product-card-price-row">' +
                  '<span class="price-current">{{effectivePrice() | inr}}</span>' +
                  '<span class="price-original" ng-if="product.discountPrice && product.discountPrice < product.price">{{product.price | inr}}</span>' +
                '</div>' +
                '<div class="product-card-actions">' +
                  '<a href="#!/product/{{product.id}}" class="btn btn-secondary btn-sm" style="flex:1;">View Details</a>' +
                  '<button type="button" class="btn btn-primary btn-sm" ng-click="quickAdd()" ng-disabled="product.stock <= 0" aria-label="Add {{product.name}} to cart">' +
                    '<i class="fa-solid fa-bag-shopping"></i>' +
                  '</button>' +
                '</div>' +
              '</div>' +
            '</article>',
          link: function (scope) {
            scope.sellerName = function () {
              var s = SellerService.getById(scope.product.sellerId);
              return s ? s.shopName : 'Verified Seller';
            };
            scope.effectivePrice = function () {
              return (scope.product.discountPrice && scope.product.discountPrice > 0)
                ? scope.product.discountPrice
                : scope.product.price;
            };
            scope.isWished = function () {
              return WishlistService.contains(scope.product.id);
            };
            scope.toggleWish = function () {
              var added = WishlistService.toggle(scope.product.id);
              NotificationService.success(added ? 'Added to wishlist.' : 'Removed from wishlist.');
            };
            scope.quickAdd = function () {
              CartService.addItem(scope.product, 1);
              NotificationService.success('Added "' + scope.product.name + '" to cart.');
            };
            scope.goDetail = function () {
              $location.path('/product/' + scope.product.id);
            };
          }
        };
      }
    ]);
})();
