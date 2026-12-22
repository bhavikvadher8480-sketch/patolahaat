(function () {
  'use strict';

  angular.module('patolaApp').controller('AuthCtrl', [
    '$scope', '$location', '$http', 'AuthService', 'NotificationService',
    function ($scope, $location, $http, AuthService, NotificationService) {
      var params = $location.search();
      $scope.requestedRole = params.role || '';
      $scope.nextPath = params.next || '';

      $scope.loginForm = { email: '', password: '' };
      $scope.registerForm = { name: '', email: '', phone: '', city: 'Ahmedabad', state: 'Gujarat', password: '' };
      $scope.verificationChannel = 'email';
      $scope.otpCode = '';
      $scope.otpSent = false;
      $scope.sellerForm = {
        shopName: '', ownerName: '', email: '', phone: '',
        city: 'Patan', state: 'Gujarat', pincode: '384265',
        address: '', specialty: 'Double Ikat & Patan Patola', description: '', password: ''
      };
      $scope.forgotForm = { email: '', phone: '' };
      $scope.forgotSent = false;
      $scope.resetForm = { newPassword: '', confirmPassword: '' };
      $scope.resetDone = false;
      $scope.errorMsg = '';
      $scope.requestOtp = function (purpose) {
        $scope.errorMsg = '';
        var payload = {
          channel: $scope.verificationChannel,
          purpose: purpose || 'registration',
          email: $scope.verificationChannel === 'email'
            ? ($scope.registerForm.email || $scope.sellerForm.email || $scope.forgotForm.email)
            : '',
          phone: $scope.verificationChannel === 'phone'
            ? ($scope.registerForm.phone || $scope.sellerForm.phone)
            : ''
        };
        if (purpose === 'password_reset') {
          payload.email = $scope.verificationChannel === 'email' ? $scope.forgotForm.email : '';
          payload.phone = $scope.verificationChannel === 'phone' ? $scope.forgotForm.phone : '';
        }
        $http.post('/api/auth/otp/request', payload).then(function () {
          $scope.otpSent = true;
          if (purpose === 'password_reset') $scope.forgotSent = true;
          NotificationService.success('A verification code was sent to your selected channel.');
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };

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
        if (!$scope.otpSent || !$scope.otpCode) {
          $scope.errorMsg = 'Request and enter your verification code first.';
          return;
        }
        var payload = angular.extend({}, $scope.registerForm, {
          verificationChannel: $scope.verificationChannel,
          otp: $scope.otpCode
        });
        AuthService.registerCustomer(payload).then(function () {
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
        if (!$scope.otpSent || !$scope.otpCode) {
          $scope.errorMsg = 'Request and enter your verification code first.';
          return;
        }
        var payload = angular.extend({}, $scope.sellerForm, {
          verificationChannel: $scope.verificationChannel,
          otp: $scope.otpCode
        });
        AuthService.registerSeller(payload).then(function (res) {
          NotificationService.success('Seller registration received. Your studio status is: ' + res.seller.status.toUpperCase());
          $location.path('/seller-dashboard');
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };

      $scope.submitForgot = function () {
        if ($scope.otpSent) {
          $scope.submitReset();
          return;
        }
        if ($scope.verificationChannel === 'email' && !$scope.forgotForm.email) {
          NotificationService.error('Enter your registered email.');
          return;
        }
        if ($scope.verificationChannel === 'phone' && !$scope.forgotForm.phone) {
          NotificationService.error('Enter your registered mobile number.');
          return;
        }
        $scope.requestOtp('password_reset');
      };

      $scope.submitReset = function () {
        if (!$scope.resetForm.newPassword || $scope.resetForm.newPassword !== $scope.resetForm.confirmPassword) {
          $scope.errorMsg = 'Passwords must match and cannot be empty.';
          return;
        }
        if (!$scope.otpSent || !$scope.otpCode) {
          $scope.errorMsg = 'Enter the verification code sent to your account.';
          return;
        }
        $http.post('/api/auth/password/reset', {
          channel: $scope.verificationChannel,
          email: $scope.verificationChannel === 'email' ? $scope.forgotForm.email : '',
          phone: $scope.verificationChannel === 'phone' ? $scope.forgotForm.phone : '',
          otp: $scope.otpCode,
          password: $scope.resetForm.newPassword
        }).then(function () {
          $scope.resetDone = true;
          NotificationService.success('Password reset successfully. You can now sign in.');
        }, function (error) {
          $scope.errorMsg = requestError(error);
        });
      };
    }
  ]);
})();
