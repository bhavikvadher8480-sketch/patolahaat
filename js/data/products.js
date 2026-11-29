(function () {
  'use strict';

  window.PATOLA_MOCK = window.PATOLA_MOCK || {};

  var detailGallery = [
    'assets/images/products/detail-pallu.svg',
    'assets/images/products/detail-border.svg',
    'assets/images/products/detail-weave.svg'
  ];

  function makeProduct(p) {
    return Object.assign({
      images: [p.image, detailGallery[p.idNum % 3], detailGallery[(p.idNum + 1) % 3]],
      videoUrl: '',
      shippingInfo: 'Dispatched within 3-5 business days in moisture-resistant muslin packaging (prototype demo).',
      returnEligibility: '7-day return eligibility for unused items with intact tags (prototype demo policy).',
      authenticityDetails: 'Handloom woven with documented motif lineage and transparent fiber declaration.',
      status: 'approved',
      featured: false,
      popularity: 100 - p.idNum * 2,
      createdAt: '2026-10-' + String((p.idNum % 28) + 1).padStart(2, '0')
    }, p);
  }

  window.PATOLA_MOCK.products = [
    makeProduct({
      id: 'prod-1', idNum: 1, sku: 'PH-PTN-001',
      name: 'Navratna Nine-Gem Patan Double Ikat Silk Saree',
      sellerId: 'seller-1', categorySlug: 'patan-patola', categoryName: 'Patan Patola',
      price: 165000, discountPrice: 149000, stock: 3, rating: 4.9, reviewCount: 18, featured: true,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Navratna',
      sareeLength: '6.3 meters (including 0.9m blouse)', blousePiece: 'Included (Unstitched matching border)',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-1.svg',
      description: 'Classic Navratna geometric grid woven using double-ikat resist dyeing in deep wine, Patola red, and antique gold tones.'
    }),
    makeProduct({
      id: 'prod-2', idNum: 2, sku: 'PH-PTN-002',
      name: 'Fulvali Floral Lattice Patan Patola Saree',
      sellerId: 'seller-1', categorySlug: 'double-ikat', categoryName: 'Double Ikat',
      price: 142000, discountPrice: 132000, stock: 2, rating: 4.9, reviewCount: 14, featured: true,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Fulvali',
      sareeLength: '6.2 meters', blousePiece: 'Included (Running silk)',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-2.svg',
      description: 'Symmetrical Fulvali blossoms arranged across a deep maroon field with crisp temple borders and hand-knotted fringes.'
    }),
    makeProduct({
      id: 'prod-3', idNum: 3, sku: 'PH-RJK-003',
      name: 'Pan Bhat Emerald & Wine Rajkot Patola Saree',
      sellerId: 'seller-2', categorySlug: 'rajkot-patola', categoryName: 'Rajkot Patola',
      price: 28500, discountPrice: 24900, stock: 8, rating: 4.8, reviewCount: 22, featured: true,
      fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Pan Bhat',
      sareeLength: '6.3 meters', blousePiece: 'Included (0.85m Contrast Wine)',
      origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-3.svg',
      description: 'Graceful Pan Bhat pipal leaf motifs framed by rich gold-toned zari borders, offering luminous drape for weddings.'
    }),
    makeProduct({
      id: 'prod-4', idNum: 4, sku: 'PH-DUP-004',
      name: 'Rattan Chok Crimson & Gold Silk Dupatta',
      sellerId: 'seller-3', categorySlug: 'dupattas', categoryName: 'Dupattas',
      price: 18500, discountPrice: 15900, stock: 12, rating: 4.7, reviewCount: 15, featured: true,
      fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Rattan Chok',
      sareeLength: '2.5 meters x 1.05 meters', blousePiece: 'Not Applicable (Dupatta)',
      origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-4.svg',
      description: 'Statement festive Patola dupatta featuring diamond Rattan Chok motifs and intricately woven pallu ends.'
    }),
    makeProduct({
      id: 'prod-5', idNum: 5, sku: 'PH-SLK-005',
      name: 'Vohra Gaji Bridal Maroon & Zari Patola Saree',
      sellerId: 'seller-4', categorySlug: 'silk-sarees', categoryName: 'Silk Sarees',
      price: 54000, discountPrice: 48500, stock: 5, rating: 4.8, reviewCount: 11, featured: true,
      fabric: 'Katan Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Vohra Gaji',
      sareeLength: '6.3 meters', blousePiece: 'Included (Zari Bordered)',
      origin: 'Surat, Gujarat', image: 'assets/images/products/prod-5.svg',
      description: 'Festive bridal weave marrying classic Vohra Gaji geometry with Surat antique zari pallu craftsmanship.'
    }),
    makeProduct({
      id: 'prod-6', idNum: 6, sku: 'PH-PTN-006',
      name: 'Chhabdi Bhat Basket Motif Double Ikat Saree',
      sellerId: 'seller-7', categorySlug: 'patan-patola', categoryName: 'Patan Patola',
      price: 185000, discountPrice: null, stock: 2, rating: 5.0, reviewCount: 9, featured: true,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Chhabdi Bhat',
      sareeLength: '6.25 meters', blousePiece: 'Included',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-6.svg',
      description: 'Collector-grade Chhabdi Bhat floral basket motif woven over several months with razor-sharp double-ikat alignment.'
    }),
    makeProduct({
      id: 'prod-7', idNum: 7, sku: 'PH-RJK-007',
      name: 'Nari Kunjar Heritage Turquoise & Wine Saree',
      sellerId: 'seller-2', categorySlug: 'rajkot-patola', categoryName: 'Rajkot Patola',
      price: 34000, discountPrice: 29800, stock: 6, rating: 4.7, reviewCount: 13, featured: false,
      fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Nari Kunjar',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-7.svg',
      description: 'Ceremonial elephant and dancing figure motif rendered in jewel tones on crisp Rajkot silk.'
    }),
    makeProduct({
      id: 'prod-8', idNum: 8, sku: 'PH-DRS-008',
      name: 'Patan Geometric Wine Unstitched Dress Material',
      sellerId: 'seller-5', categorySlug: 'dress-materials', categoryName: 'Dress Materials',
      price: 14500, discountPrice: 12800, stock: 14, rating: 4.6, reviewCount: 10, featured: false,
      fabric: 'Mashru Silk Blend', weavingType: 'Single Ikat', pattern: 'Navratna',
      sareeLength: '2.5m Kurta + 2.5m Bottom + 2.4m Dupatta', blousePiece: '3-Piece Unstitched Set',
      origin: 'Vadodara, Gujarat', image: 'assets/images/products/prod-8.svg',
      description: 'Three-piece unstitched Patola suit set featuring breathable mashru silk kurta yardage and matching ikat dupatta.'
    }),
    makeProduct({
      id: 'prod-9', idNum: 9, sku: 'PH-TRD-009',
      name: 'Popat Kunjar Ceremonial Silk Stole',
      sellerId: 'seller-6', categorySlug: 'traditional-textiles', categoryName: 'Traditional Textiles',
      price: 11200, discountPrice: 9800, stock: 16, rating: 4.7, reviewCount: 8, featured: false,
      fabric: 'Pure Tussar & Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Popat Kunjar',
      sareeLength: '2.2 meters x 0.75 meters', blousePiece: 'Not Applicable (Stole)',
      origin: 'Jamnagar, Gujarat', image: 'assets/images/products/prod-9.svg',
      description: 'Traditional parrot and elephant motif silk stole finished with hand-twisted tassels.'
    }),
    makeProduct({
      id: 'prod-10', idNum: 10, sku: 'PH-SIK-010',
      name: 'Indigo & Antique Gold Single Ikat Silk Saree',
      sellerId: 'seller-8', categorySlug: 'single-ikat', categoryName: 'Single Ikat',
      price: 22000, discountPrice: 19500, stock: 9, rating: 4.5, reviewCount: 7, featured: false,
      fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-10.svg',
      description: 'Deep indigo warp-ikat saree accented with antique gold border bands for evening receptions.'
    }),
    makeProduct({
      id: 'prod-11', idNum: 11, sku: 'PH-DUP-011',
      name: 'Ivory & Maroon Pan Bhat Festive Dupatta',
      sellerId: 'seller-1', categorySlug: 'dupattas', categoryName: 'Dupattas',
      price: 36000, discountPrice: 32500, stock: 4, rating: 4.9, reviewCount: 12, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Pan Bhat',
      sareeLength: '2.5 meters', blousePiece: 'Not Applicable (Dupatta)',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-11.svg',
      description: 'Rare double-ikat ivory dupatta framed by deep maroon Pan Bhat borders and gold zari stripes.'
    }),
    makeProduct({
      id: 'prod-12', idNum: 12, sku: 'PH-SLK-012',
      name: 'Peacock Green & Wine Wedding Silk Saree',
      sellerId: 'seller-10', categorySlug: 'silk-sarees', categoryName: 'Silk Sarees',
      price: 46500, discountPrice: 42000, stock: 5, rating: 4.8, reviewCount: 9, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Rattan Chok',
      sareeLength: '6.3 meters', blousePiece: 'Included (Contrast Wine)',
      origin: 'Surat, Gujarat', image: 'assets/images/products/prod-12.svg',
      description: 'Regal peacock-green silk drape paired with a rich wine Rattan Chok pallu and zari trim.'
    }),
    makeProduct({
      id: 'prod-13', idNum: 13, sku: 'PH-DIK-013',
      name: 'Patan Crimson Double Ikat Heirloom Saree',
      sellerId: 'seller-7', categorySlug: 'double-ikat', categoryName: 'Double Ikat',
      price: 158000, discountPrice: null, stock: 2, rating: 4.9, reviewCount: 6, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Navratna',
      sareeLength: '6.25 meters', blousePiece: 'Included',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-13.svg',
      description: 'Reversible double-ikat saree in traditional Patola crimson with balanced geometric medallions.'
    }),
    makeProduct({
      id: 'prod-14', idNum: 14, sku: 'PH-DRS-014',
      name: 'Saffron & Wine Rajkot Patola Suit Material',
      sellerId: 'seller-9', categorySlug: 'dress-materials', categoryName: 'Dress Materials',
      price: 13200, discountPrice: 11400, stock: 11, rating: 4.6, reviewCount: 8, featured: false,
      fabric: 'Gaji Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
      sareeLength: '7.4 meters total 3-piece set', blousePiece: '3-Piece Unstitched Set',
      origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-14.svg',
      description: 'Lustrous gaji silk unstitched dress material with woven floral lattice and solid bottom yardage.'
    }),
    makeProduct({
      id: 'prod-15', idNum: 15, sku: 'PH-TRD-015',
      name: 'Collector Framed Navratna Wall Textile',
      sellerId: 'seller-1', categorySlug: 'traditional-textiles', categoryName: 'Traditional Textiles',
      price: 29500, discountPrice: null, stock: 3, rating: 4.8, reviewCount: 5, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Navratna',
      sareeLength: '1.2m x 0.9m Textile Panel', blousePiece: 'Display Textile',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-15.svg',
      description: 'Museum-inspired handwoven Patola square textile panel ready for archival framing.'
    }),
    makeProduct({
      id: 'prod-16', idNum: 16, sku: 'PH-RJK-016',
      name: 'Turmeric Gold & Maroon Rajkot Silk Saree',
      sellerId: 'seller-2', categorySlug: 'rajkot-patola', categoryName: 'Rajkot Patola',
      price: 26800, discountPrice: 23900, stock: 7, rating: 4.7, reviewCount: 11, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Chhabdi Bhat',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-16.svg',
      description: 'Auspicious turmeric gold body with maroon Chhabdi Bhat trellis ideal for haldi and daytime ceremonies.'
    }),
    makeProduct({
      id: 'prod-17', idNum: 17, sku: 'PH-DUP-017',
      name: 'Charcoal & Gold Zari Patola Odhni Dupatta',
      sellerId: 'seller-3', categorySlug: 'dupattas', categoryName: 'Dupattas',
      price: 16800, discountPrice: 14900, stock: 10, rating: 4.7, reviewCount: 9, featured: false,
      fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Vohra Gaji',
      sareeLength: '2.5 meters', blousePiece: 'Not Applicable (Dupatta)',
      origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-17.svg',
      description: 'Dramatic charcoal silk dupatta highlighted with wine Vohra Gaji motifs and shimmering gold border.'
    }),
    makeProduct({
      id: 'prod-18', idNum: 18, sku: 'PH-SLK-018',
      name: 'Plum & Ivory Heritage Bridal Silk Saree',
      sellerId: 'seller-4', categorySlug: 'silk-sarees', categoryName: 'Silk Sarees',
      price: 62000, discountPrice: 56500, stock: 4, rating: 4.9, reviewCount: 10, featured: false,
      fabric: 'Pure Katan Silk', weavingType: 'Single Ikat', pattern: 'Nari Kunjar',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Surat, Gujarat', image: 'assets/images/products/prod-18.svg',
      description: 'Deep plum silk saree woven with ivory Nari Kunjar motifs and rich ceremonial zari pallu.'
    }),
    makeProduct({
      id: 'prod-19', idNum: 19, sku: 'PH-SIK-019',
      name: 'Terracotta & Forest Green Single Ikat Saree',
      sellerId: 'seller-5', categorySlug: 'single-ikat', categoryName: 'Single Ikat',
      price: 24500, discountPrice: 21500, stock: 8, rating: 4.6, reviewCount: 7, featured: false,
      fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Pan Bhat',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Vadodara, Gujarat', image: 'assets/images/products/prod-19.svg',
      description: 'Earthy terracotta silk paired with forest-green Pan Bhat border inspired by Baroda royal textiles.'
    }),
    makeProduct({
      id: 'prod-20', idNum: 20, sku: 'PH-TRD-020',
      name: 'Bandhej-Edge Jamnagar Patola Silk Shawl',
      sellerId: 'seller-6', categorySlug: 'traditional-textiles', categoryName: 'Traditional Textiles',
      price: 19400, discountPrice: 17200, stock: 6, rating: 4.8, reviewCount: 6, featured: false,
      fabric: 'Heavy Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Rattan Chok',
      sareeLength: '2.3m x 1.0m', blousePiece: 'Not Applicable (Shawl)',
      origin: 'Jamnagar, Gujarat', image: 'assets/images/products/prod-20.svg',
      description: 'Generously proportioned ceremonial silk wrap uniting Jamnagar dye heritage with Rattan Chok geometry.'
    }),
    makeProduct({
      id: 'prod-21', idNum: 21, sku: 'PH-PTN-021',
      name: 'Patan Popat Kunjar Collector Double Ikat Saree',
      sellerId: 'seller-1', categorySlug: 'patan-patola', categoryName: 'Patan Patola',
      price: 192000, discountPrice: null, stock: 1, rating: 5.0, reviewCount: 7, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Popat Kunjar',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-21.svg',
      description: 'Rare exhibition-calibre Popat Kunjar double-ikat saree with balanced elephant and parrot motifs.'
    }),
    makeProduct({
      id: 'prod-22', idNum: 22, sku: 'PH-RJK-022',
      name: 'Crimson & Indigo Rajkot Single Ikat Saree',
      sellerId: 'seller-8', categorySlug: 'rajkot-patola', categoryName: 'Rajkot Patola',
      price: 21000, discountPrice: 18900, stock: 10, rating: 4.5, reviewCount: 8, featured: false,
      fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Navratna',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-22.svg',
      description: 'Vibrant crimson field contrasted by deep indigo Navratna borders for effortless festive elegance.'
    }),
    makeProduct({
      id: 'prod-23', idNum: 23, sku: 'PH-DUP-023',
      name: 'Emerald & Antique Gold Single Ikat Dupatta',
      sellerId: 'seller-9', categorySlug: 'dupattas', categoryName: 'Dupattas',
      price: 14800, discountPrice: 12900, stock: 13, rating: 4.6, reviewCount: 10, featured: false,
      fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Chhabdi Bhat',
      sareeLength: '2.5 meters', blousePiece: 'Not Applicable (Dupatta)',
      origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-23.svg',
      description: 'Jewel-toned emerald dupatta adorned with crisp geometric diamond lattice and zari edging.'
    }),
    makeProduct({
      id: 'prod-24', idNum: 24, sku: 'PH-DRS-024',
      name: 'Wine & Ivory Mashru Patola Kurta Set Yardage',
      sellerId: 'seller-5', categorySlug: 'dress-materials', categoryName: 'Dress Materials',
      price: 15800, discountPrice: 13900, stock: 9, rating: 4.7, reviewCount: 6, featured: false,
      fabric: 'Mashru Silk', weavingType: 'Single Ikat', pattern: 'Vohra Gaji',
      sareeLength: '7.5 meters 3-piece set', blousePiece: 'Unstitched Set',
      origin: 'Vadodara, Gujarat', image: 'assets/images/products/prod-24.svg',
      description: 'Satin-smooth mashru silk top fabric woven in signature wine and ivory Vohra Gaji checks.'
    }),
    makeProduct({
      id: 'prod-25', idNum: 25, sku: 'PH-DIK-025',
      name: 'Rattan Chok Midnight Indigo Double Ikat Saree',
      sellerId: 'seller-7', categorySlug: 'double-ikat', categoryName: 'Double Ikat',
      price: 148000, discountPrice: 139000, stock: 2, rating: 4.9, reviewCount: 5, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Rattan Chok',
      sareeLength: '6.25 meters', blousePiece: 'Included',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-25.svg',
      description: 'Deep midnight indigo double-ikat silk saree featuring glowing antique gold Rattan Chok geometry.'
    }),
    makeProduct({
      id: 'prod-26', idNum: 26, sku: 'PH-SLK-026',
      name: 'Royal Maroon & Gold Ceremonial Silk Saree',
      sellerId: 'seller-10', categorySlug: 'silk-sarees', categoryName: 'Silk Sarees',
      price: 51000, discountPrice: 46000, stock: 4, rating: 4.8, reviewCount: 7, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Surat, Gujarat', image: 'assets/images/products/prod-26.svg',
      description: 'Rich ceremonial maroon drape finished with delicate Fulvali floral motifs and golden pallu.'
    }),
    makeProduct({
      id: 'prod-27', idNum: 27, sku: 'PH-SIK-027',
      name: 'Saffron & Emerald Festive Single Ikat Saree',
      sellerId: 'seller-2', categorySlug: 'single-ikat', categoryName: 'Single Ikat',
      price: 25500, discountPrice: 22800, stock: 7, rating: 4.7, reviewCount: 9, featured: false,
      fabric: 'Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Pan Bhat',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Rajkot, Gujarat', image: 'assets/images/products/prod-27.svg',
      description: 'Luminous saffron field complemented by emerald temple borders and hand-tied ikat precision.'
    }),
    makeProduct({
      id: 'prod-28', idNum: 28, sku: 'PH-TRD-028',
      name: 'Festive Patola Ceremonial Puja Cloth & Runner',
      sellerId: 'seller-6', categorySlug: 'traditional-textiles', categoryName: 'Traditional Textiles',
      price: 9200, discountPrice: 8500, stock: 18, rating: 4.6, reviewCount: 5, featured: false,
      fabric: 'Silk Cotton Blend', weavingType: 'Single Ikat', pattern: 'Navratna',
      sareeLength: '1.8m x 0.9m', blousePiece: 'Ceremonial Textile',
      origin: 'Jamnagar, Gujarat', image: 'assets/images/products/prod-28.svg',
      description: 'Auspicious crimson and gold geometric textile designed for ceremonial gifting and altar decor.'
    }),
    makeProduct({
      id: 'prod-29', idNum: 29, sku: 'PH-DUP-029',
      name: 'Deep Wine Double Ikat Collector Stole',
      sellerId: 'seller-1', categorySlug: 'dupattas', categoryName: 'Dupattas',
      price: 38000, discountPrice: null, stock: 3, rating: 4.9, reviewCount: 6, featured: false,
      fabric: 'Pure Mulberry Silk', weavingType: 'Double Ikat', pattern: 'Vohra Gaji',
      sareeLength: '2.4 meters', blousePiece: 'Not Applicable (Stole)',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-29.svg',
      description: 'Handwoven double-ikat stole from Patan Looms Atelier featuring crisp diamond trellis work.'
    }),
    makeProduct({
      id: 'prod-30', idNum: 30, sku: 'PH-DRS-030',
      name: 'Indigo & Wine Single Ikat Dress Material Set',
      sellerId: 'seller-3', categorySlug: 'dress-materials', categoryName: 'Dress Materials',
      price: 16200, discountPrice: 14500, stock: 10, rating: 4.7, reviewCount: 4, featured: false,
      fabric: 'Pure Silk', weavingType: 'Single Ikat', pattern: 'Chhabdi Bhat',
      sareeLength: '7.5 meters 3-piece set', blousePiece: 'Unstitched Set',
      origin: 'Ahmedabad, Gujarat', image: 'assets/images/products/prod-30.svg',
      description: 'Refined indigo and wine dress material set crafted for bespoke festive kurtas and jackets.'
    }),
    makeProduct({
      id: 'prod-31', idNum: 31, sku: 'PH-SLK-031',
      name: 'Antique Gold Zari & Patola Red Bridal Saree',
      sellerId: 'seller-4', categorySlug: 'silk-sarees', categoryName: 'Silk Sarees',
      price: 59000, discountPrice: 53000, stock: 3, rating: 4.8, reviewCount: 4, featured: false,
      status: 'pending',
      fabric: 'Pure Katan Silk', weavingType: 'Single Ikat', pattern: 'Navratna',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Surat, Gujarat', image: 'assets/images/products/prod-31.svg',
      description: 'Pending moderation preview: bridal red and antique gold Patola saree with rich zari pallu.'
    }),
    makeProduct({
      id: 'prod-32', idNum: 32, sku: 'PH-SIK-032',
      name: 'Peacock Teal & Maroon Single Ikat Silk Saree',
      sellerId: 'seller-1', categorySlug: 'single-ikat', categoryName: 'Single Ikat',
      price: 29000, discountPrice: 26500, stock: 5, rating: 4.7, reviewCount: 3, featured: false,
      status: 'pending',
      fabric: 'Pure Mulberry Silk', weavingType: 'Single Ikat', pattern: 'Fulvali',
      sareeLength: '6.3 meters', blousePiece: 'Included',
      origin: 'Patan, Gujarat', image: 'assets/images/products/prod-32.svg',
      description: 'Pending moderation preview: rich peacock teal single-ikat saree with maroon floral border.'
    })
  ];
})();
