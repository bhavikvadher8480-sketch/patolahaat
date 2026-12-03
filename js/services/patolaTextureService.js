(function () {
  'use strict';

  angular.module('patolaApp').factory('PatolaTextureService', function () {
    var PALETTES = {
      navratna: { bg: '#58162B', secondary: '#A83232', accent: '#26734D', gold: '#D8AD52', ivory: '#F6F0E6' },
      fulvali: { bg: '#451322', secondary: '#8F2433', accent: '#1E3A5F', gold: '#DFBD72', ivory: '#FFFCF8' },
      panbhat: { bg: '#1F4E43', secondary: '#651C32', accent: '#A83232', gold: '#D8AD52', ivory: '#F6F0E6' },
      rattanchok: { bg: '#1B365D', secondary: '#651C32', accent: '#A83232', gold: '#DFBD72', ivory: '#F6F0E6' },
      vohragaji: { bg: '#651C32', secondary: '#292524', accent: '#26734D', gold: '#E0BA64', ivory: '#FFFCF8' },
      chhabdibhat: { bg: '#7C2D12', secondary: '#451322', accent: '#1F4E43', gold: '#E0BA64', ivory: '#F6F0E6' }
    };

    function resolveMotifKey(patternName) {
      var s = String(patternName || 'navratna').toLowerCase().replace(/[^a-z]/g, '');
      if (PALETTES[s]) return s;
      if (s.indexOf('ful') !== -1) return 'fulvali';
      if (s.indexOf('pan') !== -1) return 'panbhat';
      if (s.indexOf('rattan') !== -1) return 'rattanchok';
      if (s.indexOf('vohra') !== -1) return 'vohragaji';
      if (s.indexOf('chhab') !== -1) return 'chhabdibhat';
      return 'navratna';
    }

    function createCanvasTexture(motifKey) {
      var key = resolveMotifKey(motifKey);
      var pal = PALETTES[key] || PALETTES.navratna;
      var size = 1024;
      var canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      var ctx = canvas.getContext('2d');

      // Base silk ground
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, size, size);

      // Subtle warp & weft micro-threads across entire cloth
      ctx.lineWidth = 1;
      for (var t = 0; t < size; t += 8) {
        ctx.strokeStyle = 'rgba(246, 240, 230, 0.06)';
        ctx.beginPath();
        ctx.moveTo(t, 0);
        ctx.lineTo(t, size);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(198, 155, 67, 0.05)';
        ctx.beginPath();
        ctx.moveTo(0, t);
        ctx.lineTo(size, t);
        ctx.stroke();
      }

      // Repeating double-ikat geometric grid
      var step = 128;
      for (var y = 64; y < size - 64; y += step) {
        for (var x = 64; x < size - 64; x += step) {
          var cx = x + step / 2;
          var cy = y + step / 2;
          var r = step * 0.44;

          // Outer ikat diamond
          ctx.beginPath();
          ctx.moveTo(cx, cy - r);
          ctx.lineTo(cx + r, cy);
          ctx.lineTo(cx, cy + r);
          ctx.lineTo(cx - r, cy);
          ctx.closePath();
          ctx.fillStyle = pal.secondary;
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = pal.gold;
          ctx.stroke();

          // Inner stepped accent diamond
          var r2 = r * 0.62;
          ctx.beginPath();
          ctx.moveTo(cx, cy - r2);
          ctx.lineTo(cx + r2, cy);
          ctx.lineTo(cx, cy + r2);
          ctx.lineTo(cx - r2, cy);
          ctx.closePath();
          ctx.fillStyle = pal.accent;
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = pal.ivory;
          ctx.stroke();

          // Core motif variation
          if (key === 'fulvali') {
            ctx.fillStyle = pal.gold;
            for (var a = 0; a < 4; a++) {
              var ang = (Math.PI / 2) * a;
              ctx.beginPath();
              ctx.arc(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14, 6, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(cx, cy - 16);
            ctx.lineTo(cx + 16, cy);
            ctx.lineTo(cx, cy + 16);
            ctx.lineTo(cx - 16, cy);
            ctx.closePath();
            ctx.fillStyle = pal.gold;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = pal.ivory;
          ctx.fill();
        }
      }

      // Rich Zari Borders on Top & Bottom
      ctx.fillStyle = pal.gold;
      ctx.fillRect(0, 0, size, 52);
      ctx.fillRect(0, size - 52, size, 52);

      ctx.fillStyle = pal.secondary;
      ctx.fillRect(0, 12, size, 28);
      ctx.fillRect(0, size - 40, size, 28);

      // Temple diamond border inlays
      for (var bx = 24; bx < size; bx += 48) {
        ctx.fillStyle = pal.ivory;
        ctx.beginPath();
        ctx.moveTo(bx, 16);
        ctx.lineTo(bx + 10, 26);
        ctx.lineTo(bx, 36);
        ctx.lineTo(bx - 10, 26);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(bx, size - 36);
        ctx.lineTo(bx + 10, size - 26);
        ctx.lineTo(bx, size - 16);
        ctx.lineTo(bx - 10, size - 26);
        ctx.closePath();
        ctx.fill();
      }

      return canvas;
    }

    return {
      resolveMotifKey: resolveMotifKey,
      createCanvasTexture: createCanvasTexture,
      getPalette: function (motifKey) {
        return PALETTES[resolveMotifKey(motifKey)] || PALETTES.navratna;
      }
    };
  });
})();
