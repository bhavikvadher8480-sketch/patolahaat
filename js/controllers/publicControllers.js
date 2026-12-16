(function () {
  'use strict';

  var app = angular.module('patolaApp');

  function attachCategoryProducts($scope, ProductService) {
    $scope.categoryProducts = {};
    $scope.categories.forEach(function (category) {
      $scope.categoryProducts[category.slug] = ProductService.getByCategory(category.slug);
    });
    $scope.openCategorySlug = '';
    $scope.showCategoryProducts = function (slug, event) {
      event.preventDefault();
      event.stopPropagation();
      $scope.openCategorySlug = slug;
    };
    $scope.hideCategoryProducts = function (event) {
      event.preventDefault();
      event.stopPropagation();
      $scope.openCategorySlug = '';
      event.currentTarget.blur();
    };
    $scope.effectiveProductPrice = ProductService.effectivePrice;
  }

  app.controller('HomeCtrl', [
    '$rootScope', '$scope', '$interval', '$location', 'DataService', 'ProductService', 'SellerService', 'CartService', 'WishlistService', 'NotificationService',
    function ($rootScope, $scope, $interval, $location, DataService, ProductService, SellerService, CartService, WishlistService, NotificationService) {
      $scope.categories = DataService.get('categories', []);
      $scope.Math = window.Math;
      attachCategoryProducts($scope, ProductService);

      var allSarees = ProductService.getAll(false, false);
      $scope.allSarees = allSarees;
      $scope.bestSellingProducts = ProductService.getBestSellers(4);
      var bestIds = $scope.bestSellingProducts.map(function (p) { return p.id; });
      $scope.newArrivals = ProductService.getNewArrivals(4, bestIds);
      $scope.featuredProducts = ProductService.getFeatured().slice(0, 8);
      $scope.featuredSellers = SellerService.getFeatured();
      $scope.newsletterEmail = '';
      $scope.newsletterSuccess = false;

      // Utility helpers connected to real services
      $scope.effectivePrice = function (p) {
        return p ? ProductService.effectivePrice(p) : 0;
      };
      $scope.sellerName = function (sellerId) {
        var s = SellerService.getById(sellerId);
        return s ? s.shopName : 'Verified Gujarat Atelier';
      };
      $scope.isWished = function (p) {
        return p ? WishlistService.contains(p.id) : false;
      };
      $scope.toggleWish = function (p, event) {
        if (event) {
          event.preventDefault();
          event.stopPropagation();
        }
        if (!p) return;
        var added = WishlistService.toggle(p.id);
        NotificationService.success(added ? 'Saved "' + p.name + '" to your wishlist.' : 'Removed from wishlist.');
      };
      $scope.addToCart = function (p, event) {
        if (event) {
          event.preventDefault();
          event.stopPropagation();
        }
        if (!p || p.stock <= 0) return;
        CartService.addItem(p, 1);
        NotificationService.success('Added "' + p.name + '" to your shopping bag.');
      };

      // Hero Announcement Ticker
      $scope.heroTickerItems = [
        'PATOLA HERITAGE',
        'DOUBLE IKAT',
        'RAJKOT SINGLE IKAT',
        'TRADITIONAL CRAFTSMANSHIP',
        'THE BRIDAL COLLECTION'
      ];

      // -----------------------------------------------------------------------
      // SECTION 5: TRY THE LOOK (6 Full-Length Styled Saree Looks on White Stage)
      // -----------------------------------------------------------------------
      function findProdById(id) {
        return id ? ProductService.getById(id) : null;
      }

      var lookBlueprints = [
        {
          shortTitle: 'Nari Kunjar Crimson', title: 'Nari Kunjar Crimson Grace', mood: 'Festive Heirloom',
          modelImage: 'assets/images/looks/look-nari-kunjar-crimson.webp',
          sareeId: 'prod-33', blouseId: 'comp-blouse-1', chokerId: 'comp-jewel-1', jhumkaId: 'comp-jhumka-1', ottiyanamId: 'comp-ottiyanam-1', banglesId: 'comp-bangles-1',
          blouseHex: '#1F5C34', accentHex: '#C6A15B',
          drapeImage: 'assets/images/products/prod-33.webp',
          palluImage: 'assets/images/looks/pallu-nari-kunjar-crimson.webp',
          archivalSource: '',
          note: 'Crimson Nari Kunjar lattice with bottle green borders, styled with a green silk blouse, kundan choker, chandbali jhumkas, ottiyanam & kangans.'
        },
        {
          shortTitle: 'Royal Kunjar Blue', title: 'Royal Kunjar Blue Procession', mood: 'Royal Procession',
          modelImage: 'assets/images/looks/look-royal-kunjar-blue.webp',
          sareeId: 'prod-34', blouseId: 'comp-blouse-2', chokerId: 'comp-jewel-2', jhumkaId: 'comp-jhumka-2', ottiyanamId: 'comp-ottiyanam-2', banglesId: 'comp-bangles-2',
          blouseHex: '#1B2E7A', accentHex: '#C6A15B',
          drapeImage: 'assets/images/products/prod-34.webp',
          palluImage: 'assets/images/looks/pallu-royal-kunjar-blue.webp',
          archivalSource: '',
          note: 'Royal blue elephant procession with a gold zari border, paired with a matching blue blouse, jhumkas, ottiyanam & bangles.'
        },
        {
          shortTitle: 'Chhabdi Royal Blue', title: 'Chhabdi Bhat Royal Blue', mood: 'Classic Chhabdi',
          modelImage: 'assets/images/looks/look-chhabdi-royal-blue.webp',
          sareeId: 'prod-35', blouseId: 'comp-blouse-1', chokerId: 'comp-jewel-1', jhumkaId: 'comp-jhumka-1', ottiyanamId: 'comp-ottiyanam-1', banglesId: 'comp-bangles-1',
          blouseHex: '#1B2E7A', accentHex: '#D7B36A',
          drapeImage: 'assets/images/products/prod-35.webp',
          palluImage: 'assets/images/looks/pallu-chhabdi-royal-blue.webp',
          archivalSource: '',
          note: 'Chhabdi basket lattice with ivory elephants, styled with a sleeveless blue blouse, kundan choker, jhumkas, ottiyanam & kangans.'
        },
        {
          shortTitle: 'Fulvali Green & Pink', title: 'Fulvali Bottle Green & Rani Pink', mood: 'Festive Drape',
          modelImage: 'assets/images/looks/look-fulvali-green-pink.webp',
          sareeId: 'prod-36', blouseId: 'comp-blouse-2', chokerId: 'comp-jewel-2', jhumkaId: 'comp-jhumka-2', ottiyanamId: 'comp-ottiyanam-2', banglesId: 'comp-bangles-2',
          blouseHex: '#1F5C34', accentHex: '#D7B36A',
          drapeImage: 'assets/images/products/prod-36.webp',
          palluImage: 'assets/images/looks/pallu-fulvali-green-pink.webp',
          archivalSource: '',
          note: 'Fulvali floral lattice with a rani pink pallu, styled with a printed green blouse, temple jhumkas, ottiyanam & green bangles.'
        },
        {
          shortTitle: 'Rattan Chok Emerald', title: 'Rattan Chok Emerald & Crimson', mood: 'Zari Statement',
          modelImage: 'assets/images/looks/look-rattan-chok-emerald.webp',
          sareeId: 'prod-37', blouseId: 'comp-blouse-1', chokerId: 'comp-jewel-1', jhumkaId: 'comp-jhumka-1', ottiyanamId: 'comp-ottiyanam-1', banglesId: 'comp-bangles-1',
          blouseHex: '#8B1A2A', accentHex: '#C6A15B',
          drapeImage: 'assets/images/products/prod-37.webp',
          palluImage: 'assets/images/looks/pallu-rattan-chok-emerald.webp',
          archivalSource: '',
          note: 'Emerald Rattan Chok diamonds with a crimson elephant pallu, styled with a crimson blouse, jhumkas, ottiyanam & bangles.'
        },
        {
          shortTitle: 'Teal Fancy Patola', title: 'Teal & Magenta Fancy Patola', mood: 'Evening Soirée',
          modelImage: 'assets/images/looks/look-teal-fancy-patola.webp',
          sareeId: 'prod-38', blouseId: 'comp-blouse-2', chokerId: 'comp-jewel-1', jhumkaId: 'comp-jhumka-1', ottiyanamId: 'comp-ottiyanam-1', banglesId: 'comp-bangles-1',
          blouseHex: '#146A73', accentHex: '#C98A5B',
          drapeImage: 'assets/images/products/prod-38.webp',
          palluImage: 'assets/images/looks/pallu-teal-fancy-patola.webp',
          archivalSource: '',
          note: 'Peacock teal with a magenta pallu and copper zari, styled with a teal blouse, kundan choker, jhumkas, ottiyanam & kangans.'
        },
        {
          shortTitle: 'Vohra Gaji Navy', title: 'Vohra Gaji Navy & Saffron', mood: 'Everyday Heritage',
          modelImage: 'assets/images/looks/look-vohra-gaji-navy-saffron.webp',
          sareeId: 'prod-39', blouseId: 'comp-blouse-2', chokerId: 'comp-jewel-2', jhumkaId: 'comp-jhumka-2', ottiyanamId: 'comp-ottiyanam-2', banglesId: 'comp-bangles-2',
          blouseHex: '#14224F', accentHex: '#D68A2E',
          drapeImage: 'assets/images/products/prod-39.webp',
          palluImage: 'assets/images/looks/pallu-vohra-gaji-navy-saffron.webp',
          archivalSource: '',
          note: 'Navy Vohra Gaji diamonds with saffron borders, styled with a navy blouse, pearl choker, jhumkas, ottiyanam & bangles.'
        }
      ];

      var lookModelImages = [
        'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=85',
        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85'
      ];

      $scope.looks = lookBlueprints.map(function (bp, idx) {
        var saree = findProdById(bp.sareeId) || allSarees[idx % Math.max(1, allSarees.length)] || null;
        var items = [
          { role: 'Saree', product: saree },
          { role: 'Blouse', product: findProdById(bp.blouseId) },
          { role: 'Choker', product: findProdById(bp.chokerId) },
          { role: 'Jhumkas', product: findProdById(bp.jhumkaId) },
          { role: 'Ottiyanam', product: findProdById(bp.ottiyanamId) },
          { role: 'Bangles', product: findProdById(bp.banglesId) }
        ].filter(function (entry) { return !!entry.product; });

        return {
          num: '0' + (idx + 1),
          shortTitle: bp.shortTitle,
          title: bp.title,
          mood: bp.mood,
          note: bp.note,
          blouseHex: bp.blouseHex,
          accentHex: bp.accentHex,
          modelImage: bp.modelImage || lookModelImages[idx % lookModelImages.length],
          image: bp.drapeImage || (saree ? saree.image : 'assets/images/rail/patola-rijks-navratna-drape.webp'),
          palluImage: bp.palluImage || bp.drapeImage,
          archivalSource: bp.archivalSource || '',
          saree: saree,
          swatches: [bp.blouseHex, bp.accentHex, '#FAF8F5'],
          items: items
        };
      });

      $scope.silkCollections = [
        { name: 'Nari Kunjar', subtitle: 'Woman & elephant motif', lookIndex: 0 },
        { name: 'Kunjar Bhat', subtitle: 'Elephant procession', lookIndex: 1 },
        { name: 'Chhabdi Bhat', subtitle: 'Basket lattice', lookIndex: 2 },
        { name: 'Fulvali', subtitle: 'Floral lattice', lookIndex: 3 },
        { name: 'Rattan Chok', subtitle: 'Diamond weave', lookIndex: 4 },
        { name: 'Fancy Patola', subtitle: 'Festive colour play', lookIndex: 5 },
        { name: 'Vohra Gaji', subtitle: 'Heritage geometry', lookIndex: 6 }
      ].map(function (silk) {
        var look = $scope.looks[silk.lookIndex];
        return {
          name: silk.name,
          subtitle: silk.subtitle,
          lookIndex: silk.lookIndex,
          image: look.modelImage,
          accent: look.accentHex
        };
      });
      $scope.pickIndex = 0;

      function responsiveStep(desktopPx, mobilePx) {
        return (window.innerWidth <= 767) ? mobilePx : desktopPx;
      }

      $scope.activeLookIndex = 0;
      $scope.lookOffsets = [];
      $scope.lookStyles = [];
      $scope.currentLook = $scope.looks[0] || null;
      $scope.currentLookOriginalTotal = 0;
      $scope.currentLookEffectiveTotal = 0;
      $scope.currentLookBundleDiscount = 0;
      $scope.currentLookBundleTotal = 0;

      function syncLookState() {
        var len = $scope.looks.length;
        if (!len) return;
        var look = $scope.looks[$scope.activeLookIndex] || $scope.looks[0];
        $scope.currentLook = look;
        $scope.lookOffsets = [];
        $scope.lookStyles = [];
        var step = responsiveStep(195, 130);
        for (var i = 0; i < len; i++) {
          var diff = i - $scope.activeLookIndex;
          if (diff > len / 2) diff -= len;
          if (diff < -len / 2) diff += len;
          var abs = Math.abs(diff);
          $scope.lookOffsets.push(diff);
          $scope.lookStyles.push({
            transform: 'translate3d(' + (diff * step) + 'px, ' + (abs * 14) + 'px, 0) scale(' + (1 - abs * 0.14) + ')',
            zIndex: 20 - abs,
            opacity: abs > 2 ? 0 : (1 - abs * 0.28)
          });
        }
        var orig = look.items.reduce(function (sum, entry) { return sum + Number(entry.product.price || 0); }, 0);
        var eff = look.items.reduce(function (sum, entry) { return sum + ProductService.effectivePrice(entry.product); }, 0);
        var bundleDiscount = Math.round(eff * 0.10);
        $scope.currentLookOriginalTotal = orig;
        $scope.currentLookEffectiveTotal = eff;
        $scope.currentLookBundleDiscount = bundleDiscount;
        $scope.currentLookBundleTotal = Math.max(0, eff - bundleDiscount);
      }

      $scope.selectLook = function (idx) {
        var len = $scope.looks.length;
        if (!len) return;
        $scope.activeLookIndex = ((idx % len) + len) % len;
        $scope.pickIndex = -1;
        for (var i = 0; i < $scope.silkCollections.length; i++) {
          if ($scope.silkCollections[i].lookIndex === $scope.activeLookIndex) {
            $scope.pickIndex = i;
            break;
          }
        }
        syncLookState();
      };
      $scope.prevLook = function () { $scope.selectLook($scope.activeLookIndex - 1); };
      $scope.nextLook = function () { $scope.selectLook($scope.activeLookIndex + 1); };
      syncLookState();

      $scope.isLookWished = function (look) {
        if (!look || !look.items.length) return false;
        return look.items.every(function (entry) { return WishlistService.contains(entry.product.id); });
      };
      $scope.toggleLookWishlist = function (look) {
        if (!look || !look.items.length) return;
        var allWished = $scope.isLookWished(look);
        look.items.forEach(function (entry) {
          if (allWished) {
            if (WishlistService.contains(entry.product.id)) WishlistService.toggle(entry.product.id);
          } else {
            if (!WishlistService.contains(entry.product.id)) WishlistService.toggle(entry.product.id);
          }
        });
        NotificationService.success(allWished
          ? 'Removed "' + look.shortTitle + '" pieces from your wishlist.'
          : 'Saved all ' + look.items.length + ' pieces from "' + look.shortTitle + '" to your wishlist.');
      };

      $scope.addFullLookToBag = function (look) {
        if (!look) return;
        var addedCount = 0;
        look.items.forEach(function (entry) {
          if (entry.product && entry.product.stock > 0) {
            CartService.addItem(entry.product, 1);
            addedCount++;
          }
        });
        if (addedCount > 0) {
          var couponRes = CartService.applyCoupon('LOOK10');
          if (couponRes && couponRes.ok) {
            NotificationService.success('Added full "' + look.shortTitle + '" look (' + addedCount + ' pieces) with 10% bundle savings (LOOK10).');
          } else {
            NotificationService.success('Added ' + addedCount + ' pieces from "' + look.shortTitle + '" to your bag.');
          }
        } else {
          NotificationService.warning('Selected look pieces are currently out of stock.');
        }
      };

      // -----------------------------------------------------------------------
      // SECTION 6: PICK A SILK (Collection rail linked to the lookbook)
      // -----------------------------------------------------------------------
      $scope.selectSilk = function (idx) {
        var len = $scope.silkCollections.length;
        if (!len) return;
        $scope.pickIndex = ((idx % len) + len) % len;
        $scope.selectLook($scope.silkCollections[$scope.pickIndex].lookIndex);
      };
      $scope.prevPick = function () {
        $scope.selectSilk($scope.pickIndex < 0 ? $scope.silkCollections.length - 1 : $scope.pickIndex - 1);
      };
      $scope.nextPick = function () {
        $scope.selectSilk($scope.pickIndex < 0 ? 0 : $scope.pickIndex + 1);
      };

      // -----------------------------------------------------------------------
      // SECTION 7: THE RACK — "Every silk, on the rail." (Chrome Rod + 6 Patola Sarees)
      // Matches all 6 "Try the Look" Patola sarees with transparent wooden-hanger cutouts
      // -----------------------------------------------------------------------
      var rackBlueprints = [
        {
          id: 'prod-1', rackGroup: 'silk-sarees',
          isCutoutHanger: true,
          rackDisplayImage: 'assets/images/rail/hanger-prod-1.png',
          rackGallery: [
            'assets/images/rail/rail-look-navratna-crimson.jpg',
            'assets/images/looks/look-nari-kunjar-crimson.webp',
            'assets/images/rack-models/look-navratna-crimson-seated.jpg',
            'assets/images/rail/patola-rijks-navratna-drape.webp',
            'assets/images/products/prod-1.webp'
          ],
          archivalSource: 'Rijksmuseum AK-MAK-1742-1 (CC0)'
        },
        {
          id: 'prod-4', rackGroup: 'zari-brocade',
          isCutoutHanger: true,
          rackDisplayImage: 'assets/images/rail/hanger-prod-4.png',
          rackGallery: [
            'assets/images/rail/rail-look-rattan-chok-zari.jpg',
            'assets/images/looks/look-rattan-chok-emerald.webp',
            'assets/images/rack-models/look-rattan-chok-zari-seated.jpg',
            'assets/images/rail/patola-lacma-wedding-drape.webp',
            'assets/images/products/prod-4.webp'
          ],
          archivalSource: 'LACMA M.71.37.2 (Public Domain)'
        },
        {
          id: 'prod-5', rackGroup: 'zari-brocade',
          isCutoutHanger: true,
          rackDisplayImage: 'assets/images/rail/hanger-prod-5.png',
          rackGallery: [
            'assets/images/rail/rail-look-bridal-maroon.jpg',
            'assets/images/looks/look-vohra-gaji-navy-saffron.webp',
            'assets/images/rack-models/look-bridal-maroon-seated.jpg',
            'assets/images/rail/patola-honolulu-heirloom-drape.webp',
            'assets/images/products/prod-5.webp'
          ],
          archivalSource: 'Honolulu Museum of Art (Public Domain)'
        },
        {
          id: 'prod-6', rackGroup: 'silk-sarees',
          isCutoutHanger: true,
          rackDisplayImage: 'assets/images/rail/hanger-prod-6.png',
          rackGallery: [
            'assets/images/rail/rail-look-chhabdi-basket.jpg',
            'assets/images/looks/look-chhabdi-royal-blue.webp',
            'assets/images/rack-models/look-chhabdi-basket-seated.jpg',
            'assets/images/rail/patola-cooperhewitt-purple-drape.webp',
            'assets/images/products/prod-6.webp'
          ],
          archivalSource: 'Cooper Hewitt CH 18437535 (Public Domain)'
        },
        {
          id: 'prod-19', rackGroup: 'silk-sarees',
          isCutoutHanger: true,
          rackDisplayImage: 'assets/images/rail/hanger-prod-19.png',
          rackGallery: [
            'assets/images/rail/rail-look-ivory-elephant.jpg',
            'assets/images/looks/look-royal-kunjar-blue.webp',
            'assets/images/rack-models/look-ivory-elephant-seated.jpg',
            'assets/images/rail/patola-cma-kunjar-drape.webp',
            'assets/images/products/prod-19.webp'
          ],
          archivalSource: 'Cleveland Museum of Art 1990.92 (CC0)'
        },
        {
          id: 'prod-9', rackGroup: 'silk-sarees',
          isCutoutHanger: true,
          rackDisplayImage: 'assets/images/rail/hanger-prod-9.png',
          rackGallery: [
            'assets/images/rail/rail-look-popat-kunjar-twill.jpg',
            'assets/images/looks/look-fulvali-green-pink.webp',
            'assets/images/rack-models/look-popat-kunjar-twill-seated.jpg',
            'assets/images/rail/patola-commons-magenta-drape.webp',
            'assets/images/products/prod-9.webp'
          ],
          archivalSource: 'Wikimedia Commons Patola Study (CC BY-SA 4.0)'
        }
      ];

      var rackCatalog = rackBlueprints.map(function (bp) {
        var prod = ProductService.getById(bp.id);
        if (!prod) return null;
        return angular.extend({}, prod, {
          rackGroup: bp.rackGroup,
          isCutoutHanger: !!bp.isCutoutHanger,
          rackDisplayImage: bp.rackDisplayImage || prod.image,
          rackGallery: bp.rackGallery || null,
          archivalSource: bp.archivalSource || ''
        });
      }).filter(Boolean);

      function filterRackBySlug(slug) {
        if (!slug) return rackCatalog.slice();
        if (slug === 'double-ikat') {
          return rackCatalog.filter(function (p) { return p.weavingType === 'Double Ikat'; });
        }
        if (slug === 'single-ikat') {
          return rackCatalog.filter(function (p) { return p.weavingType === 'Single Ikat'; });
        }
        return rackCatalog.filter(function (p) { return p.rackGroup === slug; });
      }

      $scope.rackFilters = [
        { slug: '', label: 'All pieces', count: filterRackBySlug('').length },
        { slug: 'silk-sarees', label: 'Silk Sarees', count: filterRackBySlug('silk-sarees').length },
        { slug: 'double-ikat', label: 'Double Ikat', count: filterRackBySlug('double-ikat').length },
        { slug: 'single-ikat', label: 'Single Ikat', count: filterRackBySlug('single-ikat').length },
        { slug: 'zari-brocade', label: 'Zari & Brocade', count: filterRackBySlug('zari-brocade').length }
      ].filter(function (chip) { return chip.slug === '' || chip.count > 0; });
      $scope.activeRackCategory = '';
      $scope.filteredRackProducts = rackCatalog.slice();
      $scope.hoveredRackProduct = null;
      $scope.currentRackProduct = $scope.filteredRackProducts[0] || null;
      $scope.rackStyles = [];

      function defaultRackProduct() {
        var list = $scope.filteredRackProducts;
        if (!list.length) return null;
        if (window.innerWidth >= 1024 && list.length >= 3) {
          return list[Math.floor((list.length - 1) / 2)];
        }
        return list[0];
      }

      function syncRackState() {
        $scope.currentRackProduct = $scope.hoveredRackProduct || defaultRackProduct();
      }

      $scope.setRackCategory = function (slug) {
        $scope.activeRackCategory = slug;
        $scope.hoveredRackProduct = null;
        $scope.filteredRackProducts = filterRackBySlug(slug);
        syncRackState();
      };

      $scope.hoverRackItem = function (prod) {
        $scope.hoveredRackProduct = prod || null;
        syncRackState();
      };

      $scope.scrollRackRail = function (dir) {
        var rail = document.getElementById('patola-rack-rail');
        if (!rail) return;
        rail.scrollBy({ left: dir * 320, behavior: 'smooth' });
      };

      $scope.openRackDetail = function (prod, event) {
        var target = prod || $scope.currentRackProduct;
        if (!target || !$rootScope.openQuickView) return;
        var originRect = null;
        var hostEl = (event && event.currentTarget && event.currentTarget.closest)
          ? event.currentTarget.closest('.rack-item-wrap')
          : null;
        if (!hostEl) {
          hostEl = document.querySelector('#patola-rack-rail .rack-item-wrap[data-rack-id="' + target.id + '"]');
        }
        if (hostEl) {
          var imgEl = hostEl.querySelector('.rack-cutout-img, .rack-saree-drape, img') || hostEl;
          var r = imgEl.getBoundingClientRect();
          if (r && r.width > 0 && r.height > 0) {
            originRect = { left: r.left, top: r.top, width: r.width, height: r.height };
          }
        }
        $rootScope.openQuickView(target, $scope.filteredRackProducts, originRect);
      };
      syncRackState();

      // -----------------------------------------------------------------------
      // SECTION 9: THE MUSE FILM — HERITAGE STORYTELLING
      // -----------------------------------------------------------------------
      $scope.activeHeritage = 0;
      $scope.heritageChapters = [
        {
          step: '01',
          tag: 'Architectural Inspiration',
          title: 'Motifs Born in Patan Stonework',
          location: 'Rani Ki Vav, Patan',
          image: 'assets/images/craft-heritage.webp',
          alt: 'Intricate geometric stone carvings at Rani Ki Vav stepwell in Patan, Gujarat',
          summary: 'The stepped geometry of Patan’s 11th-century Rani Ki Vav inspired classic Navratna, Fulvali, and Rattan Chok silk patterns still woven today.'
        },
        {
          step: '02',
          tag: 'Warp Preparation',
          title: 'Tensioned Silk & Mathematical Mapping',
          location: 'Salviwad Looms, Patan',
          image: 'assets/images/editorial/patan-double-ikat-loom.webp',
          alt: 'Traditional Patan Double Ikat silk warp threads stretched across a wooden loom',
          summary: 'Thousands of pure mulberry silk warp and weft threads are measured, tied, and resist-dyed in sequence before a single pass of the shuttle.'
        },
        {
          step: '03',
          tag: 'Master Weaving',
          title: 'Two Weavers, One Reversible Cloth',
          location: 'Gujarat Handloom Guild',
          image: 'assets/images/editorial/patan-artisan-weaving.webp',
          alt: 'Master Indian artisans weaving an authentic Patola silk saree on a wooden handloom',
          summary: 'Master weavers work in rhythmic unison across an inclined loom, interlocking dyed warp and weft threads so motifs appear identical on both faces.'
        },
        {
          step: '04',
          tag: 'Finishing & Provenance',
          title: 'Hand-Aligned Precision & Atelier Care',
          location: 'Heritage Silk Atelier',
          image: 'assets/images/rail/patola-met-kunjar-pallu.webp',
          alt: 'Close-up of museum-grade Gujarat Patola Kunjar elephant pallu & double ikat weave',
          summary: 'Every completed Patola undergoes thread-by-thread alignment checks and carries clear weave provenance, dimensions, and atelier lineage.'
        },
        {
          step: '05',
          tag: 'Showroom Curation',
          title: 'From Gujarat Looms to Your Wardrobe',
          location: 'Patola House Heritage, Patan',
          image: 'assets/images/editorial/patan-patola-house.webp',
          alt: 'Patola House heritage showroom exterior in Patan, Gujarat',
          summary: 'Completed heirloom drapes are inspected, catalogued with verified provenance, and presented for discerning collectors worldwide.'
        }
      ];
      $scope.setHeritageChapter = function (idx) {
        $scope.activeHeritage = idx;
      };

      $scope.museFilmPlaying = true;
      $scope.museSoundOn = false;
      $scope.museLeftColumn = [
        { img: 'assets/images/rail/patola-met-kunjar-macro.webp', alt: 'Metropolitan Museum Kunjar elephant Double Ikat detail' },
        { img: 'assets/images/rail/patola-met-kunjar-pallu.webp', alt: 'Handwoven Patola elephant pallu and serrated border' },
        { img: 'assets/images/rail/patola-wovensouls-blue-drape.webp', alt: 'Rare indigo & garnet Patan Double Ikat fragment' },
        { img: 'assets/images/editorial/patan-double-ikat-loom.webp', alt: 'Close-up double ikat loom alignment in Patan' },
        { img: 'assets/images/rail/patola-cooperhewitt-purple-drape.webp', alt: 'Cooper Hewitt 19th-century purple & saffron Patola' }
      ];
      $scope.museRightColumn = [
        { img: 'assets/images/rail/patola-cma-popat-drape.webp', alt: 'Cleveland Museum Silk Patolu Sari trellis border' },
        { img: 'assets/images/rail/patola-lacma-macro.webp', alt: 'LACMA Patola green & crimson resist weave' },
        { img: 'assets/images/rail/patola-wovensouls-tiger-macro.webp', alt: 'Patan Double Ikat tiger and elephant motifs' },
        { img: 'assets/images/editorial/patan-artisan-weaving.webp', alt: 'Gujarat handloom weaver working on Patola shuttle' },
        { img: 'assets/images/rail/patola-rijks-navratna-drape.webp', alt: 'Rijksmuseum Navratna Patan ceremonial Patola' }
      ];

      var audioCtx = null;
      var droneNodes = [];
      function stopAmbientSound() {
        droneNodes.forEach(function (n) {
          try { n.stop(); } catch (e) {}
        });
        droneNodes = [];
        if (audioCtx && audioCtx.state === 'running') {
          audioCtx.suspend();
        }
      }
      $scope.toggleMuseSound = function () {
        $scope.museSoundOn = !$scope.museSoundOn;
        if (!$scope.museSoundOn) {
          stopAmbientSound();
          return;
        }
        try {
          var Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          stopAmbientSound();
          var masterGain = audioCtx.createGain();
          masterGain.gain.value = 0.035;
          masterGain.connect(audioCtx.destination);
          [146.83, 220.0, 293.66].forEach(function (freq) {
            var osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;
            osc.connect(masterGain);
            osc.start();
            droneNodes.push(osc);
          });
        } catch (e) {
          $scope.museSoundOn = false;
        }
      };
      $scope.toggleMuseFilm = function () {
        $scope.museFilmPlaying = !$scope.museFilmPlaying;
      };

      var filmTimer = $interval(function () {
        if ($scope.museFilmPlaying) {
          $scope.activeHeritage = ($scope.activeHeritage + 1) % $scope.heritageChapters.length;
        }
      }, 6500);

      // -----------------------------------------------------------------------
      // SECTION 10: THE MUSE REELS — PATOLA IN MOTION (5 Curved 3D Vertical Cards)
      // -----------------------------------------------------------------------
      $scope.museReels = [
        {
          id: 'reel-1', number: '01', duration: '0:28', fabric: 'Pure Mulberry Silk',
          title: 'Navratna Double Ikat Loom Rhythm', location: 'Patan, Gujarat',
          frames: ['assets/images/products/prod-1.webp', 'assets/images/products/detail-weave.webp', 'assets/images/craft-story.webp'],
          productId: 'prod-1'
        },
        {
          id: 'reel-2', number: '02', duration: '0:34', fabric: 'Mulberry Silk',
          title: 'Rajkot Pan Bhat Palette Story', location: 'Rajkot, Gujarat',
          frames: ['assets/images/products/prod-3.webp', 'assets/images/categories/cat-2.webp', 'assets/images/products/detail-border.webp'],
          productId: 'prod-3'
        },
        {
          id: 'reel-3', number: '03', duration: '0:26', fabric: 'Katan Mulberry Silk',
          title: 'Bridal Zari Pallu & Drape Study', location: 'Surat, Gujarat',
          frames: ['assets/images/products/prod-5.webp', 'assets/images/products/detail-pallu.webp', 'assets/images/craft-atelier.webp'],
          productId: 'prod-5'
        },
        {
          id: 'reel-4', number: '04', duration: '0:31', fabric: 'Pure Twill Mulberry Silk',
          title: 'Popat Kunjar Ceremonial Twill', location: 'Jamnagar, Gujarat',
          frames: ['assets/images/products/prod-9.webp', 'assets/images/categories/cat-6.webp', 'assets/images/products/detail-blouse.webp'],
          productId: 'prod-9'
        },
        {
          id: 'reel-5', number: '05', duration: '0:24', fabric: 'Pure Mulberry Silk',
          title: 'Salviwad Inclined Handloom', location: 'Patan, Gujarat',
          frames: ['assets/images/products/prod-6.webp', 'assets/images/craft-loom.webp', 'assets/images/craft-weaving.webp'],
          productId: 'prod-6'
        }
      ];

      $scope.activeReelIndex = 2;
      $scope.reelPlaying = true;
      $scope.reelProgress = 0;
      $scope.reelFrameStep = 0;
      $scope.reelFullscreen = false;
      $scope.reelStyles = [];
      $scope.currentReel = $scope.museReels[$scope.activeReelIndex];

      function syncReelState() {
        var len = $scope.museReels.length;
        $scope.currentReel = $scope.museReels[$scope.activeReelIndex] || $scope.museReels[0];
        $scope.reelStyles = [];
        var step = responsiveStep(215, 132);
        for (var i = 0; i < len; i++) {
          var diff = i - $scope.activeReelIndex;
          if (diff > len / 2) diff -= len;
          if (diff < -len / 2) diff += len;
          var abs = Math.abs(diff);
          var tx = diff * step;
          var tz = -abs * 90;
          var rotY = diff * -14;
          var scale = Math.max(0.74, 1 - abs * 0.11);
          var opacity = abs > 2 ? 0 : Math.max(0.45, 1 - abs * 0.22);
          $scope.reelStyles.push({
            transform: 'translate3d(' + tx + 'px, 0, ' + tz + 'px) rotateY(' + rotY + 'deg) scale(' + scale + ')',
            opacity: opacity,
            zIndex: 20 - abs
          });
        }
      }

      $scope.selectReel = function (idx) {
        var len = $scope.museReels.length;
        $scope.activeReelIndex = ((idx % len) + len) % len;
        $scope.reelProgress = 0;
        $scope.reelFrameStep = 0;
        syncReelState();
      };
      $scope.prevReel = function () { $scope.selectReel($scope.activeReelIndex - 1); };
      $scope.nextReel = function () { $scope.selectReel($scope.activeReelIndex + 1); };
      $scope.toggleReelPlay = function () { $scope.reelPlaying = !$scope.reelPlaying; };
      $scope.openReelFullscreen = function () { $scope.reelFullscreen = true; };
      $scope.closeReelFullscreen = function () { $scope.reelFullscreen = false; };
      $scope.reelFrameFor = function (reel, idx) {
        if (!reel || !reel.frames || !reel.frames.length) return 'assets/images/products/prod-1.webp';
        if (idx === $scope.activeReelIndex) {
          return reel.frames[$scope.reelFrameStep % reel.frames.length];
        }
        return reel.frames[0];
      };
      syncReelState();

      var reelTimer = $interval(function () {
        if (!$scope.reelPlaying || document.hidden) return;
        $scope.reelProgress += 2;
        if ($scope.reelProgress >= 100) {
          $scope.$applyAsync(function () {
            $scope.reelProgress = 0;
            $scope.nextReel();
          });
          return;
        }
        var nextStep = Math.floor($scope.reelProgress / 34);
        if (nextStep !== $scope.reelFrameStep) {
          $scope.$applyAsync(function () {
            $scope.reelFrameStep = nextStep;
          });
        } else {
          var fills = document.querySelectorAll('.reel-card.is-center .reel-progress-fill, .reel-fullscreen-media .reel-progress-fill');
          for (var f = 0; f < fills.length; f++) {
            fills[f].style.width = $scope.reelProgress + '%';
          }
        }
      }, 180, 0, false);

      // -----------------------------------------------------------------------
      // SECTION 11: THE BRIDAL COLLECTION (Curved Arch Carousel)
      // -----------------------------------------------------------------------
      $scope.bridalProducts = allSarees.filter(function (p) {
        return p.name.toLowerCase().indexOf('bridal') !== -1 ||
          p.categorySlug === 'double-ikat-patola' ||
          p.categorySlug === 'traditional-patola-sarees';
      }).slice(0, 7);
      if ($scope.bridalProducts.length < 3) {
        $scope.bridalProducts = allSarees.slice(0, 5);
      }
      $scope.bridalIndex = Math.min(1, Math.floor($scope.bridalProducts.length / 2));
      $scope.bridalStyles = [];
      $scope.currentBridal = $scope.bridalProducts[$scope.bridalIndex] || $scope.bridalProducts[0];

      function syncBridalState() {
        var len = $scope.bridalProducts.length;
        $scope.currentBridal = $scope.bridalProducts[$scope.bridalIndex] || $scope.bridalProducts[0];
        $scope.bridalStyles = [];
        var step = responsiveStep(255, 145);
        for (var i = 0; i < len; i++) {
          var diff = i - $scope.bridalIndex;
          if (diff > len / 2) diff -= len;
          if (diff < -len / 2) diff += len;
          var abs = Math.abs(diff);
          var tx = diff * step;
          var ty = abs * abs * 16;
          var rot = diff * 6;
          var scale = Math.max(0.76, 1 - abs * 0.11);
          var opacity = abs > 2 ? 0 : Math.max(0.45, 1 - abs * 0.25);
          $scope.bridalStyles.push({
            transform: 'translate3d(' + tx + 'px, ' + ty + 'px, 0) rotate(' + rot + 'deg) scale(' + scale + ')',
            opacity: opacity,
            zIndex: 20 - abs
          });
        }
      }

      $scope.selectBridal = function (idx) {
        var len = $scope.bridalProducts.length;
        if (!len) return;
        $scope.bridalIndex = ((idx % len) + len) % len;
        syncBridalState();
      };
      $scope.prevBridal = function () { $scope.selectBridal($scope.bridalIndex - 1); };
      $scope.nextBridal = function () { $scope.selectBridal($scope.bridalIndex + 1); };
      syncBridalState();

      var lastViewportWidth = window.innerWidth;
      var resizeTimer = null;
      function handleViewportResize() {
        if (window.innerWidth === lastViewportWidth) return;
        lastViewportWidth = window.innerWidth;
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          $scope.$applyAsync(function () {
            syncLookState();
            syncRackState();
            syncReelState();
            syncBridalState();
          });
        }, 140);
      }
      window.addEventListener('resize', handleViewportResize, { passive: true });

      $scope.$on('$destroy', function () {
        $interval.cancel(filmTimer);
        $interval.cancel(reelTimer);
        window.clearTimeout(resizeTimer);
        window.removeEventListener('resize', handleViewportResize);
        stopAmbientSound();
      });

      $scope.testimonials = [
        {
          quote: 'Discovering independent Patan and Rajkot weavers in one curated marketplace made comparing patterns, silk grades, and provenance effortless.',
          author: 'Kavita Mehta',
          city: 'Ahmedabad',
          item: 'Double Ikat Navratna Saree'
        },
        {
          quote: 'Every textile listing clearly states fabric composition, loom origin, and dimensions—giving me complete confidence for my daughter’s bridal trousseau.',
          author: 'Devika Bhatt',
          city: 'Mumbai',
          item: 'Chhabdi Bhat Silk Saree'
        },
        {
          quote: 'As a heritage weaving atelier, PatolaHaat gives our craftsmen a refined digital storefront and direct connection to collectors worldwide.',
          author: 'Harshadbhai Patel',
          city: 'Patan',
          item: 'Patan Looms Atelier'
        }
      ];

      $scope.categoryProductCount = function (slug) {
        return ProductService.getByCategory(slug).length;
      };

      $scope.subscribeNewsletter = function () {
        var email = ($scope.newsletterEmail || '').trim();
        if (!email || email.indexOf('@') === -1) {
          NotificationService.error('Please enter a valid email address.');
          return;
        }
        var subs = DataService.get('newsletterSubscribers', []);
        if (subs.indexOf(email) === -1) subs.push(email);
        DataService.set('newsletterSubscribers', subs);
        $scope.newsletterSuccess = true;
        $scope.newsletterEmail = '';
        NotificationService.success('Subscribed to the PatolaHaat Heritage Journal.');
      };
    }
  ]);

  app.controller('ShopCtrl', [
    '$rootScope', '$scope', '$location', '$routeParams', 'DataService', 'ProductService', 'SellerService', 'CartService', 'WishlistService', 'NotificationService',
    function ($rootScope, $scope, $location, $routeParams, DataService, ProductService, SellerService, CartService, WishlistService, NotificationService) {
      $scope.categories = DataService.get('categories', []);
      $scope.sellers = SellerService.getAll(false);
      $scope.allProducts = ProductService.getAll(false);

      $scope.fabrics = ['Pure Mulberry Silk', 'Mulberry Silk', 'Katan Mulberry Silk', 'Pure Katan Silk', 'Pure Silk', 'Mashru Silk', 'Gaji Silk', 'Silk Cotton Blend'];
      $scope.patterns = ['Navratna', 'Fulvali', 'Pan Bhat', 'Chhabdi Bhat', 'Rattan Chok', 'Vohra Gaji', 'Nari Kunjar', 'Popat Kunjar'];

      $scope.mobileFilterOpen = false;
      $scope.viewMode = 'grid';
      $scope.sortBy = 'popular';
      $scope.pageSize = 9;
      $scope.currentPage = 1;

      var searchParams = $location.search();
      $scope.categoryFilter = searchParams.category || '';
      $scope.filters = {
        query: searchParams.q || '',
        categories: $scope.categoryFilter ? [$scope.categoryFilter] : [],
        sellers: searchParams.seller ? [searchParams.seller] : [],
        fabrics: [],
        patterns: [],
        minPrice: 10000,
        maxPrice: 200000,
        minRating: 0
      };

      $scope.updatePriceRange = function (side) {
        var minValue = $scope.filters.minPrice;
        var maxValue = $scope.filters.maxPrice;
        var minPrice = minValue === null || minValue === undefined || minValue === ''
          ? 10000
          : Number(minValue);
        var maxPrice = maxValue === null || maxValue === undefined || maxValue === ''
          ? 200000
          : Number(maxValue);

        if (!isFinite(minPrice)) minPrice = 10000;
        if (!isFinite(maxPrice)) maxPrice = 200000;
        minPrice = Math.max(10000, Math.min(200000, minPrice));
        maxPrice = Math.max(10000, Math.min(200000, maxPrice));

        if (side === 'min' && minPrice > maxPrice) maxPrice = minPrice;
        if (side === 'max' && maxPrice < minPrice) minPrice = maxPrice;

        $scope.filters.minPrice = minPrice;
        $scope.filters.maxPrice = maxPrice;
        $scope.currentPage = 1;
      };

      $scope.toggleArrayFilter = function (arr, val) {
        var idx = arr.indexOf(val);
        if (idx === -1) arr.push(val);
        else arr.splice(idx, 1);
        $scope.currentPage = 1;
      };

      $scope.setCategoryFilter = function (slug) {
        $scope.categoryFilter = slug || '';
        $scope.filters.categories = slug ? [slug] : [];
        $scope.currentPage = 1;
      };

      $scope.addToCart = function (prod) {
        if (!prod || prod.stock <= 0) return;
        CartService.addItem(prod, 1);
        NotificationService.success('Added "' + prod.name + '" to your cart.');
      };

      $scope.isWished = function (prod) {
        return prod ? WishlistService.contains(prod.id) : false;
      };

      $scope.toggleWish = function (prod) {
        if (!prod) return;
        var added = WishlistService.toggle(prod.id);
        NotificationService.success(added ? 'Saved to your wishlist.' : 'Removed from wishlist.');
      };

      $scope.openQuickView = function (prod) {
        if ($rootScope.openQuickView) $rootScope.openQuickView(prod);
      };

      $scope.clearFilters = function () {
        $scope.categoryFilter = '';
        $scope.filters = {
          query: '',
          categories: [],
          sellers: [],
          fabrics: [],
          patterns: [],
          minPrice: 10000,
          maxPrice: 200000,
          minRating: 0
        };
        $scope.sortBy = 'popular';
        $scope.currentPage = 1;
        $location.search({});
      };

      $scope.filteredProducts = function () {
        var f = $scope.filters;
        var q = (f.query || '').trim().toLowerCase();

        var results = $scope.allProducts.filter(function (p) {
          var price = ProductService.effectivePrice(p);
          if (price < Number(f.minPrice || 10000)) return false;
          if (price > Number(f.maxPrice || 200000)) return false;
          if (f.minRating && Number(p.rating) < Number(f.minRating)) return false;
          if (f.categories.length && f.categories.indexOf(p.categorySlug) === -1) return false;
          if (f.sellers.length && f.sellers.indexOf(p.sellerId) === -1) return false;
          if (f.fabrics.length && f.fabrics.indexOf(p.fabric) === -1) return false;
          if (f.patterns.length && f.patterns.indexOf(p.pattern) === -1) return false;

          if (q) {
            var seller = SellerService.getById(p.sellerId);
            var hay = [p.name, p.categoryName, p.pattern, p.fabric, p.weavingType, p.origin, seller ? seller.shopName : ''].join(' ').toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });

        results.sort(function (a, b) {
          if ($scope.sortBy === 'price-asc') return ProductService.effectivePrice(a) - ProductService.effectivePrice(b);
          if ($scope.sortBy === 'price-desc') return ProductService.effectivePrice(b) - ProductService.effectivePrice(a);
          if ($scope.sortBy === 'newest') return String(b.createdAt).localeCompare(String(a.createdAt));
          return (b.popularity || 0) - (a.popularity || 0);
        });

        return results;
      };

      $scope.totalPages = function () {
        var total = $scope.filteredProducts().length;
        return Math.max(1, Math.ceil(total / $scope.pageSize));
      };

      $scope.pageNumbers = function () {
        var pages = [];
        var max = $scope.totalPages();
        for (var i = 1; i <= max; i++) pages.push(i);
        return pages;
      };

      $scope.paginatedProducts = function () {
        var list = $scope.filteredProducts();
        if ($scope.currentPage > $scope.totalPages()) $scope.currentPage = 1;
        var start = ($scope.currentPage - 1) * $scope.pageSize;
        return list.slice(start, start + $scope.pageSize);
      };

      $scope.setPage = function (n) {
        if (n < 1 || n > $scope.totalPages()) return;
        $scope.currentPage = n;
        window.scrollTo(0, 120);
      };

      $scope.sellerName = function (sellerId) {
        var s = SellerService.getById(sellerId);
        return s ? s.shopName : '';
      };

      $scope.effectivePrice = function (p) {
        return ProductService.effectivePrice(p);
      };
    }
  ]);

  app.controller('ProductDetailCtrl', [
    '$rootScope', '$scope', '$routeParams', '$location', 'ProductService', 'SellerService', 'CartService', 'WishlistService', 'AuthService', 'NotificationService',
    function ($rootScope, $scope, $routeParams, $location, ProductService, SellerService, CartService, WishlistService, AuthService, NotificationService) {
      $scope.product = ProductService.getById($routeParams.id);
      if (!$scope.product) {
        $scope.notFound = true;
        return;
      }

      $scope.seller = SellerService.getById($scope.product.sellerId);
      $scope.gallery = ($scope.product.images && $scope.product.images.length) ? $scope.product.images : [$scope.product.image];
      $scope.activeImage = $scope.gallery[0];
      $scope.archivalReferences = [
        {
          img: 'assets/images/rail/patola-rijks-navratna-drape.webp',
          title: 'Navratna Patan Double Ikat Drape',
          credit: 'Rijksmuseum AK-MAK-1742-1 · CC0'
        },
        {
          img: 'assets/images/rail/patola-met-kunjar-macro.webp',
          title: 'Kunjar Elephant Motif Study',
          credit: 'Metropolitan Museum DP267810 · CC0'
        },
        {
          img: 'assets/images/rail/patola-lacma-macro.webp',
          title: 'Crimson & Olive Resist Detail',
          credit: 'LACMA M.71.37.2 · Public Domain'
        },
        {
          img: 'assets/images/editorial/patan-double-ikat-loom.webp',
          title: 'Inclined Patan Pit-Loom Study',
          credit: 'Patan Loom Archive · CC BY-SA 3.0'
        }
      ];
      $scope.galleryMode = 'photos';
      $scope.pdpWireframe = false;
      $scope.pdpWindSpeed = 1.5;
      $scope.qty = 1;
      $scope.reviews = ProductService.getReviewsForProduct($scope.product.id);
      $scope.similarProducts = ProductService.getAll(false).filter(function (p) {
        return p.id !== $scope.product.id && (p.categorySlug === $scope.product.categorySlug || p.weavingType === $scope.product.weavingType);
      }).slice(0, 4);

      $scope.reviewForm = { rating: 5, title: '', comment: '', customerName: '' };
      var user = AuthService.getCurrentUser();
      if (user) $scope.reviewForm.customerName = user.name;

      $scope.selectImage = function (img) {
        $scope.activeImage = img;
      };

      $scope.openGalleryFullscreen = function () {
        if ($rootScope.openQuickView) {
          $rootScope.openQuickView($scope.product, [$scope.product].concat($scope.similarProducts || []));
        }
      };

      $scope.effectivePrice = function () {
        return ProductService.effectivePrice($scope.product);
      };

      $scope.changeQty = function (delta) {
        var next = $scope.qty + delta;
        if (next < 1) next = 1;
        if (next > ($scope.product.stock || 1)) next = $scope.product.stock || 1;
        $scope.qty = next;
      };

      $scope.addToCart = function () {
        if ($scope.product.stock <= 0) return;
        CartService.addItem($scope.product, $scope.qty);
        NotificationService.success('Added ' + $scope.qty + ' item(s) to your cart.');
      };

      $scope.buyNow = function () {
        if ($scope.product.stock <= 0) return;
        CartService.addItem($scope.product, $scope.qty);
        $location.path('/checkout');
      };

      $scope.isWished = function () {
        return WishlistService.contains($scope.product.id);
      };

      $scope.toggleWishlist = function () {
        var added = WishlistService.toggle($scope.product.id);
        NotificationService.success(added ? 'Saved to your wishlist.' : 'Removed from wishlist.');
      };

      $scope.submitReview = function () {
        if (!$scope.reviewForm.title || !$scope.reviewForm.comment) {
          NotificationService.error('Please enter a review title and comment.');
          return;
        }
        var curr = AuthService.getCurrentUser();
        ProductService.addReview({
          productId: $scope.product.id,
          sellerId: $scope.product.sellerId,
          customerId: curr ? (curr.customerId || curr.id) : 'guest-demo',
          customerName: $scope.reviewForm.customerName || 'Demo Shopper',
          rating: Number($scope.reviewForm.rating),
          title: $scope.reviewForm.title,
          comment: $scope.reviewForm.comment
        });
        $scope.reviews = ProductService.getReviewsForProduct($scope.product.id);
        $scope.product = ProductService.getById($scope.product.id);
        $scope.reviewForm.title = '';
        $scope.reviewForm.comment = '';
        NotificationService.success('Thank you! Your review has been published.');
      };
    }
  ]);

  app.controller('CategoriesCtrl', ['$scope', 'DataService', 'ProductService', function ($scope, DataService, ProductService) {
    $scope.categories = DataService.get('categories', []);
    attachCategoryProducts($scope, ProductService);
    $scope.countFor = function (slug) {
      return ProductService.getByCategory(slug).length;
    };
  }]);

  app.controller('CategoryDetailCtrl', ['$scope', '$routeParams', 'DataService', 'ProductService', function ($scope, $routeParams, DataService, ProductService) {
    var categories = DataService.get('categories', []);
    $scope.category = categories.filter(function (c) { return c.slug === $routeParams.slug; })[0] || null;
    $scope.products = $scope.category ? ProductService.getByCategory($scope.category.slug) : [];
  }]);

  app.controller('SellersCtrl', ['$scope', 'SellerService', 'ProductService', function ($scope, SellerService, ProductService) {
    $scope.sellers = SellerService.getAll(false);
    $scope.cityFilter = '';
    $scope.searchText = '';
    $scope.cities = ['Patan', 'Rajkot', 'Ahmedabad', 'Surat', 'Vadodara', 'Jamnagar'];

    $scope.selectCity = function (city) {
      $scope.cityFilter = ($scope.cityFilter === city) ? '' : city;
    };

    $scope.filteredSellers = function () {
      var q = ($scope.searchText || '').trim().toLowerCase();
      return $scope.sellers.filter(function (s) {
        if ($scope.cityFilter && s.city !== $scope.cityFilter) return false;
        if (q) {
          var hay = (s.shopName + ' ' + s.city + ' ' + s.specialty + ' ' + s.ownerName).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
    };

    $scope.productCount = function (sellerId) {
      return ProductService.getBySeller(sellerId, false).length;
    };
  }]);

  app.controller('SellerStoreCtrl', ['$scope', '$routeParams', 'SellerService', 'ProductService', function ($scope, $routeParams, SellerService, ProductService) {
    $scope.seller = SellerService.getById($routeParams.id);
    $scope.products = $scope.seller ? ProductService.getBySeller($scope.seller.id, false) : [];
  }]);

  app.controller('ContactCtrl', ['$scope', 'DataService', 'NotificationService', function ($scope, DataService, NotificationService) {
    $scope.form = { name: '', email: '', subject: 'Marketplace Inquiry', message: '' };
    $scope.submitted = false;

    $scope.submitContact = function () {
      if (!$scope.form.name || !$scope.form.email || !$scope.form.message) {
        NotificationService.error('Please fill in your name, email, and message.');
        return;
      }
      var list = DataService.get('contactMessages', []);
      list.unshift(angular.extend({ id: window.PatolaUtils.uid('msg'), date: new Date().toISOString().slice(0, 10) }, $scope.form));
      DataService.set('contactMessages', list);
      $scope.submitted = true;
      $scope.form = { name: '', email: '', subject: 'Marketplace Inquiry', message: '' };
      NotificationService.success('Thank you for contacting PatolaHaat. Our concierge team has received your inquiry.');
    };
  }]);

  app.controller('FaqCtrl', ['$scope', function ($scope) {
    $scope.openIndex = 0;
    $scope.toggleFaq = function (idx) {
      $scope.openIndex = ($scope.openIndex === idx) ? -1 : idx;
    };
    $scope.faqs = [
      { q: 'What is PatolaHaat?', a: 'PatolaHaat is India’s curated multi-vendor marketplace uniting master Patan Double Ikat weavers, Rajkot silk houses, and independent Gujarat textile ateliers with collectors worldwide.' },
      { q: 'What is the difference between Patan Double Ikat and Rajkot Single Ikat?', a: 'In Patan Double Ikat, both warp and weft threads are resist-dyed before weaving so patterns appear razor-sharp and reversible on both sides. In Rajkot Single Ikat, typically the weft or warp is resist-dyed, creating luminous, versatile silk drapes.' },
      { q: 'How do I verify fabric grade and weave authenticity?', a: 'Every PatolaHaat listing includes documented weaving technique, silk composition, motif lineage, dimensions, and verified atelier origin details.' },
      { q: 'How can independent sellers list their Patola collections?', a: 'Weavers and textile houses can register via Become a Seller or Seller Registration, create product listings with detailed weave specifications, manage orders, and track payouts inside the Seller Studio.' },
      { q: 'How do coupons and checkout work?', a: 'On the Cart or Checkout page, enter a valid promo code such as HERITAGE10 or PATOLA15, select or enter your delivery address, choose a payment method, and place your order.' },
      { q: 'How are orders packaged and shipped?', a: 'All sarees are wrapped in breathable, moisture-resistant muslin cloth and dispatched within 3–5 business days with transit insurance. Orders above ₹15,000 qualify for complimentary shipping.' }
    ];
  }]);

  app.controller('StaticPublicCtrl', ['$scope', 'DataService', function ($scope, DataService) {
    $scope.settings = DataService.getSettings();
  }]);
})();
