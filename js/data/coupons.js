(function () {
  'use strict';

  window.PATOLA_MOCK = window.PATOLA_MOCK || {};

  window.PATOLA_MOCK.coupons = [
    {
      id: 'cpn-1',
      code: 'HERITAGE10',
      type: 'percent',
      value: 10,
      minOrder: 10000,
      maxDiscount: 12000,
      description: '10% off on orders above ₹10,000 (up to ₹12,000)',
      active: true,
      expiry: '2027-03-31'
    },
    {
      id: 'cpn-2',
      code: 'PATOLA15',
      type: 'percent',
      value: 15,
      minOrder: 25000,
      maxDiscount: 20000,
      description: '15% festive discount on silk weaves above ₹25,000',
      active: true,
      expiry: '2027-02-28'
    },
    {
      id: 'cpn-3',
      code: 'FESTIVE2500',
      type: 'flat',
      value: 2500,
      minOrder: 15000,
      maxDiscount: 2500,
      description: 'Flat ₹2,500 off on orders above ₹15,000',
      active: true,
      expiry: '2027-01-31'
    },
    {
      id: 'cpn-4',
      code: 'WELCOME500',
      type: 'flat',
      value: 500,
      minOrder: 5000,
      maxDiscount: 500,
      description: 'Flat ₹500 welcome offer for first-time demo shoppers',
      active: true,
      expiry: '2027-06-30'
    },
    {
      id: 'cpn-5',
      code: 'SILK20',
      type: 'percent',
      value: 20,
      minOrder: 60000,
      maxDiscount: 25000,
      description: '20% bridal trousseau privilege above ₹60,000',
      active: false,
      expiry: '2026-12-31'
    },
    {
      id: 'cpn-6',
      code: 'LOOK10',
      type: 'percent',
      value: 10,
      minOrder: 15000,
      maxDiscount: null,
      description: '10% Full-Look Bundle savings across complete styled ensembles',
      active: true,
      expiry: '2027-12-31'
    }
  ];
})();
