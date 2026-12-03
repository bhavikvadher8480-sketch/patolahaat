(function () {
  'use strict';

  var app = angular.module('patolaApp');

  /**
   * 3D Perspective Card Tilt + Specular Gold Sheen
   */
  app.directive('tilt3d', function () {
    return {
      restrict: 'A',
      link: function (scope, elem) {
        var el = elem[0];
        el.classList.add('tilt-card');

        var sheen = document.createElement('div');
        sheen.className = 'tilt-sheen';
        el.appendChild(sheen);

        function onMove(e) {
          var rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var px = (e.clientX - rect.left) / rect.width;
          var py = (e.clientY - rect.top) / rect.height;
          var rx = (0.5 - py) * 9;
          var ry = (px - 0.5) * 10;
          el.style.transform = 'perspective(920px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
          sheen.style.background = 'radial-gradient(circle at ' + (px * 100).toFixed(1) + '% ' + (py * 100).toFixed(1) + '%, rgba(223, 189, 114, 0.25), transparent 60%)';
        }

        function onLeave() {
          el.style.transform = '';
        }

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);

        scope.$on('$destroy', function () {
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerleave', onLeave);
        });
      }
    };
  });

  /**
   * Magnetic Physics Button Micro-interaction
   */
  app.directive('magneticBtn', function () {
    return {
      restrict: 'A',
      link: function (scope, elem) {
        var el = elem[0];

        function onMove(e) {
          var rect = el.getBoundingClientRect();
          var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
          var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.26;
          if (window.gsap) {
            window.gsap.to(el, { x: dx, y: dy, duration: 0.28, ease: 'power2.out' });
          } else {
            el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
          }
        }

        function onLeave() {
          if (window.gsap) {
            window.gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
          } else {
            el.style.transform = '';
          }
        }

        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerleave', onLeave);

        scope.$on('$destroy', function () {
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerleave', onLeave);
        });
      }
    };
  });

  /**
   * Scroll-triggered Warp & Weft Loom Storytelling Canvas
   */
  app.directive('odysseyLoomCanvas', function () {
    return {
      restrict: 'A',
      scope: {
        activeChapter: '='
      },
      link: function (scope, elem) {
        var canvas = elem[0];
        var ctx = canvas.getContext('2d');
        var animId = null;
        var time = 0;

        function resize() {
          var rect = canvas.getBoundingClientRect();
          canvas.width = Math.max(320, Math.floor(rect.width * (window.devicePixelRatio || 1)));
          canvas.height = Math.max(260, Math.floor(rect.height * (window.devicePixelRatio || 1)));
        }
        resize();
        window.addEventListener('resize', resize);

        function draw() {
          animId = window.requestAnimationFrame(draw);
          time += 0.02;
          var w = canvas.width;
          var h = canvas.height;
          var ch = Number(scope.activeChapter || 0);

          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = '#210911';
          ctx.fillRect(0, 0, w, h);

          // Warp vertical threads
          var cols = 14;
          for (var c = 1; c < cols; c++) {
            var x = (w / cols) * c;
            ctx.strokeStyle = ch >= 0 ? 'rgba(216, 173, 82, 0.45)' : 'rgba(216, 173, 82, 0.15)';
            ctx.lineWidth = ch === 0 ? 2.2 : 1.4;
            ctx.beginPath();
            for (var y = 0; y <= h; y += 18) {
              var sway = Math.sin(y * 0.015 + time + c) * (ch === 0 ? 5 : 2);
              if (y === 0) ctx.moveTo(x + sway, y);
              else ctx.lineTo(x + sway, y);
            }
            ctx.stroke();
          }

          // Weft horizontal threads (interlacing intensifies in chapters 1-3)
          var rows = 10;
          var activeRows = ch === 0 ? 3 : ch === 1 ? 6 : rows;
          for (var r = 1; r < activeRows; r++) {
            var yPos = (h / rows) * r;
            ctx.strokeStyle = ch >= 1 ? 'rgba(246, 240, 230, 0.4)' : 'rgba(246, 240, 230, 0.12)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (var px = 0; px <= w; px += 18) {
              var wave = Math.cos(px * 0.015 - time * 1.4 + r) * 3;
              if (px === 0) ctx.moveTo(px, yPos + wave);
              else ctx.lineTo(px, yPos + wave);
            }
            ctx.stroke();
          }

          // Central Forming Navratna Double-Ikat Medallion
          var cx = w / 2;
          var cy = h / 2;
          var maxR = Math.min(w, h) * (0.22 + ch * 0.055);
          var pulse = 1 + Math.sin(time * 1.5) * 0.03;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(pulse, pulse);

          // Outer Gold Diamond
          ctx.beginPath();
          ctx.moveTo(0, -maxR);
          ctx.lineTo(maxR, 0);
          ctx.lineTo(0, maxR);
          ctx.lineTo(-maxR, 0);
          ctx.closePath();
          ctx.fillStyle = ch >= 2 ? 'rgba(168, 50, 50, 0.85)' : 'rgba(101, 28, 50, 0.55)';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#DFBD72';
          ctx.stroke();

          // Inner Emerald / Wine Diamond
          if (ch >= 1) {
            var r2 = maxR * 0.65;
            ctx.beginPath();
            ctx.moveTo(0, -r2);
            ctx.lineTo(r2, 0);
            ctx.lineTo(0, r2);
            ctx.lineTo(-r2, 0);
            ctx.closePath();
            ctx.fillStyle = ch >= 3 ? '#26734D' : '#651C32';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#F6F0E6';
            ctx.stroke();
          }

          // Core Zari Jewel
          if (ch >= 2) {
            var r3 = maxR * 0.3;
            ctx.beginPath();
            ctx.moveTo(0, -r3);
            ctx.lineTo(r3, 0);
            ctx.lineTo(0, r3);
            ctx.lineTo(-r3, 0);
            ctx.closePath();
            ctx.fillStyle = '#D8AD52';
            ctx.fill();
          }

          ctx.restore();
        }
        draw();

        scope.$on('$destroy', function () {
          if (animId) window.cancelAnimationFrame(animId);
          window.removeEventListener('resize', resize);
        });
      }
    };
  });

  /**
   * Scroll Reveal Choreography (GSAP ScrollTrigger + IntersectionObserver fallback)
   */
  app.directive('revealGroup', ['$timeout', function ($timeout) {
    return {
      restrict: 'A',
      link: function (scope, elem) {
        $timeout(function () {
          var children = elem[0].querySelectorAll('[data-reveal]');
          if (!children.length) return;

          if (window.gsap && window.ScrollTrigger) {
            window.gsap.registerPlugin(window.ScrollTrigger);
            window.gsap.fromTo(children,
              { y: 28, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.72,
                stagger: 0.08,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                  trigger: elem[0],
                  start: 'top 84%',
                  once: true
                }
              }
            );
          }
        }, 60);
      }
    };
  }]);
})();
