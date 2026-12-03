(function () {
  'use strict';

  var app = angular.module('patolaApp');

  app.controller('HomeCtrl', [
    '$scope', 'DataService', 'ProductService', 'SellerService', 'NotificationService',
    function ($scope, DataService, ProductService, SellerService, NotificationService) {
      $scope.categories = DataService.get('categories', []);
      $scope.featuredProducts = ProductService.getFeatured().slice(0, 8);
      $scope.featuredSellers = SellerService.getFeatured();
      $scope.newsletterEmail = '';
      $scope.newsletterSuccess = false;

      // Interactive 3D Hero Controls
      $scope.activeMotif = 'navratna';
      $scope.wireframeMode = false;
      $scope.heroMotifs = [
        { key: 'navratna', label: 'Navratna' },
        { key: 'fulvali', label: 'Fulvali' },
        { key: 'panbhat', label: 'Pan Bhat' },
        { key: 'rattanchok', label: 'Rattan Chok' }
      ];
      $scope.setHeroMotif = function (key) {
        $scope.activeMotif = key;
      };
      $scope.toggleWireframe = function () {
        $scope.wireframeMode = !$scope.wireframeMode;
      };

      // Scroll-Triggered & Interactive Warp-Weft Odyssey
      $scope.odysseyChapter = 0;
      $scope.odysseyChapters = [
        {
          step: '01',
          title: 'Tensioned Silk Warp',
          summary: 'Hundreds of pure mulberry silk warp threads are mapped and stretched with mathematical discipline before a single drop of dye touches the yarn.'
        },
        {
          step: '02',
          title: 'Sequential Resist Binding',
          summary: 'Sections of warp and weft bundles are hand-tied in precise intervals so each immersion dyes only the intended geometric colour band.'
        },
        {
          step: '03',
          title: 'Double-Ikat Alignment',
          summary: 'During weaving, each dyed weft thread interlocks with the dyed warp to form crisp, reversible motifs on both faces of the cloth.'
        },
        {
          step: '04',
          title: 'Luminous Heirloom Drape',
          summary: 'Finished with zari borders and hand-knotted tassels, every piece enters PatolaHaat with clear measurements, fabric grade, and seller origin.'
        }
      ];
      $scope.setOdysseyChapter = function (idx) {
        $scope.odysseyChapter = idx;
      };

      $scope.testimonials = [
        {
          quote: 'Discovering independent Patan and Rajkot weavers in one organized marketplace made comparing patterns and prices effortless.',
          author: 'Kavita M.',
          city: 'Ahmedabad (Sample Testimonial)',
          item: 'Double Ikat Navratna Saree'
        },
        {
          quote: 'Every textile listing clearly mentions fabric composition, loom origin, and dimensions without having to message multiple WhatsApp groups.',
          author: 'Devika B.',
          city: 'Mumbai (Sample Testimonial)',
          item: 'Chhabdi Bhat Silk Saree'
        },
        {
          quote: 'As an independent studio, PatolaHaat gives our weavers a dedicated storefront and transparent order management.',
          author: 'Harshadbhai P.',
          city: 'Patan (Sample Seller Story)',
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
        NotificationService.success('Subscribed to PatolaHaat heritage updates (demo).');
      };
    }
  ]);

  app.controller('ShopCtrl', [
    '$scope', '$location', '$routeParams', 'DataService', 'ProductService', 'SellerService',
    function ($scope, $location, $routeParams, DataService, ProductService, SellerService) {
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
      $scope.filters = {
        query: searchParams.q || '',
        categories: searchParams.category ? [searchParams.category] : [],
        sellers: searchParams.seller ? [searchParams.seller] : [],
        fabrics: [],
        patterns: [],
        maxPrice: 200000,
        minRating: 0
      };

      $scope.toggleArrayFilter = function (arr, val) {
        var idx = arr.indexOf(val);
        if (idx === -1) arr.push(val);
        else arr.splice(idx, 1);
        $scope.currentPage = 1;
      };

      $scope.clearFilters = function () {
        $scope.filters = {
          query: '',
          categories: [],
          sellers: [],
          fabrics: [],
          patterns: [],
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
    '$scope', '$routeParams', '$location', 'ProductService', 'SellerService', 'CartService', 'WishlistService', 'AuthService', 'NotificationService',
    function ($scope, $routeParams, $location, ProductService, SellerService, CartService, WishlistService, AuthService, NotificationService) {
      $scope.product = ProductService.getById($routeParams.id);
      if (!$scope.product) {
        $scope.notFound = true;
        return;
      }

      $scope.seller = SellerService.getById($scope.product.sellerId);
      $scope.gallery = ($scope.product.images && $scope.product.images.length) ? $scope.product.images : [$scope.product.image];
      $scope.activeImage = $scope.gallery[0];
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
        NotificationService.success('Demo review submitted and saved locally.');
      };
    }
  ]);

  app.controller('CategoriesCtrl', ['$scope', 'DataService', 'ProductService', function ($scope, DataService, ProductService) {
    $scope.categories = DataService.get('categories', []);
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
      NotificationService.success('Demo inquiry recorded locally. Thank you for contacting PatolaHaat.');
    };
  }]);

  app.controller('FaqCtrl', ['$scope', function ($scope) {
    $scope.openIndex = 0;
    $scope.toggleFaq = function (idx) {
      $scope.openIndex = ($scope.openIndex === idx) ? -1 : idx;
    };
    $scope.faqs = [
      { q: 'What is PatolaHaat?', a: 'PatolaHaat is a frontend prototype of a multi-vendor digital marketplace designed to connect independent Patola saree and textile sellers across Gujarat with buyers worldwide.' },
      { q: 'Is PatolaHaat a live ecommerce store processing real payments?', a: 'No. This application is a frontend-only prototype using mock data and browser LocalStorage. All accounts, orders, and checkout flows are simulated.' },
      { q: 'What is the difference between Patan Double Ikat and Rajkot Single Ikat?', a: 'In Patan Double Ikat, both warp and weft threads are resist-dyed before weaving so patterns appear crisp on both sides. In Rajkot Single Ikat, typically the weft or warp is resist-dyed, creating luminous, versatile weaves.' },
      { q: 'How can independent sellers list their Patola collections?', a: 'Weavers and textile houses can register via Become a Seller or Seller Registration, create product listings with local image previews, manage orders, and track simulated earnings.' },
      { q: 'How do demo coupons and checkout work?', a: 'On the Cart or Checkout page, enter a demo coupon such as HERITAGE10 or PATOLA15, select or enter a shipping address, pick a simulated payment option, and place a demo order.' },
      { q: 'Can I reset the prototype data back to its initial state?', a: 'Yes. Sign in as Demo Admin and visit Admin > Platform Settings to click Reset Demo Data at any time.' }
    ];
  }]);

  app.controller('StaticPublicCtrl', ['$scope', 'DataService', function ($scope, DataService) {
    $scope.settings = DataService.getSettings();
  }]);
})();
