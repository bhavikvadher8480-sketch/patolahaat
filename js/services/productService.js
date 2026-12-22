(function () {
  'use strict';

  angular.module('patolaApp').factory('ProductService', ['DataService', '$http', function (DataService, $http) {
    function getAll(includeUnapproved, includeCompanions) {
      var list = DataService.get('products', []);
      return list.filter(function (p) {
        if (!includeCompanions && p.isLookCompanion) return false;
        if (!includeUnapproved && p.status !== 'approved') return false;
        return true;
      });
    }

    function getById(id) {
      var list = DataService.get('products', []);
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    }

    function getBySeller(sellerId, includeUnapproved) {
      return getAll(includeUnapproved).filter(function (p) {
        return p.sellerId === sellerId;
      });
    }

    function getByCategory(slug) {
      return getAll(false).filter(function (p) {
        return p.categorySlug === slug;
      });
    }

    function getFeatured() {
      var all = getAll(false);
      var featuredIds = DataService.get('featuredIds', []);
      var byIds = all.filter(function (p) { return featuredIds.indexOf(p.id) !== -1; });
      if (byIds.length >= 4) return byIds;
      return all.filter(function (p) { return p.featured; }).slice(0, 8);
    }

    function getBestSellers(limit) {
      var all = getAll(false).slice();
      all.sort(function (a, b) {
        return (b.popularity || 0) - (a.popularity || 0);
      });
      return all.slice(0, limit || 4);
    }

    function getNewArrivals(limit, excludeIds) {
      var exclude = excludeIds || [];
      var all = getAll(false).filter(function (p) {
        return exclude.indexOf(p.id) === -1;
      });
      all.sort(function (a, b) {
        return String(b.createdAt).localeCompare(String(a.createdAt));
      });
      return all.slice(0, limit || 4);
    }

    function effectivePrice(p) {
      return (p.discountPrice && p.discountPrice > 0) ? p.discountPrice : p.price;
    }

    function saveProduct(prod) {
      var payload = {
        name: prod.name,
        description: prod.description,
        categorySlug: prod.categorySlug,
        categoryName: prod.categoryName,
        price: Number(prod.price),
        discountPrice: prod.discountPrice == null ? null : Number(prod.discountPrice),
        stock: Number(prod.stock || 0),
        active: prod.active !== false,
        image: prod.image,
        images: prod.images
      };
      var request = prod.id
        ? $http.patch('/api/seller/products/' + encodeURIComponent(prod.id), payload)
        : $http.post('/api/seller/products', payload);
      return request.then(function (response) { return response.data.product; });
    }

    function deleteProduct(id) {
      return $http.delete('/api/seller/products/' + encodeURIComponent(id));
    }

    function updateStatus(id, status) {
      var list = DataService.get('products', []);
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
          list[i].status = status;
          break;
        }
      }
      DataService.set('products', list);
    }

    function toggleFeatured(id) {
      var list = DataService.get('products', []);
      var featuredIds = DataService.get('featuredIds', []);
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
          list[i].featured = !list[i].featured;
          if (list[i].featured && featuredIds.indexOf(id) === -1) featuredIds.push(id);
          if (!list[i].featured) featuredIds = featuredIds.filter(function (fid) { return fid !== id; });
          break;
        }
      }
      DataService.set('products', list);
      DataService.set('featuredIds', featuredIds);
    }

    function getReviewsForProduct(productId) {
      return DataService.get('reviews', []).filter(function (r) {
        return r.productId === productId;
      });
    }

    function addReview(review) {
      var reviews = DataService.get('reviews', []);
      var item = angular.extend({
        id: window.PatolaUtils.uid('rev'),
        date: new Date().toISOString().slice(0, 10)
      }, review);
      reviews.unshift(item);
      DataService.set('reviews', reviews);

      // Update product rating
      var prodReviews = reviews.filter(function (r) { return r.productId === review.productId; });
      var avg = prodReviews.reduce(function (sum, r) { return sum + Number(r.rating || 5); }, 0) / (prodReviews.length || 1);
      var products = DataService.get('products', []);
      for (var i = 0; i < products.length; i++) {
        if (products[i].id === review.productId) {
          products[i].rating = Math.round(avg * 10) / 10;
          products[i].reviewCount = prodReviews.length;
          break;
        }
      }
      DataService.set('products', products);
      return item;
    }

    function getCompanions() {
      return DataService.get('products', []).filter(function (p) {
        return !!p.isLookCompanion && p.status === 'approved';
      });
    }

    return {
      getAll: getAll,
      fetchAll: function (options) {
        var params = options || {};
        return $http.get('/api/products', { params: params })
          .then(function (response) { return response.data.products; });
      },
      fetchById: function (id) {
        return $http.get('/api/products/' + encodeURIComponent(id))
          .then(function (response) { return response.data.product; });
      },
      getCompanions: getCompanions,
      getById: getById,
      getBySeller: getBySeller,
      getByCategory: getByCategory,
      getFeatured: getFeatured,
      getBestSellers: getBestSellers,
      getNewArrivals: getNewArrivals,
      effectivePrice: effectivePrice,
      saveProduct: saveProduct,
      deleteProduct: deleteProduct,
      updateStatus: updateStatus,
      toggleFeatured: toggleFeatured,
      getReviewsForProduct: getReviewsForProduct,
      addReview: addReview
    };
  }]);
})();
