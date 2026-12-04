(function () {
  'use strict';

  angular.module('patolaApp').factory('AuthService', ['StorageService', 'DataService', '$location', function (StorageService, DataService, $location) {
    var DEMO_ACCOUNTS = [
      {
        id: 'admin-1',
        name: 'Aarav Patel (Platform Admin)',
        email: 'admin@patolahaat.demo',
        aliases: ['admin@patolasetu.demo'],
        password: 'admin123',
        role: 'admin',
        avatarText: 'AP'
      },
      {
        id: 'seller-1',
        name: 'Harshadbhai Patel',
        shopName: 'Patan Looms Atelier',
        sellerId: 'seller-1',
        email: 'seller@patolahaat.demo',
        aliases: ['seller@patolasetu.demo'],
        password: 'seller123',
        role: 'seller',
        avatarText: 'PL'
      },
      {
        id: 'cust-1',
        name: 'Kavita Mehta',
        customerId: 'cust-1',
        email: 'customer@patolahaat.demo',
        aliases: ['customer@patolasetu.demo'],
        password: 'customer123',
        role: 'customer',
        avatarText: 'KM'
      }
    ];

    var sessionUser;
    var sessionSnapshot;

    function getRegisteredUsers() {
      return StorageService.get('registeredUsers', []);
    }

    function saveSession(user) {
      sessionUser = user;
      sessionSnapshot = angular.copy(user);
      StorageService.set('sessionUser', user);
    }

    function getSession() {
      var storedUser = StorageService.get('sessionUser', null);
      if (!angular.equals(storedUser, sessionSnapshot)) {
        sessionUser = storedUser;
        sessionSnapshot = angular.copy(storedUser);
      }
      return sessionUser;
    }

    function findAccount(email, password) {
      var normalized = String(email || '').trim().toLowerCase();
      var all = DEMO_ACCOUNTS.concat(getRegisteredUsers());
      for (var i = 0; i < all.length; i++) {
        var acc = all[i];
        var matchesEmail = acc.email.toLowerCase() === normalized ||
          (acc.aliases && acc.aliases.indexOf(normalized) !== -1);
        if (matchesEmail && acc.password === password) {
          return acc;
        }
      }
      return null;
    }

    function redirectForRole(role) {
      if (role === 'admin') return '/admin';
      if (role === 'seller') return '/seller-dashboard';
      return '/account';
    }

    return {
      getDemoAccounts: function () { return DEMO_ACCOUNTS; },
      getCurrentUser: getSession,
      isAuthenticated: function () { return !!getSession(); },
      hasRole: function (role) {
        var u = getSession();
        return !!(u && u.role === role);
      },
      login: function (email, password) {
        var acc = findAccount(email, password);
        if (!acc) return { ok: false, message: 'Invalid email or password for demo accounts.' };
        var session = angular.copy(acc);
        delete session.password;
        saveSession(session);
        return { ok: true, user: session, redirectTo: redirectForRole(session.role) };
      },
      quickDemoLogin: function (role) {
        var acc = DEMO_ACCOUNTS.filter(function (a) { return a.role === role; })[0];
        if (!acc) return null;
        var session = angular.copy(acc);
        delete session.password;
        saveSession(session);
        return session;
      },
      registerCustomer: function (payload) {
        var customers = DataService.get('customers', []);
        var users = getRegisteredUsers();
        var exists = customers.concat(DEMO_ACCOUNTS).some(function (c) {
          return c.email.toLowerCase() === String(payload.email || '').trim().toLowerCase();
        });
        if (exists) return { ok: false, message: 'An account with this email already exists.' };

        var custId = window.PatolaUtils.uid('cust');
        var newCustomer = {
          id: custId,
          name: payload.name,
          email: payload.email,
          phone: payload.phone || '',
          city: payload.city || 'Ahmedabad',
          state: payload.state || 'Gujarat',
          joinedDate: new Date().toISOString().slice(0, 10),
          status: 'active',
          addresses: []
        };
        customers.unshift(newCustomer);
        DataService.set('customers', customers);

        var newUser = {
          id: custId,
          customerId: custId,
          name: payload.name,
          email: payload.email,
          password: payload.password,
          role: 'customer',
          avatarText: (payload.name || 'CU').slice(0, 2).toUpperCase()
        };
        users.push(newUser);
        StorageService.set('registeredUsers', users);

        var session = angular.copy(newUser);
        delete session.password;
        saveSession(session);
        return { ok: true, user: session };
      },
      registerSeller: function (payload) {
        var sellers = DataService.get('sellers', []);
        var users = getRegisteredUsers();
        var exists = sellers.concat(DEMO_ACCOUNTS).some(function (s) {
          return s.email.toLowerCase() === String(payload.email || '').trim().toLowerCase();
        });
        if (exists) return { ok: false, message: 'A seller account with this email already exists.' };

        var sellerId = window.PatolaUtils.uid('seller');
        var settings = DataService.getSettings();
        var status = settings.autoApproveSellers ? 'approved' : 'pending';
        var newSeller = {
          id: sellerId,
          shopName: payload.shopName,
          ownerName: payload.ownerName,
          email: payload.email,
          phone: payload.phone || '',
          city: payload.city || 'Patan',
          state: payload.state || 'Gujarat',
          pincode: payload.pincode || '384265',
          address: payload.address || '',
          description: payload.description || 'Independent Patola artisan collective.',
          bannerImage: 'assets/images/sellers/seller-1.webp',
          logoImage: 'assets/images/sellers/seller-1.webp',
          rating: 5.0,
          reviewCount: 0,
          status: status,
          verified: status === 'approved',
          featured: false,
          joinedDate: new Date().toISOString().slice(0, 10),
          gstNumber: payload.gstNumber || '',
          specialty: payload.specialty || 'Patola Silk Weaves',
          socialLinks: { instagram: '', website: '' }
        };
        sellers.unshift(newSeller);
        DataService.set('sellers', sellers);

        var newUser = {
          id: sellerId,
          sellerId: sellerId,
          shopName: payload.shopName,
          name: payload.ownerName,
          email: payload.email,
          password: payload.password,
          role: 'seller',
          avatarText: (payload.shopName || 'SH').slice(0, 2).toUpperCase()
        };
        users.push(newUser);
        StorageService.set('registeredUsers', users);

        var session = angular.copy(newUser);
        delete session.password;
        saveSession(session);
        return { ok: true, user: session, seller: newSeller };
      },
      updateSessionProfile: function (patch) {
        var s = getSession();
        if (!s) return;
        angular.extend(s, patch);
        saveSession(s);
      },
      logout: function () {
        sessionUser = null;
        sessionSnapshot = null;
        StorageService.remove('sessionUser');
        $location.path('/login');
      },
      redirectForRole: redirectForRole
    };
  }]);
})();
