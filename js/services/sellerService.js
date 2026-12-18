(function () {
  'use strict';

  angular.module('patolaApp').factory('SellerService', ['DataService', '$http', function (DataService, $http) {
    function getAll(includePending) {
      var list = DataService.get('sellers', []);
      if (includePending) return list;
      return list.filter(function (s) { return s.status === 'approved'; });
    }

    function getById(id) {
      var list = DataService.get('sellers', []);
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    }

    function getFeatured() {
      return getAll(false).filter(function (s) { return s.featured; }).slice(0, 6);
    }

    function updateSeller(sellerId, patch) {
      var list = DataService.get('sellers', []);
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === sellerId) {
          list[i] = angular.extend({}, list[i], patch);
          DataService.set('sellers', list);
          return list[i];
        }
      }
      return null;
    }

    function setStatus(sellerId, status) {
      return updateSeller(sellerId, {
        status: status,
        verified: status === 'approved'
      });
    }

    function toggleFeatured(sellerId) {
      var s = getById(sellerId);
      if (!s) return null;
      return updateSeller(sellerId, { featured: !s.featured });
    }

    return {
      getAll: getAll,
      getById: getById,
      getFeatured: getFeatured,
      updateSeller: updateSeller,
      setStatus: setStatus,
      toggleFeatured: toggleFeatured,
      fetchAdminSellers: function () {
        return $http.get('/api/admin/sellers').then(function (response) { return response.data.sellers; });
      },
      fetchAdminSeller: function (id) {
        return $http.get('/api/admin/sellers/' + encodeURIComponent(id)).then(function (response) { return response.data.seller; });
      },
      updateAdminStatus: function (id, status, reason) {
        return $http.patch('/api/admin/sellers/' + encodeURIComponent(id) + '/status', {
          status: status,
          reason: reason
        }).then(function (response) { return response.data.seller; });
      },
      fetchAdminAudit: function (id) {
        return $http.get('/api/admin/sellers/' + encodeURIComponent(id) + '/audit').then(function (response) { return response.data.audit; });
      }
    };
  }]);
})();
