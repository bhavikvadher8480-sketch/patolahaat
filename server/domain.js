'use strict';

const ORDER_STATUSES = [
  'New', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In Transit',
  'Out for Delivery', 'Delivered', 'Cancelled', 'Return Requested',
  'Returned', 'Refunded', 'Delivery Failed'
];

const SELLER_TRANSITIONS = {
  New: ['Confirmed'],
  Confirmed: ['Processing'],
  Processing: ['Packed'],
  Packed: ['Shipped']
};

const SELLER_TRACKING_NOTE_STATUS = 'Seller Note';
const COURIER_TRANSITIONS = {
  New: ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  Confirmed: ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  Processing: ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  Packed: ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  Shipped: ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  'In Transit': ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  'Out for Delivery': ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  'Delivery Failed': ['In Transit', 'Out for Delivery', 'Delivery Failed', 'Delivered', 'Returned'],
  Delivered: ['Delivered', 'Returned'],
  'Return Requested': ['Returned'],
  Returned: ['Returned'],
  Refunded: ['Refunded'],
  Cancelled: ['Cancelled']
};
const COURIERS = ['Delhivery', 'DTDC', 'Blue Dart', 'India Post', 'Other'];

function canSellerTransition(from, to) {
  return (SELLER_TRANSITIONS[from] || []).includes(to);
}

function isPaymentSettled(status) {
  return ['paid', 'captured'].includes(String(status || '').trim().toLowerCase());
}

function isValidAdminCorrection(status, reason) {
  return ORDER_STATUSES.includes(status) && reason.length >= 5 && reason.length <= 500;
}

function canCourierTransition(from, to) {
  return from !== to && (COURIER_TRANSITIONS[from] || []).includes(to);
}

function deliveryConfirmationSource(status, hasVerifiedCourierEvent) {
  if (status !== 'Delivered') return null;
  return hasVerifiedCourierEvent ? 'courier' : 'admin_override';
}

function mapCourierStatus(value) {
  const status = String(value || '').trim().toUpperCase();
  if (/OUT FOR DELIVERY|OUT_FOR_DELIVERY/.test(status)) return 'Out for Delivery';
  if (/RETURN TO ORIGIN|RETURNED|RTO/.test(status)) return 'Returned';
  if (/UNDELIVERED|NOT DELIVERED|NOT_DELIVERED|DELIVERY FAILED|FAILED DELIVERY|DELIVERY FAILURE|NDR/.test(status)) return 'Delivery Failed';
  if (/DELIVERED|DELIVERY SUCCESS/.test(status)) return 'Delivered';
  if (/IN TRANSIT|PICKED UP|SHIPPED|REACHED|ARRIVED|DISPATCHED/.test(status)) return 'In Transit';
  return null;
}

function makeDedupeKey(orderId, status, occurredAt, location, description) {
  const timestamp = occurredAt ? new Date(occurredAt).toISOString() : '';
  return [orderId, status, timestamp, location || '', description || ''].join('|');
}

module.exports = {
  ORDER_STATUSES,
  SELLER_TRANSITIONS,
  SELLER_TRACKING_NOTE_STATUS,
  COURIERS,
  canSellerTransition,
  isPaymentSettled,
  isValidAdminCorrection,
  canCourierTransition,
  deliveryConfirmationSource,
  mapCourierStatus,
  makeDedupeKey
};
