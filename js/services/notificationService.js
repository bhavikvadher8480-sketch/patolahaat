(function () {
  'use strict';

  angular.module('patolaApp').factory('NotificationService', ['$timeout', '$q', function ($timeout, $q) {
    var toasts = [];
    var modalState = {
      open: false,
      title: '',
      message: '',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      danger: false,
      deferred: null
    };

    function show(message, type, title) {
      var id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5);
      var item = {
        id: id,
        message: message,
        type: type || 'info',
        title: title || (type === 'success' ? 'Success' : type === 'danger' ? 'Action Required' : 'PatolaHaat')
      };
      toasts.push(item);
      $timeout(function () {
        dismiss(id);
      }, 3600);
    }

    function dismiss(id) {
      for (var i = toasts.length - 1; i >= 0; i--) {
        if (toasts[i].id === id) {
          toasts.splice(i, 1);
        }
      }
    }

    function confirm(opts) {
      var options = opts || {};
      var deferred = $q.defer();
      modalState.open = true;
      modalState.title = options.title || 'Confirm Action';
      modalState.message = options.message || 'Are you sure you want to continue?';
      modalState.confirmText = options.confirmText || 'Confirm';
      modalState.cancelText = options.cancelText || 'Cancel';
      modalState.danger = !!options.danger;
      modalState.deferred = deferred;
      return deferred.promise;
    }

    function resolveConfirm(result) {
      var def = modalState.deferred;
      modalState.open = false;
      modalState.deferred = null;
      if (def) {
        if (result) def.resolve(true);
        else def.reject(false);
      }
    }

    return {
      toasts: toasts,
      modalState: modalState,
      show: show,
      success: function (msg, title) { show(msg, 'success', title); },
      error: function (msg, title) { show(msg, 'danger', title); },
      warning: function (msg, title) { show(msg, 'warning', title); },
      info: function (msg, title) { show(msg, 'info', title); },
      dismiss: dismiss,
      confirm: confirm,
      resolveConfirm: resolveConfirm
    };
  }]);
})();
