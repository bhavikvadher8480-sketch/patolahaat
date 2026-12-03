(function () {
  'use strict';

  var app = angular.module('patolaApp');

  function webglSupported() {
    if (!window.THREE) return false;
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  /**
   * 1. Interactive 3D Draped Silk & Loom Medallion Stage (Homepage Hero)
   */
  app.directive('patolaHero3d', ['PatolaTextureService', function (PatolaTextureService) {
    return {
      restrict: 'A',
      scope: {
        activeMotif: '=',
        wireframeMode: '='
      },
      link: function (scope, elem) {
        if (!webglSupported()) return;

        var THREE = window.THREE;
        var container = elem[0];
        var width = container.clientWidth || window.innerWidth;
        var height = container.clientHeight || 640;

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
        camera.position.set(0, 0.2, 7.2);

        var renderer;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        } catch (err) {
          return;
        }
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        container.appendChild(renderer.domElement);

        // Luxury warm studio lighting
        var ambient = new THREE.AmbientLight(0xfff4e2, 0.72);
        scene.add(ambient);

        var keyLight = new THREE.DirectionalLight(0xffdf9e, 1.35);
        keyLight.position.set(4, 5, 5);
        scene.add(keyLight);

        var rimLight = new THREE.PointLight(0xd94865, 1.4, 18);
        rimLight.position.set(-4.5, -2.5, 3.5);
        scene.add(rimLight);

        var goldLight = new THREE.PointLight(0xc69b43, 1.15, 16);
        goldLight.position.set(3.5, -1.5, 4);
        scene.add(goldLight);

        // Silk Drape Cloth Mesh
        var clothGeo = new THREE.PlaneGeometry(6.8, 4.6, 56, 40);
        var basePositions = Float32Array.from(clothGeo.attributes.position.array);

        var texCanvas = PatolaTextureService.createCanvasTexture(scope.activeMotif || 'navratna');
        var clothTexture = new THREE.CanvasTexture(texCanvas);
        clothTexture.wrapS = THREE.RepeatWrapping;
        clothTexture.wrapT = THREE.RepeatWrapping;

        var clothMat = new THREE.MeshStandardMaterial({
          map: clothTexture,
          roughness: 0.34,
          metalness: 0.28,
          side: THREE.DoubleSide,
          wireframe: !!scope.wireframeMode
        });

        var clothMesh = new THREE.Mesh(clothGeo, clothMat);
        clothMesh.position.set(1.55, 0.1, 0);
        clothMesh.rotation.set(-0.18, -0.35, 0.08);
        scene.add(clothMesh);

        // Floating Zari Navratna 3D Medallion Ring behind cloth
        var ringGeo = new THREE.TorusGeometry(1.75, 0.032, 16, 90);
        var ringMat = new THREE.MeshStandardMaterial({
          color: 0xd8ad52,
          metalness: 0.85,
          roughness: 0.22
        });
        var ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.set(1.55, 0.1, -0.8);
        scene.add(ringMesh);

        // Floating Golden Silk Dust Motes
        var particleCount = 90;
        var pGeo = new THREE.BufferGeometry();
        var pPos = new Float32Array(particleCount * 3);
        for (var i = 0; i < particleCount; i++) {
          pPos[i * 3] = (Math.random() - 0.35) * 11;
          pPos[i * 3 + 1] = (Math.random() - 0.5) * 7;
          pPos[i * 3 + 2] = (Math.random() - 0.5) * 4;
        }
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        var pMat = new THREE.PointsMaterial({
          color: 0xdfbd72,
          size: 0.045,
          transparent: true,
          opacity: 0.75
        });
        var particles = new THREE.Points(pGeo, pMat);
        scene.add(particles);

        // Pointer interaction & drag orbit
        var pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
        var drag = { active: false, lastX: 0, lastY: 0, rotX: -0.18, rotY: -0.35 };

        function onPointerMove(e) {
          var rect = container.getBoundingClientRect();
          pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          pointer.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          if (drag.active) {
            var dx = e.clientX - drag.lastX;
            var dy = e.clientY - drag.lastY;
            drag.rotY += dx * 0.006;
            drag.rotX += dy * 0.006;
            drag.lastX = e.clientX;
            drag.lastY = e.clientY;
          }
        }

        function onPointerDown(e) {
          drag.active = true;
          drag.lastX = e.clientX;
          drag.lastY = e.clientY;
        }

        function onPointerUp() {
          drag.active = false;
        }

        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointerup', onPointerUp);

        function onResize() {
          var w = container.clientWidth || window.innerWidth;
          var h = container.clientHeight || 640;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
        window.addEventListener('resize', onResize);

        // Watch motif & wireframe toggles
        scope.$watch('activeMotif', function (val) {
          if (!val) return;
          var nextCanvas = PatolaTextureService.createCanvasTexture(val);
          clothTexture.image = nextCanvas;
          clothTexture.needsUpdate = true;
        });

        scope.$watch('wireframeMode', function (val) {
          clothMat.wireframe = !!val;
        });

        var animId = null;
        var clock = new THREE.Clock();

        function animate() {
          animId = window.requestAnimationFrame(animate);
          var t = clock.getElapsedTime();

          pointer.x += (pointer.targetX - pointer.x) * 0.06;
          pointer.y += (pointer.targetY - pointer.y) * 0.06;

          // Real-time silk cloth wave physics
          var posAttr = clothGeo.attributes.position;
          for (var idx = 0; idx < posAttr.count; idx++) {
            var bx = basePositions[idx * 3];
            var by = basePositions[idx * 3 + 1];
            var wave1 = Math.sin(bx * 1.15 + t * 1.65) * 0.24;
            var wave2 = Math.cos(by * 1.35 + t * 1.25) * 0.18;
            var ripple = Math.sin((bx - pointer.x * 2.5) * 1.8 + (by + pointer.y * 2.0) * 1.8 - t * 2.4) * 0.11;
            posAttr.setZ(idx, wave1 + wave2 + ripple);
          }
          posAttr.needsUpdate = true;
          clothGeo.computeVertexNormals();

          clothMesh.rotation.y = drag.rotY + pointer.x * 0.22;
          clothMesh.rotation.x = drag.rotX + pointer.y * 0.14;

          ringMesh.rotation.z = t * 0.22;
          ringMesh.rotation.y = Math.sin(t * 0.4) * 0.35;

          particles.rotation.y = t * 0.04;
          particles.position.y = Math.sin(t * 0.5) * 0.18;

          renderer.render(scene, camera);
        }
        animate();

        scope.$on('$destroy', function () {
          if (animId) window.cancelAnimationFrame(animId);
          container.removeEventListener('pointermove', onPointerMove);
          container.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('resize', onResize);
          clothGeo.dispose();
          clothMat.dispose();
          clothTexture.dispose();
          ringGeo.dispose();
          ringMat.dispose();
          pGeo.dispose();
          pMat.dispose();
          renderer.dispose();
          if (renderer.domElement && renderer.domElement.parentNode === container) {
            container.removeChild(renderer.domElement);
          }
        });
      }
    };
  }]);

  /**
   * 2. Interactive 3D Product Drape Inspector (/product/:id)
   */
  app.directive('patolaProduct3d', ['PatolaTextureService', function (PatolaTextureService) {
    return {
      restrict: 'A',
      scope: {
        patternName: '=',
        wireframe: '=',
        windSpeed: '='
      },
      link: function (scope, elem) {
        if (!webglSupported()) return;

        var THREE = window.THREE;
        var container = elem[0];
        var width = container.clientWidth || 480;
        var height = container.clientHeight || 580;

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
        camera.position.set(0, 0.1, 5.4);

        var renderer;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch (e) {
          return;
        }
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        container.appendChild(renderer.domElement);

        scene.add(new THREE.AmbientLight(0xfff5e4, 0.78));
        var dLight = new THREE.DirectionalLight(0xffe4a8, 1.35);
        dLight.position.set(3, 4, 4);
        scene.add(dLight);
        var backRim = new THREE.PointLight(0xa83232, 1.1, 12);
        backRim.position.set(-3, -2, 2);
        scene.add(backRim);

        // Draped vertical saree panel
        var geo = new THREE.PlaneGeometry(3.2, 4.1, 44, 52);
        var base = Float32Array.from(geo.attributes.position.array);
        var tex = new THREE.CanvasTexture(PatolaTextureService.createCanvasTexture(scope.patternName));
        var mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.3,
          metalness: 0.25,
          side: THREE.DoubleSide,
          wireframe: !!scope.wireframe
        });
        var mesh = new THREE.Mesh(geo, mat);
        scene.add(mesh);

        var rotY = 0.15;
        var rotX = 0.05;
        var dragging = false;
        var lx = 0;
        var ly = 0;

        function down(e) { dragging = true; lx = e.clientX; ly = e.clientY; }
        function move(e) {
          if (!dragging) return;
          rotY += (e.clientX - lx) * 0.01;
          rotX += (e.clientY - ly) * 0.008;
          lx = e.clientX;
          ly = e.clientY;
        }
        function up() { dragging = false; }

        container.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);

        function onResize() {
          var w = container.clientWidth || 480;
          var h = container.clientHeight || 580;
          if (w === 0 || h === 0) return;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
        window.addEventListener('resize', onResize);

        scope.$watch('patternName', function (val) {
          if (!val) return;
          tex.image = PatolaTextureService.createCanvasTexture(val);
          tex.needsUpdate = true;
        });

        scope.$watch('wireframe', function (val) {
          mat.wireframe = !!val;
        });

        var clock = new THREE.Clock();
        var animId = null;
        function tick() {
          animId = window.requestAnimationFrame(tick);
          var t = clock.getElapsedTime();
          var speed = Number(scope.windSpeed || 1.4);

          var pos = geo.attributes.position;
          for (var i = 0; i < pos.count; i++) {
            var x = base[i * 3];
            var y = base[i * 3 + 1];
            var pleat = Math.sin(x * 3.2) * 0.12;
            var flutter = Math.sin(y * 1.4 - t * speed + x * 1.1) * 0.16;
            pos.setZ(i, pleat + flutter);
          }
          pos.needsUpdate = true;
          geo.computeVertexNormals();

          if (!dragging) rotY += 0.003;
          mesh.rotation.y = rotY;
          mesh.rotation.x = rotX;
          renderer.render(scene, camera);
        }
        tick();

        scope.$on('$destroy', function () {
          if (animId) window.cancelAnimationFrame(animId);
          container.removeEventListener('pointerdown', down);
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('resize', onResize);
          geo.dispose();
          mat.dispose();
          tex.dispose();
          renderer.dispose();
        });
      }
    };
  }]);

  /**
   * 3. Interactive 3D Gujarat Craft Constellation (/sellers)
   */
  app.directive('patolaConstellation3d', function () {
    return {
      restrict: 'A',
      scope: {
        activeCity: '=',
        onSelectCity: '&'
      },
      link: function (scope, elem) {
        if (!webglSupported()) return;

        var THREE = window.THREE;
        var container = elem[0];
        var width = container.clientWidth || 620;
        var height = container.clientHeight || 360;

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
        camera.position.set(0, 0.4, 5.2);

        var renderer;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch (e) {
          return;
        }
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        container.appendChild(renderer.domElement);

        scene.add(new THREE.AmbientLight(0xfff1d6, 0.7));
        var pLight = new THREE.PointLight(0xd8ad52, 1.4, 18);
        pLight.position.set(3, 3, 4);
        scene.add(pLight);

        var group = new THREE.Group();
        scene.add(group);

        // Central Wireframe Ikat Globe
        var sphereGeo = new THREE.IcosahedronGeometry(1.55, 2);
        var sphereMat = new THREE.MeshBasicMaterial({
          color: 0xc69b43,
          wireframe: true,
          transparent: true,
          opacity: 0.34
        });
        group.add(new THREE.Mesh(sphereGeo, sphereMat));

        var innerGeo = new THREE.OctahedronGeometry(0.75, 0);
        var innerMat = new THREE.MeshStandardMaterial({
          color: 0xa83232,
          metalness: 0.6,
          roughness: 0.28
        });
        var innerMesh = new THREE.Mesh(innerGeo, innerMat);
        group.add(innerMesh);

        // 6 City Orbit Nodes
        var cities = [
          { name: 'Patan', pos: [1.3, 0.9, 0.7] },
          { name: 'Rajkot', pos: [-1.35, 0.45, 0.85] },
          { name: 'Ahmedabad', pos: [0.35, 1.35, -0.75] },
          { name: 'Surat', pos: [1.1, -1.05, -0.55] },
          { name: 'Vadodara', pos: [-0.45, -1.25, 0.9] },
          { name: 'Jamnagar', pos: [-1.25, -0.45, -1.05] }
        ];

        var nodeMeshes = [];
        var nodeGeo = new THREE.SphereGeometry(0.14, 18, 18);
        cities.forEach(function (c) {
          var m = new THREE.Mesh(nodeGeo, new THREE.MeshStandardMaterial({
            color: 0xf6f0e6,
            emissive: 0x451322,
            metalness: 0.5,
            roughness: 0.25
          }));
          m.position.set(c.pos[0], c.pos[1], c.pos[2]);
          m.userData = { city: c.name };
          group.add(m);
          nodeMeshes.push(m);
        });

        function highlightCity(cityName) {
          nodeMeshes.forEach(function (m) {
            var match = m.userData.city === cityName;
            m.scale.setScalar(match ? 1.65 : 1.0);
            m.material.color.setHex(match ? 0xdfbd72 : 0xf6f0e6);
            m.material.emissive.setHex(match ? 0xc69b43 : 0x451322);
          });
        }

        scope.$watch('activeCity', highlightCity);

        var dragging = false;
        var lx = 0;
        var ly = 0;
        function down(e) { dragging = true; lx = e.clientX; ly = e.clientY; }
        function move(e) {
          if (!dragging) return;
          group.rotation.y += (e.clientX - lx) * 0.008;
          group.rotation.x += (e.clientY - ly) * 0.008;
          lx = e.clientX;
          ly = e.clientY;
        }
        function up() { dragging = false; }

        container.addEventListener('pointerdown', down);
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);

        function onResize() {
          var w = container.clientWidth || 620;
          var h = container.clientHeight || 360;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
        window.addEventListener('resize', onResize);

        var clock = new THREE.Clock();
        var animId = null;
        function tick() {
          animId = window.requestAnimationFrame(tick);
          var t = clock.getElapsedTime();
          if (!dragging) group.rotation.y += 0.0035;
          innerMesh.rotation.y = -t * 0.5;
          innerMesh.rotation.x = t * 0.3;
          renderer.render(scene, camera);
        }
        tick();

        scope.$on('$destroy', function () {
          if (animId) window.cancelAnimationFrame(animId);
          container.removeEventListener('pointerdown', down);
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('resize', onResize);
          sphereGeo.dispose();
          sphereMat.dispose();
          innerGeo.dispose();
          innerMat.dispose();
          nodeGeo.dispose();
          nodeMeshes.forEach(function (m) { m.material.dispose(); });
          renderer.dispose();
        });
      }
    };
  });
})();
