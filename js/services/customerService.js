(function () {
  'use strict';

  angular.module('patolaApp').factory('CustomerService', ['DataService', 'AuthService', function (DataService, AuthService) {
    function getAll() {
      return DataService.get('customers', []);
    }

    function getById(id) {
      var list = getAll();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    }

    function getCurrentCustomer() {
      var u = AuthService.getCurrentUser();
      if (!u) return null;
      return getById(u.customerId || u.id);
    }

    function updateCustomer(id, patch) {
      var list = getAll();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
          list[i] = angular.extend({}, list[i], patch);
          DataService.set('customers', list);
          if (patch.name) {
            AuthService.updateSessionProfile({ name: patch.name });
          }
          return list[i];
        }
      }
      return null;
    }

    function saveAddress(customerId, addr) {
      var c = getById(customerId);
      if (!c) return [];
      var addresses = angular.copy(c.addresses || []);
      if (addr.isDefault) {
        addresses.forEach(function (a) { a.isDefault = false; });
      }
      if (!addr.id) {
        addr.id = window.PatolaUtils.uid('addr');
        if (addresses.length === 0) addr.isDefault = true;
        addresses.push(addr);
      } else {
        for (var i = 0; i < addresses.length; i++) {
          if (addresses[i].id === addr.id) {
            addresses[i] = addr;
            break;
          }
        }
      }
      updateCustomer(customerId, { addresses: addresses });
      return addresses;
    }

    function deleteAddress(customerId, addrId) {
      var c = getById(customerId);
      if (!c) return [];
      var addresses = (c.addresses || []).filter(function (a) { return a.id !== addrId; });
      if (addresses.length && !addresses.some(function (a) { return a.isDefault; })) {
        addresses[0].isDefault = true;
      }
      updateCustomer(customerId, { addresses: addresses });
      return addresses;
    }

    return {
      getAll: getAll,
      getById: getById,
      getCurrentCustomer: getCurrentCustomer,
      updateCustomer: updateCustomer,
      saveAddress: saveAddress,
      deleteAddress: deleteAddress
    };
  }]);
})();
