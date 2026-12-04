(function () {
  'use strict';

  var app = angular.module('patolaApp');

  /**
   * Subtle Scroll Reveal Choreography (IntersectionObserver + fallback)
   */
  app.directive('revealGroup', ['$timeout', function ($timeout) {
    return {
      restrict: 'A',
      link: function (scope, elem) {
        var observer = null;

        function revealAll(nodes) {
          Array.prototype.forEach.call(nodes, function (node, idx) {
            node.style.transitionDelay = Math.min(idx * 55, 275) + 'ms';
            node.classList.add('is-revealed');
          });
        }

        var timer = $timeout(function () {
          var children = elem[0].querySelectorAll('[data-reveal]');
          if (!children.length) return;

          if (!('IntersectionObserver' in window) ||
              (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
            revealAll(children);
            return;
          }

          observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                revealAll(children);
                if (observer) observer.disconnect();
              }
            });
          }, {
            threshold: 0.08,
            rootMargin: '0px 0px -30px 0px'
          });

          observer.observe(elem[0]);

          // Safety fallback if already visible or very tall section
          var rect = elem[0].getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.96) {
            revealAll(children);
            if (observer) observer.disconnect();
          }
        }, 40);

        scope.$on('$destroy', function () {
          $timeout.cancel(timer);
          if (observer) observer.disconnect();
        });
      }
    };
  }]);

  /**
   * Preserved lightweight attribute stubs for backwards compatibility
   */
  app.directive('tilt3d', function () {
    return { restrict: 'A', link: function () {} };
  });

  app.directive('magneticBtn', function () {
    return { restrict: 'A', link: function () {} };
  });
})();
