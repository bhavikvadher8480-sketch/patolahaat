(function () {
  'use strict';

  window.PATOLA_MOCK = window.PATOLA_MOCK || {};

  var statuses = ['Delivered', 'Shipped', 'Processing', 'Confirmed', 'New', 'Cancelled'];
  var sampleOrders = [
    { id: 'ORD-26101', customerId: 'cust-1', customerName: 'Kavita Mehta', sellerId: 'seller-1', productId: 'prod-1', productName: 'Navratna Nine-Gem Patan Double Ikat Silk Saree', price: 149000, qty: 1, status: 'Delivered', date: '2026-10-05', city: 'Ahmedabad', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26102', customerId: 'cust-1', customerName: 'Kavita Mehta', sellerId: 'seller-3', productId: 'prod-4', productName: 'Rattan Chok Crimson & Gold Silk Dupatta', price: 15900, qty: 1, status: 'Shipped', date: '2026-11-18', city: 'Ahmedabad', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26103', customerId: 'cust-1', customerName: 'Kavita Mehta', sellerId: 'seller-2', productId: 'prod-3', productName: 'Pan Bhat Emerald & Wine Rajkot Patola Saree', price: 24900, qty: 1, status: 'Processing', date: '2026-11-24', city: 'Ahmedabad', paymentMethod: 'Simulated NetBanking' },
    { id: 'ORD-26104', customerId: 'cust-2', customerName: 'Nandini Trivedi', sellerId: 'seller-1', productId: 'prod-2', productName: 'Fulvali Floral Lattice Patan Patola Saree', price: 132000, qty: 1, status: 'Delivered', date: '2026-09-21', city: 'Vadodara', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26105', customerId: 'cust-3', customerName: 'Priyanka Joshi', sellerId: 'seller-4', productId: 'prod-5', productName: 'Vohra Gaji Bridal Maroon & Zari Patola Saree', price: 48500, qty: 1, status: 'Delivered', date: '2026-10-12', city: 'Surat', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26106', customerId: 'cust-4', customerName: 'Riddhi Parekh', sellerId: 'seller-2', productId: 'prod-7', productName: 'Nari Kunjar Heritage Turquoise & Wine Saree', price: 29800, qty: 1, status: 'Confirmed', date: '2026-11-26', city: 'Rajkot', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26107', customerId: 'cust-5', customerName: 'Devika Bhatt', sellerId: 'seller-7', productId: 'prod-6', productName: 'Chhabdi Bhat Basket Motif Double Ikat Saree', price: 185000, qty: 1, status: 'Delivered', date: '2026-09-14', city: 'Mumbai', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26108', customerId: 'cust-6', customerName: 'Shruti Kapadia', sellerId: 'seller-5', productId: 'prod-8', productName: 'Patan Geometric Wine Unstitched Dress Material', price: 12800, qty: 2, status: 'Shipped', date: '2026-11-20', city: 'Surat', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26109', customerId: 'cust-7', customerName: 'Anjali Zaveri', sellerId: 'seller-1', productId: 'prod-11', productName: 'Ivory & Maroon Pan Bhat Festive Dupatta', price: 32500, qty: 1, status: 'New', date: '2026-11-28', city: 'Ahmedabad', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26110', customerId: 'cust-8', customerName: 'Mitali Chokshi', sellerId: 'seller-6', productId: 'prod-9', productName: 'Popat Kunjar Ceremonial Silk Stole', price: 9800, qty: 2, status: 'Delivered', date: '2026-10-19', city: 'Jamnagar', paymentMethod: 'Simulated Cash on Delivery' },
    { id: 'ORD-26111', customerId: 'cust-9', customerName: 'Hetal Pandya', sellerId: 'seller-8', productId: 'prod-10', productName: 'Indigo & Antique Gold Single Ikat Silk Saree', price: 19500, qty: 1, status: 'Delivered', date: '2026-10-28', city: 'Patan', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26112', customerId: 'cust-10', customerName: 'Aarti Banker', sellerId: 'seller-10', productId: 'prod-12', productName: 'Peacock Green & Wine Wedding Silk Saree', price: 42000, qty: 1, status: 'Processing', date: '2026-11-23', city: 'Pune', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26113', customerId: 'cust-11', customerName: 'Kajal Kothari', sellerId: 'seller-1', productId: 'prod-15', productName: 'Collector Framed Navratna Wall Textile', price: 29500, qty: 1, status: 'Confirmed', date: '2026-11-25', city: 'Bengaluru', paymentMethod: 'Simulated NetBanking' },
    { id: 'ORD-26114', customerId: 'cust-12', customerName: 'Bhumika Shroff', sellerId: 'seller-9', productId: 'prod-14', productName: 'Saffron & Wine Rajkot Patola Suit Material', price: 11400, qty: 1, status: 'Cancelled', date: '2026-10-08', city: 'Delhi', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26115', customerId: 'cust-13', customerName: 'Jhanvi Amin', sellerId: 'seller-2', productId: 'prod-16', productName: 'Turmeric Gold & Maroon Rajkot Silk Saree', price: 23900, qty: 1, status: 'Delivered', date: '2026-11-01', city: 'Vadodara', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26116', customerId: 'cust-14', customerName: 'Vaishali Thakkar', sellerId: 'seller-3', productId: 'prod-17', productName: 'Charcoal & Gold Zari Patola Odhni Dupatta', price: 14900, qty: 1, status: 'Delivered', date: '2026-11-06', city: 'Gandhinagar', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26117', customerId: 'cust-15', customerName: 'Roshni Vyas', sellerId: 'seller-4', productId: 'prod-18', productName: 'Plum & Ivory Heritage Bridal Silk Saree', price: 56500, qty: 1, status: 'Shipped', date: '2026-11-21', city: 'Jaipur', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26118', customerId: 'cust-2', customerName: 'Nandini Trivedi', sellerId: 'seller-5', productId: 'prod-19', productName: 'Terracotta & Forest Green Single Ikat Saree', price: 21500, qty: 1, status: 'New', date: '2026-11-28', city: 'Vadodara', paymentMethod: 'Simulated UPI' },
    { id: 'ORD-26119', customerId: 'cust-5', customerName: 'Devika Bhatt', sellerId: 'seller-6', productId: 'prod-20', productName: 'Bandhej-Edge Jamnagar Patola Silk Shawl', price: 17200, qty: 1, status: 'Delivered', date: '2026-11-10', city: 'Mumbai', paymentMethod: 'Simulated Card' },
    { id: 'ORD-26120', customerId: 'cust-1', customerName: 'Kavita Mehta', sellerId: 'seller-1', productId: 'prod-29', productName: 'Deep Wine Double Ikat Collector Stole', price: 38000, qty: 1, status: 'Confirmed', date: '2026-11-27', city: 'Ahmedabad', paymentMethod: 'Simulated UPI' }
  ];

  window.PATOLA_MOCK.orders = sampleOrders.map(function (o) {
    var subtotal = o.price * o.qty;
    var commission = Math.round(subtotal * 0.05);
    return {
      id: o.id,
      customerId: o.customerId,
      customerName: o.customerName,
      sellerId: o.sellerId,
      items: [
        {
          productId: o.productId,
          productName: o.productName,
          sellerId: o.sellerId,
          price: o.price,
          quantity: o.qty,
          image: 'assets/images/products/' + o.productId + '.svg'
        }
      ],
      subtotal: subtotal,
      discount: 0,
      couponCode: '',
      total: subtotal,
      commissionRate: 5,
      commissionAmount: commission,
      sellerNet: subtotal - commission,
      status: o.status,
      createdAt: o.date,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.status === 'Cancelled' ? 'Refunded (Demo)' : 'Paid (Simulated)',
      shippingAddress: {
        fullName: o.customerName,
        phone: '+91 98790 11223',
        line1: '14 Heritage Courtyard Avenue',
        city: o.city,
        state: 'Gujarat',
        pincode: '380015'
      }
    };
  });

  window.PATOLA_MOCK.orderStatuses = statuses;
})();
