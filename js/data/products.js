(function () {
  'use strict';

  window.PATOLA_MOCK = window.PATOLA_MOCK || {};

  window.PATOLA_MOCK.products = (function () {
    var detailGallery = [
      'assets/images/products/detail-pallu.webp',
      'assets/images/products/detail-border.webp',
      'assets/images/products/detail-weave.webp',
      'assets/images/products/detail-blouse.webp'
    ];

    function makeProduct(p) {
      return Object.assign({
        images: [p.image, detailGallery[p.idNum % 4], detailGallery[(p.idNum + 1) % 4]],
        videoUrl: '',
        shippingInfo: 'Dispatched within 3-5 business days in moisture-resistant muslin packaging with transit insurance.',
        returnEligibility: '7-day return eligibility for unused pieces with intact handloom tags.',
        authenticityDetails: 'Handloom woven in Gujarat with documented motif lineage and Silk Mark inspired fiber declaration.',
        status: 'approved',
        featured: false,
        popularity: 100 - p.idNum * 2,
        createdAt: '2026-10-' + String((p.idNum % 28) + 1).padStart(2, '0')
      }, p);
    }

    return [
      makeProduct({
        id: 'prod-1', idNum: 1, sku: 'PH-PTN-001',
        name: 'Navratna Nine-Gem Patan Double Ikat Silk Saree',
        sellerId: 'seller-1', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 165000, discountPrice: 149000, stock: 3, rating: 4.9, reviewCount: 18, featured: true,
        popularity: 99, createdAt: '2026-11-18',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Navratna', color: 'Royal Burgundy, Crimson & Antique Gold',
        sareeLength: '6.3 meters (including 0.9m blouse)', blousePiece: 'Included (Unstitched matching border)',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-1.webp',
        description: 'Classic Navratna nine-gem geometric grid handwoven in Patan using double-ikat resist dyeing in royal burgundy, crimson, and antique gold.'
      }),
      makeProduct({
        id: 'prod-2', idNum: 2, sku: 'PH-PTN-002',
        name: 'Fulvali Floral Lattice Patan Double Ikat Saree',
        sellerId: 'seller-1', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 142000, discountPrice: 132000, stock: 2, rating: 4.9, reviewCount: 14, featured: true,
        popularity: 96, createdAt: '2026-11-24',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Fulvali', color: 'Deep Indigo, Garnet & Ivory',
        sareeLength: '6.2 meters', blousePiece: 'Included (Running silk)',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-2.webp',
        description: 'Symmetrical Fulvali floral medallions arranged across an indigo and garnet field with crisp temple borders and hand-knotted fringes.'
      }),
      makeProduct({
        id: 'prod-3', idNum: 3, sku: 'PH-RJK-003',
        name: 'Pan Bhat Emerald & Wine Rajkot Single Ikat Saree',
        sellerId: 'seller-2', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 28500, discountPrice: 24900, stock: 8, rating: 4.8, reviewCount: 22, featured: true,
        popularity: 98, createdAt: '2026-11-10',
        fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Pan Bhat', color: 'Emerald Green, Wine & Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included (0.85m Contrast Wine)',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-3.webp',
        description: 'Graceful Pan Bhat pipal leaf motifs framed by deep emerald and gold-toned zari borders, offering a luminous wedding drape.'
      }),
      makeProduct({
        id: 'prod-4', idNum: 4, sku: 'PH-FNC-004',
        name: 'Rattan Chok Crimson & Zari Fancy Patola Saree',
        sellerId: 'seller-3', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 38500, discountPrice: 34900, stock: 6, rating: 4.8, reviewCount: 15, featured: true,
        popularity: 92, createdAt: '2026-11-28',
        fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Rattan Chok', color: 'Crimson & Antique Zari Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included (Zari Bordered)',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-4.webp',
        description: 'Statement festive Patola saree featuring diamond Rattan Chok motifs and intricately woven antique zari pallu ends.'
      }),
      makeProduct({
        id: 'prod-5', idNum: 5, sku: 'PH-TRD-005',
        name: 'Vohra Gaji Bridal Maroon Traditional Patola Saree',
        sellerId: 'seller-4', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 54000, discountPrice: 48500, stock: 5, rating: 4.9, reviewCount: 11, featured: true,
        popularity: 94, createdAt: '2026-11-15',
        fabric: 'Katan Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Vohra Gaji', color: 'Bridal Maroon & Antique Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included (Zari Bordered)',
        origin: 'Surat, Gujarat', image: 'assets/images/products/prod-5.webp',
        description: 'Traditional bridal saree uniting classic Vohra Gaji geometry with Surat antique zari pallu craftsmanship.'
      }),
      makeProduct({
        id: 'prod-6', idNum: 6, sku: 'PH-PTN-006',
        name: 'Chhabdi Bhat Basket Motif Double Ikat Saree',
        sellerId: 'seller-7', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 185000, discountPrice: null, stock: 2, rating: 5.0, reviewCount: 9, featured: true,
        popularity: 95, createdAt: '2026-11-26',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Chhabdi Bhat', color: 'Crimson, Charcoal & Ivory',
        sareeLength: '6.25 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-6.webp',
        description: 'Collector-grade Chhabdi Bhat floral basket motif woven over several months with razor-sharp reversible double-ikat alignment.'
      }),
      makeProduct({
        id: 'prod-7', idNum: 7, sku: 'PH-TRD-007',
        name: 'Nari Kunjar Heritage Maroon & Gold Traditional Saree',
        sellerId: 'seller-2', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 44000, discountPrice: 39800, stock: 6, rating: 4.8, reviewCount: 13, featured: false,
        popularity: 89, createdAt: '2026-11-05',
        fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Nari Kunjar',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-7.webp',
        description: 'Ceremonial elephant and lion motif traditional Patola rendered in rich charcoal, crimson, and antique gold silk.'
      }),
      makeProduct({
        id: 'prod-8', idNum: 8, sku: 'PH-SMI-008',
        name: 'Mustard & Maroon Patan Semi Ikat Patola Saree',
        sellerId: 'seller-5', categorySlug: 'semi-ikat-patola', categoryName: 'Semi Ikat Patola',
        price: 32500, discountPrice: 28800, stock: 9, rating: 4.7, reviewCount: 10, featured: false,
        popularity: 86, createdAt: '2026-11-27',
        fabric: 'Pure Mulberry Silk', weavingType: 'Semi Ikat', pattern: 'Navratna',
        sareeLength: '6.3 meters', blousePiece: 'Included (Contrast Maroon)',
        origin: 'Vadodara, Gujarat', image: 'assets/images/products/prod-8.webp',
        description: 'Lustrous golden-ochre body framed by hand-tied Navratna ikat borders and a crisp geometric pallu.'
      }),
      makeProduct({
        id: 'prod-9', idNum: 9, sku: 'PH-TWL-009',
        name: 'Popat Kunjar Ceremonial Twill Ikat Silk Saree',
        sellerId: 'seller-6', categorySlug: 'twill-ikat-sarees', categoryName: 'Twill Ikat Sarees',
        price: 29200, discountPrice: 25800, stock: 7, rating: 4.8, reviewCount: 8, featured: false,
        popularity: 85, createdAt: '2026-11-29',
        fabric: 'Pure Twill Mulberry Silk', weavingType: 'Twill Ikat', pattern: 'Popat Kunjar',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Jamnagar, Gujarat', image: 'assets/images/products/prod-9.webp',
        description: 'Supple twill-weave silk saree adorned with ceremonial elephant motifs and a finely knotted fringe pallu.'
      }),
      makeProduct({
        id: 'prod-10', idNum: 10, sku: 'PH-RJK-010',
        name: 'Indigo & Crimson Single Ikat Rajkot Silk Saree',
        sellerId: 'seller-8', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 24000, discountPrice: 21500, stock: 9, rating: 4.6, reviewCount: 7, featured: false,
        popularity: 83, createdAt: '2026-11-08',
        fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-10.webp',
        description: 'Deep indigo ikat saree accented with crimson floral clusters and gold border bands for evening receptions.'
      }),
      makeProduct({
        id: 'prod-11', idNum: 11, sku: 'PH-TRD-011',
        name: 'Ivory & Maroon Pan Bhat Traditional Patola Saree',
        sellerId: 'seller-1', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 136000, discountPrice: 124500, stock: 4, rating: 4.9, reviewCount: 12, featured: false,
        popularity: 91, createdAt: '2026-11-19',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Pan Bhat',
        sareeLength: '6.3 meters', blousePiece: 'Included (Running silk)',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-11.webp',
        description: 'Iconic traditional Pan Bhat saree woven in charcoal, ivory, and Patola crimson with antique gold zari stripes.'
      }),
      makeProduct({
        id: 'prod-12', idNum: 12, sku: 'PH-FNC-012',
        name: 'Crimson & Antique Gold Bridal Fancy Patola Saree',
        sellerId: 'seller-10', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 46500, discountPrice: 42000, stock: 5, rating: 4.8, reviewCount: 9, featured: false,
        popularity: 87, createdAt: '2026-11-22',
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Rattan Chok',
        sareeLength: '6.3 meters', blousePiece: 'Included (Contrast Wine)',
        origin: 'Surat, Gujarat', image: 'assets/images/products/prod-12.webp',
        description: 'Regal crimson silk drape featuring intricate geometric lattices, animal borders, and a rich gold zari pallu.'
      }),
      makeProduct({
        id: 'prod-13', idNum: 13, sku: 'PH-DIK-013',
        name: 'Patan Crimson Elephant Double Ikat Heirloom Saree',
        sellerId: 'seller-7', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 158000, discountPrice: null, stock: 2, rating: 4.9, reviewCount: 6, featured: false,
        popularity: 88, createdAt: '2026-11-25',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Nari Kunjar',
        sareeLength: '6.25 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-13.webp',
        description: 'Reversible double-ikat saree in traditional Patola crimson with balanced royal elephant medallions.'
      }),
      makeProduct({
        id: 'prod-14', idNum: 14, sku: 'PH-SMI-014',
        name: 'Saffron & Garnet Semi Ikat Patola Silk Saree',
        sellerId: 'seller-9', categorySlug: 'semi-ikat-patola', categoryName: 'Semi Ikat Patola',
        price: 31200, discountPrice: 27900, stock: 11, rating: 4.7, reviewCount: 8, featured: false,
        popularity: 82, createdAt: '2026-11-21',
        fabric: 'Gaji Silk', weavingType: 'Semi Ikat', pattern: 'Fulvali',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-14.webp',
        description: 'Lustrous saffron and garnet gaji silk semi-ikat saree with diamond floral latticework.'
      }),
      makeProduct({
        id: 'prod-15', idNum: 15, sku: 'PH-TRD-015',
        name: 'Heirloom Navratna Crimson & Black Traditional Saree',
        sellerId: 'seller-1', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 129500, discountPrice: 118000, stock: 3, rating: 4.9, reviewCount: 7, featured: false,
        popularity: 84, createdAt: '2026-11-12',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Navratna', color: 'Royal Burgundy, Crimson & Antique Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-15.webp',
        description: 'Traditional Gujarati diamond-lattice Patola saree finished with classic black and ivory elephant borders.'
      }),
      makeProduct({
        id: 'prod-16', idNum: 16, sku: 'PH-RJK-016',
        name: 'Crimson & Indigo Checkered Rajkot Single Ikat Saree',
        sellerId: 'seller-2', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 26800, discountPrice: 23900, stock: 7, rating: 4.7, reviewCount: 11, featured: false,
        popularity: 81, createdAt: '2026-11-16',
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Chhabdi Bhat',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-16.webp',
        description: 'Distinctive Rajkot single-ikat saree contrasting crimson and deep indigo Chhabdi Bhat panels.'
      }),
      makeProduct({
        id: 'prod-17', idNum: 17, sku: 'PH-FNC-017',
        name: 'Plum & Antique Gold Fancy Patola Silk Saree',
        sellerId: 'seller-3', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 36800, discountPrice: 32900, stock: 10, rating: 4.8, reviewCount: 9, featured: false,
        popularity: 80, createdAt: '2026-11-30',
        fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Vohra Gaji',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-17.webp',
        description: 'Dramatic plum and wine silk saree woven with intricate star and diamond motifs and golden border accents.'
      }),
      makeProduct({
        id: 'prod-18', idNum: 18, sku: 'PH-TRD-018',
        name: 'Royal Burgundy Heritage Bridal Traditional Saree',
        sellerId: 'seller-4', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 62000, discountPrice: 56500, stock: 4, rating: 4.9, reviewCount: 10, featured: false,
        popularity: 86, createdAt: '2026-11-09',
        fabric: 'Pure Katan Silk', weavingType: 'Single Ikat', pattern: 'Nari Kunjar',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Surat, Gujarat', image: 'assets/images/products/prod-18.webp',
        description: 'Deep burgundy silk saree woven with ivory geometric medallions and ceremonial zari pallu.'
      }),
      makeProduct({
        id: 'prod-19', idNum: 19, sku: 'PH-RJK-019',
        name: 'Ivory & Charcoal Elephant Rajkot Single Ikat Saree',
        sellerId: 'seller-5', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 27500, discountPrice: 24500, stock: 8, rating: 4.6, reviewCount: 7, featured: false,
        popularity: 77, createdAt: '2026-11-04',
        fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Popat Kunjar',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Vadodara, Gujarat', image: 'assets/images/products/prod-19.webp',
        description: 'Regal procession of ivory and ochre elephant motifs across a deep charcoal field with temple borders.'
      }),
      makeProduct({
        id: 'prod-20', idNum: 20, sku: 'PH-TWL-020',
        name: 'Jamnagar Crimson & Indigo Twill Ikat Saree',
        sellerId: 'seller-6', categorySlug: 'twill-ikat-sarees', categoryName: 'Twill Ikat Sarees',
        price: 31400, discountPrice: 28200, stock: 6, rating: 4.8, reviewCount: 6, featured: false,
        popularity: 79, createdAt: '2026-11-23',
        fabric: 'Heavy Twill Mulberry Silk', weavingType: 'Twill Ikat', pattern: 'Rattan Chok',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Jamnagar, Gujarat', image: 'assets/images/products/prod-20.webp',
        description: 'Generously proportioned twill-ikat silk saree uniting indigo diamond bands with crisp crimson floral borders.'
      }),
      makeProduct({
        id: 'prod-21', idNum: 21, sku: 'PH-PTN-021',
        name: 'Patan Popat Kunjar Collector Double Ikat Saree',
        sellerId: 'seller-1', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 192000, discountPrice: null, stock: 1, rating: 5.0, reviewCount: 7, featured: false,
        popularity: 93, createdAt: '2026-11-20',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Popat Kunjar',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-21.webp',
        description: 'Exhibition-calibre Popat Kunjar double-ikat saree with balanced royal elephant motifs in garnet and gold.'
      }),
      makeProduct({
        id: 'prod-22', idNum: 22, sku: 'PH-RJK-022',
        name: 'Garnet & Indigo Navratna Rajkot Single Ikat Saree',
        sellerId: 'seller-8', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 23000, discountPrice: 19900, stock: 10, rating: 4.6, reviewCount: 8, featured: false,
        popularity: 76, createdAt: '2026-10-28',
        fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Navratna',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-22.webp',
        description: 'Vibrant garnet field contrasted by deep indigo Navratna borders for effortless festive elegance.'
      }),
      makeProduct({
        id: 'prod-23', idNum: 23, sku: 'PH-SMI-023',
        name: 'Rosewood & Ivory Semi Ikat Patola Saree',
        sellerId: 'seller-9', categorySlug: 'semi-ikat-patola', categoryName: 'Semi Ikat Patola',
        price: 29800, discountPrice: 26900, stock: 13, rating: 4.7, reviewCount: 10, featured: false,
        popularity: 78, createdAt: '2026-11-17',
        fabric: 'Pure Silk', weavingType: 'Semi Ikat', pattern: 'Chhabdi Bhat',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-23.webp',
        description: 'Soft rosewood-crimson silk semi-ikat saree adorned with ivory diamond motifs and delicate border geometry.'
      }),
      makeProduct({
        id: 'prod-24', idNum: 24, sku: 'PH-SMI-024',
        name: 'Earthy Wine & Gold Vohra Gaji Semi Ikat Saree',
        sellerId: 'seller-5', categorySlug: 'semi-ikat-patola', categoryName: 'Semi Ikat Patola',
        price: 33800, discountPrice: 29900, stock: 9, rating: 4.7, reviewCount: 6, featured: false,
        popularity: 75, createdAt: '2026-11-14',
        fabric: 'Mashru Silk', weavingType: 'Semi Ikat', pattern: 'Vohra Gaji',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Vadodara, Gujarat', image: 'assets/images/products/prod-24.webp',
        description: 'Satin-smooth mashru silk semi-ikat saree woven in signature wine, ivory, and gold Vohra Gaji checks.'
      }),
      makeProduct({
        id: 'prod-25', idNum: 25, sku: 'PH-DIK-025',
        name: 'Rattan Chok Midnight & Emerald Double Ikat Saree',
        sellerId: 'seller-7', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 148000, discountPrice: 139000, stock: 2, rating: 4.9, reviewCount: 5, featured: false,
        popularity: 90, createdAt: '2026-11-26',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Rattan Chok',
        sareeLength: '6.25 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-25.webp',
        description: 'Deep midnight-green and crimson double-ikat silk saree featuring glowing antique gold Rattan Chok geometry.'
      }),
      makeProduct({
        id: 'prod-26', idNum: 26, sku: 'PH-FNC-026',
        name: 'Royal Maroon & Emerald Fancy Patola Silk Saree',
        sellerId: 'seller-10', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 51000, discountPrice: 46000, stock: 4, rating: 4.8, reviewCount: 7, featured: false,
        popularity: 81, createdAt: '2026-11-13',
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Surat, Gujarat', image: 'assets/images/products/prod-26.webp',
        description: 'Rich ceremonial maroon drape finished with delicate Fulvali floral motifs and contrasting jewel-toned pallu.'
      }),
      makeProduct({
        id: 'prod-27', idNum: 27, sku: 'PH-RJK-027',
        name: 'Garnet & Charcoal Rajkot Single Ikat Saree',
        sellerId: 'seller-2', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 25500, discountPrice: 22800, stock: 7, rating: 4.7, reviewCount: 9, featured: false,
        popularity: 74, createdAt: '2026-11-02',
        fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Pan Bhat', color: 'Emerald Green, Wine & Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-27.webp',
        description: 'Luminous garnet field complemented by charcoal temple borders and crisp single-ikat precision.'
      }),
      makeProduct({
        id: 'prod-28', idNum: 28, sku: 'PH-TWL-028',
        name: 'Festive Crimson & Olive Twill Ikat Patola Saree',
        sellerId: 'seller-6', categorySlug: 'twill-ikat-sarees', categoryName: 'Twill Ikat Sarees',
        price: 28200, discountPrice: 25500, stock: 10, rating: 4.6, reviewCount: 5, featured: false,
        popularity: 73, createdAt: '2026-11-07',
        fabric: 'Pure Twill Mulberry Silk', weavingType: 'Twill Ikat', pattern: 'Navratna',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Jamnagar, Gujarat', image: 'assets/images/products/prod-28.webp',
        description: 'Supple twill-weave crimson silk patterned with fine geometric rosettes and olive-green contrast borders.'
      }),
      makeProduct({
        id: 'prod-29', idNum: 29, sku: 'PH-DIK-029',
        name: 'Deep Wine Double Ikat Collector Heirloom Saree',
        sellerId: 'seller-1', categorySlug: 'double-ikat-patola', categoryName: 'Double Ikat Patola',
        price: 154000, discountPrice: null, stock: 3, rating: 4.9, reviewCount: 6, featured: false,
        popularity: 92, createdAt: '2026-11-29',
        fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Vohra Gaji',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-29.webp',
        description: 'Handwoven double-ikat Patan saree from Patan Looms Atelier featuring crisp crimson and gold diamond trellis work.'
      }),
      makeProduct({
        id: 'prod-30', idNum: 30, sku: 'PH-TWL-030',
        name: 'Burgundy & Gold Lattice Twill Ikat Saree',
        sellerId: 'seller-3', categorySlug: 'twill-ikat-sarees', categoryName: 'Twill Ikat Sarees',
        price: 30200, discountPrice: 27500, stock: 10, rating: 4.7, reviewCount: 4, featured: false,
        popularity: 79, createdAt: '2026-11-30',
        fabric: 'Pure Twill Silk', weavingType: 'Twill Ikat', pattern: 'Chhabdi Bhat',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-30.webp',
        description: 'Refined diagonal twill silk weave with deep burgundy ground and crisp Chhabdi Bhat resist-dyed geometry.'
      }),
      makeProduct({
        id: 'prod-31', idNum: 31, sku: 'PH-FNC-031',
        name: 'Antique Gold Zari & Patola Red Fancy Bridal Saree',
        sellerId: 'seller-4', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 59000, discountPrice: 53000, stock: 3, rating: 4.8, reviewCount: 4, featured: false,
        status: 'pending',
        fabric: 'Pure Katan Silk', weavingType: 'Single Ikat', pattern: 'Navratna',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Surat, Gujarat', image: 'assets/images/products/prod-31.webp',
        description: 'Bridal Patola red and emerald silk saree framed with antique gold zari pallu and geometric diamond motifs.'
      }),
      makeProduct({
        id: 'prod-32', idNum: 32, sku: 'PH-FNC-032',
        name: 'Midnight Indigo & Maroon Fancy Patola Silk Saree',
        sellerId: 'seller-1', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 42000, discountPrice: 37500, stock: 5, rating: 4.7, reviewCount: 3, featured: false,
        status: 'pending',
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-32.webp',
        description: 'Evening fancy Patola silk saree pairing deep midnight indigo motifs with a traditional maroon floral border.'
      }),

      makeProduct({
        id: 'prod-33', idNum: 33, sku: 'PH-LOK-033',
        name: 'Nari Kunjar Crimson & Bottle Green Rajkot Single Ikat Saree',
        sellerId: 'seller-1', categorySlug: 'rajkot-single-ikat-patola', categoryName: 'Rajkot Single Ikat Patola',
        price: 26800, discountPrice: 24500, stock: 4, rating: 4.8, reviewCount: 5, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Nari Kunjar', color: 'Crimson, Bottle Green & Antique Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-33.webp',
        description: 'Crimson Nari Kunjar lattice with white elephant motifs, framed by bottle green borders and a woven antique gold zari edge.'
      }),
      makeProduct({
        id: 'prod-34', idNum: 34, sku: 'PH-LOK-034',
        name: 'Kunjar Bhat Royal Blue & Gold Zari Traditional Patola Saree',
        sellerId: 'seller-2', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 29800, discountPrice: 26900, stock: 5, rating: 4.8, reviewCount: 6, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Kunjar Bhat', color: 'Royal Blue & Antique Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-34.webp',
        description: 'Royal blue field of ikat lattice with a procession of caparisoned elephants across the pallu and a wide gold zari border.'
      }),
      makeProduct({
        id: 'prod-35', idNum: 35, sku: 'PH-LOK-035',
        name: 'Chhabdi Bhat Royal Blue Elephant Patola Silk Saree',
        sellerId: 'seller-1', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 32800, discountPrice: 29500, stock: 6, rating: 4.8, reviewCount: 7, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Chhabdi Bhat', color: 'Royal Blue, Ivory & Antique Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-35.webp',
        description: 'Classic Chhabdi basket lattice in royal blue with ivory elephant medallions, a woven gold border and a richly patterned pallu.'
      }),
      makeProduct({
        id: 'prod-36', idNum: 36, sku: 'PH-LOK-036',
        name: 'Fulvali Bottle Green & Rani Pink Fancy Patola Saree',
        sellerId: 'seller-2', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 34500, discountPrice: 31200, stock: 7, rating: 4.8, reviewCount: 8, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali', color: 'Bottle Green, Rani Pink & Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-36.webp',
        description: 'Fulvali floral lattice in deep bottle green with elephant accents, finished with a rani pink pallu and border in festive zari.'
      }),
      makeProduct({
        id: 'prod-37', idNum: 37, sku: 'PH-LOK-037',
        name: 'Rattan Chok Emerald & Crimson Traditional Patola Saree',
        sellerId: 'seller-1', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 28200, discountPrice: 25500, stock: 4, rating: 4.8, reviewCount: 9, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Rattan Chok', color: 'Emerald Green, Crimson & Zari Gold',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-37.webp',
        description: 'Diamond Rattan Chok lattice in emerald green with crimson elephant-band pallu and a copper-gold zari border.'
      }),
      makeProduct({
        id: 'prod-38', idNum: 38, sku: 'PH-LOK-038',
        name: 'Teal & Magenta Fulvali Fancy Patola Silk Saree',
        sellerId: 'seller-2', categorySlug: 'fancy-patola-sarees', categoryName: 'Fancy Patola Sarees',
        price: 38500, discountPrice: 34900, stock: 5, rating: 4.8, reviewCount: 10, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali', color: 'Teal, Magenta & Copper Zari',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Patan, Gujarat', image: 'assets/images/products/prod-38.webp',
        description: 'Evening Fancy Patola in peacock teal with a magenta pallu, copper zari borders and hand-knotted tassels.'
      }),
      makeProduct({
        id: 'prod-39', idNum: 39, sku: 'PH-LOK-039',
        name: 'Vohra Gaji Midnight Navy & Saffron Traditional Patola Saree',
        sellerId: 'seller-1', categorySlug: 'traditional-patola-sarees', categoryName: 'Traditional Patola Sarees',
        price: 31500, discountPrice: 28500, stock: 6, rating: 4.8, reviewCount: 11, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Vohra Gaji', color: 'Midnight Navy, Saffron & Maroon',
        sareeLength: '6.3 meters', blousePiece: 'Included',
        origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-39.webp',
        description: 'Geometric Vohra Gaji diamonds in midnight navy with saffron borders, a maroon edge and tassel-finished pallu.'
      }),

      // Curated Look Companions (Blouses, Heritage Jewellery & Silk Potlis for "Try the Look")
      makeProduct({
        id: 'comp-blouse-1', idNum: 33, sku: 'PH-ACC-101',
        name: 'Handwoven Crimson Mulberry Silk Blouse Piece',
        sellerId: 'seller-1', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Matching Blouse',
        price: 6800, discountPrice: 5900, stock: 12, rating: 4.9, reviewCount: 9, featured: false,
        fabric: 'Pure Mulberry Silk', weavingType: 'Ikat Border', pattern: 'Zari Stripe',
        sareeLength: '1.0 meter unstitched silk', blousePiece: 'Unstitched Atelier Length',
        origin: 'Patan, Gujarat', image: 'assets/images/products/detail-blouse.webp',
        description: 'Tailoring-ready crimson mulberry silk blouse length edged with delicate ikat border stripes to pair seamlessly with Patola sarees.'
      }),
      makeProduct({
        id: 'comp-blouse-2', idNum: 34, sku: 'PH-ACC-102',
        name: 'Antique Gold Zari & Wine Silk Blouse Length',
        sellerId: 'seller-4', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Matching Blouse',
        price: 7400, discountPrice: null, stock: 10, rating: 4.8, reviewCount: 7, featured: false,
        fabric: 'Katan Silk', weavingType: 'Zari Border', pattern: 'Temple Border',
        sareeLength: '1.0 meter unstitched silk', blousePiece: 'Unstitched Atelier Length',
        origin: 'Surat, Gujarat', image: 'assets/images/products/detail-border.webp',
        description: 'Rich burgundy katan silk blouse piece finished with Surat antique gold zari bands for bridal and festive Patola draping.'
      }),
      makeProduct({
        id: 'comp-jewel-1', idNum: 35, sku: 'PH-JWL-201',
        name: 'Kundan & Pearl Heritage Choker Ensemble',
        sellerId: 'seller-3', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Jewellery',
        price: 18500, discountPrice: 16200, stock: 6, rating: 4.9, reviewCount: 5, featured: false,
        fabric: '22k Gold-Plated Silver & Kundan', weavingType: 'Jadau Craft', pattern: 'Heritage Choker',
        sareeLength: 'Adjustable silk dori cord', blousePiece: 'Includes matching jhumkas',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Curated bridal choker and jhumka pairing designed to echo the crimson, ivory, and antique gold palette of Patan Patola.'
      }),
      makeProduct({
        id: 'comp-jewel-2', idNum: 36, sku: 'PH-JWL-202',
        name: 'Antique Gold Temple Hasli & Studs Set',
        sellerId: 'seller-2', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Jewellery',
        price: 14200, discountPrice: null, stock: 8, rating: 4.8, reviewCount: 4, featured: false,
        fabric: 'Gold-Vermeil Craft Brass', weavingType: 'Filigree Work', pattern: 'Navratna Accent',
        sareeLength: 'Standard collar fit', blousePiece: 'Includes ear studs',
        origin: 'Rajkot, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Sculpted temple collar necklace set crafted to frame classic Pan Bhat and Rajkot Single Ikat silk drapes.'
      }),
      makeProduct({
        id: 'comp-acc-1', idNum: 37, sku: 'PH-BAG-301',
        name: 'Handwoven Patola Silk Bridal Potli Clutch',
        sellerId: 'seller-1', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Accessories',
        price: 5400, discountPrice: 4800, stock: 14, rating: 4.9, reviewCount: 11, featured: false,
        fabric: 'Pure Mulberry Silk & Pearl Tassels', weavingType: 'Ikat Trim', pattern: 'Navratna',
        sareeLength: '22 cm x 20 cm drawstring potli', blousePiece: 'Braided gold wrist sling',
        origin: 'Patan, Gujarat', image: 'assets/images/placeholder-potli.svg',
        description: 'Atelier silk drawstring potli accented with braided antique gold cords and pearl tassels to complete ceremonial Patola attire.'
      }),
      makeProduct({
        id: 'comp-acc-2', idNum: 38, sku: 'PH-BAG-302',
        name: 'Burgundy & Zari Framed Evening Silk Clutch',
        sellerId: 'seller-4', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Accessories',
        price: 6200, discountPrice: null, stock: 9, rating: 4.7, reviewCount: 6, featured: false,
        fabric: 'Silk & Antique Zari Trim', weavingType: 'Handcrafted Frame', pattern: 'Vohra Gaji', color: 'Burgundy & Antique Gold',
        sareeLength: '24 cm x 14 cm structured clutch', blousePiece: 'Detachable gold chain',
        origin: 'Surat, Gujarat', image: 'assets/images/placeholder-potli.svg',
        description: 'Structured burgundy silk evening clutch finished with antique zari edging for reception and bridal ensembles.'
      }),
      makeProduct({
        id: 'comp-jhumka-1', idNum: 39, sku: 'PH-JWL-203',
        name: 'Kundan & Pearl Heritage Chandbali Jhumkas',
        sellerId: 'seller-3', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Jhumkas',
        price: 6400, discountPrice: 5600, stock: 10, rating: 4.9, reviewCount: 8, featured: false,
        fabric: '22k Gold-Plated Silver & Pearls', weavingType: 'Meenakari & Kundan', pattern: 'Chandbali Drop', color: 'Antique Gold & Pearl Ivory',
        sareeLength: '6.5 cm drop length', blousePiece: 'Post & back screw lock',
        origin: 'Ahmedabad, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Traditional Gujarati pearl-drop jhumkas crafted to complement Patan Double Ikat and bridal Patola silhouettes.'
      }),
      makeProduct({
        id: 'comp-jhumka-2', idNum: 40, sku: 'PH-JWL-204',
        name: 'Temple Gold Filigree Dome Jhumkas',
        sellerId: 'seller-2', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Jhumkas',
        price: 4900, discountPrice: null, stock: 12, rating: 4.8, reviewCount: 5, featured: false,
        fabric: 'Gold-Vermeil Craft Brass', weavingType: 'Filigree Work', pattern: 'Temple Dome', color: 'Antique Gold',
        sareeLength: '5.5 cm drop length', blousePiece: 'Push-back closure',
        origin: 'Rajkot, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Lightweight filigree temple jhumkas tailored for festive Rajkot Single Ikat and Semi Ikat silk drapes.'
      }),
      makeProduct({
        id: 'comp-bangles-1', idNum: 41, sku: 'PH-JWL-205',
        name: 'Meenakari & Gold Bridal Kangan Bangles (Pair)',
        sellerId: 'seller-4', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Bangles',
        price: 8800, discountPrice: 7900, stock: 7, rating: 4.9, reviewCount: 6, featured: false,
        fabric: 'Gold-Plated Brass & Enamel', weavingType: 'Kundan Enamel', pattern: 'Floral Kada Pair', color: 'Wine Enamel & Antique Gold',
        sareeLength: 'Standard 2.4 / 2.6 openable clasp', blousePiece: 'Set of 2 openable bangles',
        origin: 'Surat, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Openable heirloom kangan bangles accented with crimson enamel and gold detailing for bridal Patola looks.'
      }),
      makeProduct({
        id: 'comp-bangles-2', idNum: 42, sku: 'PH-JWL-206',
        name: 'Antique Gold Pearl-Edged Kada Bangles (Pair)',
        sellerId: 'seller-2', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Bangles',
        price: 7200, discountPrice: null, stock: 9, rating: 4.8, reviewCount: 4, featured: false,
        fabric: 'Gold-Vermeil & Freshwater Pearls', weavingType: 'Granulation Craft', pattern: 'Heritage Kada', color: 'Gold & Ivory Pearl',
        sareeLength: 'Openable hinge fit', blousePiece: 'Set of 2 kadas',
        origin: 'Rajkot, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Classic pearl-rimmed gold kadas designed to anchor traditional Navratna and Pan Bhat saree ensembles.'
      }),
      makeProduct({
        id: 'comp-ottiyanam-1', idNum: 43, sku: 'PH-JWL-207',
        name: 'Kundan & Kempu Heritage Gold Ottiyanam Belt',
        sellerId: 'seller-1', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Ottiyanam',
        price: 16500, discountPrice: 14900, stock: 6, rating: 4.9, reviewCount: 7, featured: false,
        fabric: '22k Gold-Plated Silver & Kempu Stones', weavingType: 'Temple Embossing', pattern: 'Lakshmi & Peacock', color: 'Antique Gold & Ruby Kempu',
        sareeLength: 'Adjustable 26" to 38" waist', blousePiece: 'Hook & chain extension',
        origin: 'Patan, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Sculpted bridal ottiyanam waist belt crafted to hold crisp Patola pleats gracefully in place.'
      }),
      makeProduct({
        id: 'comp-ottiyanam-2', idNum: 44, sku: 'PH-JWL-208',
        name: 'Temple Filigree Antique Gold Ottiyanam',
        sellerId: 'seller-2', categorySlug: 'look-companions', categoryName: 'Atelier Styling Companions',
        isLookCompanion: true, companionType: 'Ottiyanam',
        price: 12800, discountPrice: null, stock: 8, rating: 4.8, reviewCount: 5, featured: false,
        fabric: 'Gold-Vermeil Craft Brass', weavingType: 'Filigree Engraving', pattern: 'Heritage Medallion', color: 'Antique Gold',
        sareeLength: 'Adjustable 26" to 38" waist', blousePiece: 'Adjustable link clasp',
        origin: 'Rajkot, Gujarat', image: 'assets/images/placeholder-jewellery.svg',
        description: 'Lightweight engraved antique gold waist belt designed to frame single-ikat and twill silk sarees.'
      })
    ];
  })();
})();
