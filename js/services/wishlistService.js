(function () {
  'use strict';

  angular.module('patolaApp').factory('WishlistService', ['DataService', 'ProductService', function (DataService, ProductService) {
    function getIds() {
      return DataService.get('wishlist', []);
    }

    function contains(productId) {
      return getIds().indexOf(productId) !== -1;
    }

    function toggle(productId) {
      var ids = getIds();
      var idx = ids.indexOf(productId);
      var added = false;
      if (idx === -1) {
        ids.unshift(productId);
        added = true;
      } else {
        ids.splice(idx, 1);
      }
      DataService.set('wishlist', ids);
      return added;
    }

    function remove(productId) {
      var ids = getIds().filter(function (id) { return id !== productId; });
      DataService.set('wishlist', ids);
    }

    function getProducts() {
      var ids = getIds();
      return ids.map(function (id) { return ProductService.getById(id); }).filter(Boolean);
    }

    function getCount() {
      return getIds().length;
    }

    return {
      getIds: getIds,
      contains: contains,
      toggle: toggle,
      remove: remove,
      getProducts: getProducts,
      getCount: getCount
    };
  }]);
})();
