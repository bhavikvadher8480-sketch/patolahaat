(function () {
  'use strict';

  angular.module('patolaApp').factory('AuthService', ['StorageService', '$http', '$location', '$q',
    function (StorageService, $http, $location, $q) {
      var DEMO_ACCOUNTS = [
        { id: 'admin-1', name: 'Aarav Patel (Platform Admin)', email: 'admin@patolahaat.demo', password: 'admin123', role: 'admin', avatarText: 'AP' },
        { id: 'seller-1', name: 'Harshadbhai Patel', shopName: 'Patan Looms Atelier', sellerId: 'seller-1', email: 'seller@patolahaat.demo', password: 'seller123', role: 'seller', avatarText: 'PL' },
        { id: 'cust-1', name: 'Kavita Mehta', customerId: 'cust-1', email: 'customer@patolahaat.demo', password: 'customer123', role: 'customer', avatarText: 'KM' }
      ];

      var sessionUser;
      var sessionSnapshot;

      function saveSession(user) {
        sessionUser = user;
        sessionSnapshot = angular.copy(user);
        StorageService.set('sessionUser', user);
      }

      function clearSession() {
        sessionUser = null;
        sessionSnapshot = null;
        StorageService.remove('sessionUser');
      }

      function getSession() {
        var storedUser = StorageService.get('sessionUser', null);
        if (!angular.equals(storedUser, sessionSnapshot)) {
          sessionUser = storedUser;
          sessionSnapshot = angular.copy(storedUser);
        }
        return sessionUser;
      }

      function authenticate(email, password) {
        return $http.post('/api/auth/login', { email: email, password: password })
          .then(function (response) {
            saveSession(response.data.user);
            return { ok: true, user: response.data.user, redirectTo: redirectForRole(response.data.user.role) };
          });
      }

      function redirectForRole(role) {
        if (role === 'admin') return '/admin';
        if (role === 'seller') return '/seller-dashboard';
        return '/account';
      }

      function submitRegistration(path, payload) {
        return $http.post(path, payload).then(function (response) {
          saveSession(response.data.user);
          return response.data;
        });
      }

      return {
        getDemoAccounts: function () { return DEMO_ACCOUNTS; },
        getCurrentUser: getSession,
        isAuthenticated: function () { return !!getSession(); },
        hasRole: function (role) {
          var user = getSession();
          return !!(user && user.role === role);
        },
        login: authenticate,
        quickDemoLogin: function (role) {
          var account = DEMO_ACCOUNTS.filter(function (candidate) { return candidate.role === role; })[0];
          if (!account) return $q.reject({ data: { error: 'Demo role is not available.' } });
          return authenticate(account.email, account.password);
        },
        registerCustomer: function (payload) {
          return submitRegistration('/api/auth/register/customer', payload);
        },
        registerSeller: function (payload) {
          return submitRegistration('/api/auth/register/seller', payload);
        },
        updateSessionProfile: function (patch) {
          var user = getSession();
          if (!user) return;
          angular.extend(user, patch);
          saveSession(user);
        },
        logout: function () {
          return $http.post('/api/auth/logout').finally(function () {
            clearSession();
            $location.path('/login');
          });
        },
        redirectForRole: redirectForRole
      };
    }]);
})();
