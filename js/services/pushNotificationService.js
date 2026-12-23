(function () {
  'use strict';

  angular.module('patolaApp').factory('PushNotificationService', ['$http', '$q', '$rootScope',
    function ($http, $q, $rootScope) {
      var socket = null;
      var messageHandler = angular.noop;
      var foregroundListenerRegistered = false;

      function getMessaging(firebaseConfig) {
        if (!window.firebase || !window.firebase.messaging) {
          return $q.reject(new Error('Firebase Messaging could not be loaded. Check the Firebase SDK network access.'));
        }
        if (!window.firebase.apps.length) window.firebase.initializeApp(firebaseConfig);
        return $q.when(window.firebase.messaging());
      }

      function enable() {
        if (!window.isSecureContext || !navigator.serviceWorker || !window.PushManager ||
            !('Notification' in window)) {
          return $q.reject(new Error('Push notifications require a supported browser and HTTPS (localhost is allowed for development).'));
        }
        return Notification.requestPermission().then(function (permission) {
          if (permission !== 'granted') throw new Error('Notification permission was not granted.');
          return $http.get('/api/notifications/config');
        }).then(function (response) {
          var settings = response.data;
          if (!settings.enabled || !settings.config || !settings.vapidKey) {
            return $q.reject(new Error('Firebase web settings and server credentials must be configured before push notifications can be enabled.'));
          }
          return navigator.serviceWorker.register('/firebase-messaging-sw.js').then(function (registration) {
            return getMessaging(settings.config).then(function (instance) {
              return instance.getToken({
                vapidKey: settings.vapidKey,
                serviceWorkerRegistration: registration
              });
            }).then(function (token) {
              if (!token) throw new Error('Firebase did not return a push token for this device.');
              var platform = /Android/i.test(navigator.userAgent) ? 'android' : 'web';
              return $http.post('/api/notifications/devices', {
                token: token,
                platform: platform
              }).then(function () {
                if (!foregroundListenerRegistered) {
                  window.firebase.messaging().onMessage(function (payload) {
                    if (socket && socket.connected) return;
                    var data = payload.data || {};
                    $rootScope.$applyAsync(function () {
                      messageHandler({
                        title: data.title || 'PatolaHaat',
                        message: data.body || 'You have a new seller notification.'
                      });
                    });
                  });
                  foregroundListenerRegistered = true;
                }
                return { enabled: true };
              });
            });
          });
        });
      }

      function connect(onNotification) {
        messageHandler = onNotification || angular.noop;
        if (!window.io || socket) return;
        socket = window.io({ withCredentials: true });
        socket.on('notification:new', function () {
          $rootScope.$applyAsync(function () {
            messageHandler({ refresh: true });
          });
        });
        socket.on('connect_error', function () {
          socket.disconnect();
          socket = null;
        });
      }

      function disconnect() {
        if (socket) {
          socket.disconnect();
          socket = null;
        }
      }

      return {
        enable: enable,
        connect: connect,
        disconnect: disconnect
      };
    }
  ]);
})();
