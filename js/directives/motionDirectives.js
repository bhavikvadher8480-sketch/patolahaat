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
   * 3D Cursor-Reactive Tilt for Luxury Showroom Cards
   * Automatically respects prefers-reduced-motion and coarse pointers.
   */
  app.directive('tilt3d', function () {
    return {
      restrict: 'A',
      link: function (scope, elem) {
        var el = elem[0];
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (reducedMotion || coarsePointer) return;

        el.classList.add('tilt-card');
        var rafId = null;

        function onMove(e) {
          var rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var px = (e.clientX - rect.left) / rect.width - 0.5;
          var py = (e.clientY - rect.top) / rect.height - 0.5;
          var rotY = px * 11;
          var rotX = -py * 9;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(function () {
            el.style.transform = 'perspective(900px) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) translateY(-6px) scale(1.02)';
          });
        }

        function onLeave() {
          if (rafId) cancelAnimationFrame(rafId);
          el.style.transform = '';
        }

        function onDown() {
          el.style.transform = 'perspective(900px) scale(0.985) translateY(-2px)';
        }

        el.addEventListener('mousemove', onMove);
        el.addEventListener('mouseleave', onLeave);
        el.addEventListener('mousedown', onDown);

        scope.$on('$destroy', function () {
          if (rafId) cancelAnimationFrame(rafId);
          el.removeEventListener('mousemove', onMove);
          el.removeEventListener('mouseleave', onLeave);
          el.removeEventListener('mousedown', onDown);
        });
      }
    };
  });

  /**
   * Subtle Magnetic CTA Hover
   */
  app.directive('magneticBtn', function () {
    return {
      restrict: 'A',
      link: function (scope, elem) {
        var el = elem[0];
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var coarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (reducedMotion || coarsePointer) return;

        function onMove(e) {
          var rect = el.getBoundingClientRect();
          var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
          var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
          el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
        }
        function onLeave() {
          el.style.transform = '';
        }
        el.addEventListener('mousemove', onMove);
        el.addEventListener('mouseleave', onLeave);
        scope.$on('$destroy', function () {
          el.removeEventListener('mousemove', onMove);
          el.removeEventListener('mouseleave', onLeave);
        });
      }
    };
  });

  /**
   * Pointer Drag & Touch Swipe Carousel Helper
   * Usage: swipe-stage on-prev="prev()" on-next="next()"
   */
  app.directive('swipeStage', function () {
    return {
      restrict: 'A',
      scope: {
        onPrev: '&',
        onNext: '&'
      },
      link: function (scope, elem) {
        var el = elem[0];
        var startX = 0;
        var active = false;
        var wheelCooldown = 0;
        var suppressClick = false;
        var suppressClickTimer = null;

        function onDown(e) {
          if (e.target && e.target.closest && (
            e.target.closest('a, input, select') ||
            (e.target.closest('button') && !e.target.closest('.lookbook-card'))
          )) return;
          active = true;
          startX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        }
        function onUp(e) {
          if (!active) return;
          active = false;
          var endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : e.clientX;
          var diff = endX - startX;
          if (Math.abs(diff) > 36) {
            suppressClick = true;
            window.clearTimeout(suppressClickTimer);
            suppressClickTimer = window.setTimeout(function () {
              suppressClick = false;
            }, 500);
            scope.$applyAsync(function () {
              if (diff < 0) scope.onNext();
              else scope.onPrev();
            });
          }
        }
        function onClick(e) {
          if (!suppressClick || !e.target.closest || !e.target.closest('.lookbook-card')) return;
          e.preventDefault();
          e.stopPropagation();
          suppressClick = false;
          window.clearTimeout(suppressClickTimer);
        }
        function onWheel(e) {
          var absX = Math.abs(e.deltaX || 0);
          var absY = Math.abs(e.deltaY || 0);
          var delta = (absX >= absY && absX > 10) ? e.deltaX : (e.shiftKey && absY > 10 ? e.deltaY : 0);
          if (!delta) return;
          e.preventDefault();
          var now = Date.now();
          if (now - wheelCooldown < 280) return;
          wheelCooldown = now;
          scope.$applyAsync(function () {
            if (delta > 0) scope.onNext();
            else scope.onPrev();
          });
        }

        el.addEventListener('mousedown', onDown);
        window.addEventListener('mouseup', onUp);
        el.addEventListener('touchstart', onDown, { passive: true });
        el.addEventListener('touchend', onUp, { passive: true });
        el.addEventListener('wheel', onWheel, { passive: false });
        el.addEventListener('click', onClick, true);

        scope.$on('$destroy', function () {
          window.clearTimeout(suppressClickTimer);
          el.removeEventListener('mousedown', onDown);
          window.removeEventListener('mouseup', onUp);
          el.removeEventListener('touchstart', onDown);
          el.removeEventListener('touchend', onUp);
          el.removeEventListener('wheel', onWheel);
          el.removeEventListener('click', onClick, true);
        });
      }
    };
  });
})();
