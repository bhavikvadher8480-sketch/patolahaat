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

      $scope.quickLogin = function (role) {
        var user = AuthService.quickDemoLogin(role);
        if (user) {
          NotificationService.success('Signed in with demo ' + role + ' account.');
          var target = ($scope.nextPath && role === $scope.requestedRole) ? $scope.nextPath : AuthService.redirectForRole(role);
          $location.path(target).search({});
        }
      };

      $scope.submitLogin = function () {
        $scope.errorMsg = '';
        var res = AuthService.login($scope.loginForm.email, $scope.loginForm.password);
        if (!res.ok) {
          $scope.errorMsg = res.message;
          return;
        }
        NotificationService.success('Welcome back, ' + res.user.name + '!');
        var target = ($scope.nextPath && res.user.role === $scope.requestedRole) ? $scope.nextPath : res.redirectTo;
        $location.path(target).search({});
      };

      $scope.submitCustomerRegister = function () {
        $scope.errorMsg = '';
        if (!$scope.registerForm.name || !$scope.registerForm.email || !$scope.registerForm.password) {
          $scope.errorMsg = 'Please fill all required fields.';
          return;
        }
        var res = AuthService.registerCustomer($scope.registerForm);
        if (!res.ok) {
          $scope.errorMsg = res.message;
          return;
        }
        NotificationService.success('Demo customer account created!');
        $location.path('/account');
      };

      $scope.submitSellerRegister = function () {
        $scope.errorMsg = '';
        if (!$scope.sellerForm.shopName || !$scope.sellerForm.ownerName || !$scope.sellerForm.email || !$scope.sellerForm.password) {
          $scope.errorMsg = 'Please complete all required shop fields.';
          return;
        }
        var res = AuthService.registerSeller($scope.sellerForm);
        if (!res.ok) {
          $scope.errorMsg = res.message;
          return;
        }
        NotificationService.success('Demo seller shop registered! Your studio status is: ' + res.seller.status.toUpperCase());
        $location.path('/seller-dashboard');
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
