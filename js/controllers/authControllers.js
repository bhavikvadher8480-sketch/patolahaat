(function () {
  'use strict';

  angular.module('patolaApp').controller('AuthCtrl', [
    '$scope', '$location', 'AuthService', 'NotificationService',
    function ($scope, $location, AuthService, NotificationService) {
      var params = $location.search();
      $scope.requestedRole = params.role || '';
      $scope.nextPath = params.next || '';

      $scope.loginForm = { email: '', password: '' };
      $scope.registerForm = { name: '', email: '', phone: '', city: 'Ahmedabad', state: 'Gujarat', password: '' };
      $scope.sellerForm = {
        shopName: '', ownerName: '', email: '', phone: '',
        city: 'Patan', state: 'Gujarat', pincode: '384265',
        address: '', specialty: 'Double Ikat & Patan Patola', description: '', password: ''
      };
      $scope.forgotForm = { email: '' };
      $scope.forgotSent = false;
      $scope.resetForm = { newPassword: '', confirmPassword: '' };
      $scope.resetDone = false;
      $scope.errorMsg = '';

      $scope.demoAccounts = AuthService.getDemoAccounts();

      $scope.fillDemo = function (acc) {
        $scope.loginForm.email = acc.email;
        $scope.loginForm.password = acc.password;
      };

      function requestError(error) {
        return error && error.data && error.data.error
          ? error.data.error
          : 'The server could not complete this request. Check the connection and try again.';
      }

      $scope.quickLogin = function (role) {
        $scope.errorMsg = '';
        AuthService.quickDemoLogin(role).then(function (res) {
          NotificationService.success('Signed in with demo ' + role + ' account.');
          var target = ($scope.nextPath && role === $scope.requestedRole) ? $scope.nextPath : AuthService.redirectForRole(role);
          $location.path(target).search({});
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };

      $scope.submitLogin = function () {
        $scope.errorMsg = '';
        AuthService.login($scope.loginForm.email, $scope.loginForm.password).then(function (res) {
          NotificationService.success('Welcome back, ' + res.user.name + '!');
          var target = ($scope.nextPath && res.user.role === $scope.requestedRole) ? $scope.nextPath : res.redirectTo;
          $location.path(target).search({});
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };

      $scope.submitCustomerRegister = function () {
        $scope.errorMsg = '';
        if (!$scope.registerForm.name || !$scope.registerForm.email || !$scope.registerForm.password) {
          $scope.errorMsg = 'Please fill all required fields.';
          return;
        }
        AuthService.registerCustomer($scope.registerForm).then(function () {
          NotificationService.success('Customer account created.');
          $location.path('/account');
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };

      $scope.submitSellerRegister = function () {
        $scope.errorMsg = '';
        if (!$scope.sellerForm.shopName || !$scope.sellerForm.ownerName || !$scope.sellerForm.email || !$scope.sellerForm.password) {
          $scope.errorMsg = 'Please complete all required shop fields.';
          return;
        }
        AuthService.registerSeller($scope.sellerForm).then(function (res) {
          NotificationService.success('Seller registration received. Your studio status is: ' + res.seller.status.toUpperCase());
          $location.path('/seller-dashboard');
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };

      $scope.submitForgot = function () {
        if (!$scope.forgotForm.email) {
          NotificationService.error('Enter your registered email.');
          return;
        }
        $scope.forgotSent = true;
        NotificationService.info('Simulated reset link generated below.');
      };

      $scope.submitReset = function () {
        if (!$scope.resetForm.newPassword || $scope.resetForm.newPassword !== $scope.resetForm.confirmPassword) {
          $scope.errorMsg = 'Passwords must match and cannot be empty.';
          return;
        }
        $scope.errorMsg = '';
        $scope.resetDone = true;
        NotificationService.success('Simulated password reset complete. You can now sign in with demo credentials.');
      };
    }
  ]);
})();
