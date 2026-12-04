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
    '$scope', 'DataService', 'ProductService', 'SellerService', 'NotificationService',
    function ($scope, DataService, ProductService, SellerService, NotificationService) {
      $scope.categories = DataService.get('categories', []);
      attachCategoryProducts($scope, ProductService);
      $scope.bestSellingProducts = ProductService.getBestSellers(4);
      var bestIds = $scope.bestSellingProducts.map(function (p) { return p.id; });
      $scope.newArrivals = ProductService.getNewArrivals(4, bestIds);
      $scope.featuredProducts = ProductService.getFeatured().slice(0, 8);
      $scope.featuredSellers = SellerService.getFeatured();
      $scope.newsletterEmail = '';
      $scope.newsletterSuccess = false;

      // Authentic Craftsmanship / Our Heritage Interactive Story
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
          image: 'assets/images/craft-loom.webp',
          alt: 'Traditional Patan Double Ikat silk warp threads stretched across a wooden loom',
          summary: 'Thousands of pure mulberry silk warp and weft threads are measured, tied, and resist-dyed in sequence before a single pass of the shuttle.'
        },
        {
          step: '03',
          tag: 'Master Weaving',
          title: 'Two Weavers, One Reversible Cloth',
          location: 'Gujarat Handloom Guild',
          image: 'assets/images/craft-weaving.webp',
          alt: 'Master Indian artisans weaving an authentic Patola silk saree on a wooden handloom',
          summary: 'Master weavers work in rhythmic unison across an inclined loom, interlocking dyed warp and weft threads so motifs appear identical on both faces.'
        },
        {
          step: '04',
          tag: 'Finishing & Provenance',
          title: 'Hand-Aligned Precision & Atelier Care',
          location: 'Heritage Silk Atelier',
          image: 'assets/images/craft-story.webp',
          alt: 'Close-up of artisan hands aligning crisp red, ivory, and indigo Double Ikat motifs on the loom',
          summary: 'Every completed Patola undergoes thread-by-thread alignment checks and carries clear weave provenance, dimensions, and atelier lineage.'
        }
      ];
      $scope.setHeritageChapter = function (idx) {
        $scope.activeHeritage = idx;
      };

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
