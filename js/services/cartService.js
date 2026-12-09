(function () {
  'use strict';

  angular.module('patolaApp').factory('CartService', ['DataService', 'ProductService', function (DataService, ProductService) {
    function getItems() {
      return DataService.get('cart', []);
    }

    function saveItems(items) {
      DataService.set('cart', items);
    }

    function addItem(product, qty, size) {
      if (!product) return;
      var quantity = Math.max(1, parseInt(qty || 1, 10));
      var items = getItems();
      var unitPrice = ProductService.effectivePrice(product);
      var sizeLabel = size ? String(size) : null;
      var existing = null;
      for (var i = 0; i < items.length; i++) {
        if (items[i].productId === product.id && (items[i].size || null) === sizeLabel) {
          existing = items[i];
          break;
        }
      }
      if (existing) {
        existing.quantity = Math.min((product.stock || 10), existing.quantity + quantity);
        existing.price = unitPrice;
      } else {
        items.push({
          productId: product.id,
          productName: product.name,
          sellerId: product.sellerId,
          price: unitPrice,
          originalPrice: product.price,
          image: product.image,
          size: sizeLabel,
          quantity: Math.min((product.stock || 10), quantity),
          maxStock: product.stock || 10
        });
      }
      saveItems(items);
    }

    function updateQty(productId, qty) {
      var items = getItems();
      var nextQty = parseInt(qty, 10);
      if (isNaN(nextQty) || nextQty <= 0) {
        return removeItem(productId);
      }
      for (var i = 0; i < items.length; i++) {
        if (items[i].productId === productId) {
          items[i].quantity = Math.min(items[i].maxStock || 20, nextQty);
          break;
        }
      }
      saveItems(items);
    }

    function removeItem(productId) {
      var items = getItems().filter(function (i) { return i.productId !== productId; });
      saveItems(items);
    }

    function clearCart() {
      saveItems([]);
      DataService.set('appliedCoupon', null);
    }

    function getCount() {
      return getItems().reduce(function (sum, item) { return sum + item.quantity; }, 0);
    }

    function getAppliedCoupon() {
      return DataService.get('appliedCoupon', null);
    }

    function applyCoupon(code) {
      var clean = String(code || '').trim().toUpperCase();
      var coupons = DataService.get('coupons', []);
      var subtotal = getSubtotal();
      var match = null;
      for (var i = 0; i < coupons.length; i++) {
        if (coupons[i].code.toUpperCase() === clean) {
          match = coupons[i];
          break;
        }
      }
      if (!match) return { ok: false, message: 'Coupon code not found.' };
      if (!match.active) return { ok: false, message: 'This coupon is currently inactive.' };
      if (subtotal < match.minOrder) {
        return { ok: false, message: 'Minimum order of ' + window.PatolaUtils.formatINR(match.minOrder) + ' required.' };
      }
      DataService.set('appliedCoupon', match);
      return { ok: true, coupon: match };
    }

    function removeCoupon() {
      DataService.set('appliedCoupon', null);
    }

    function getSubtotal() {
      return getItems().reduce(function (sum, item) {
        return sum + (Number(item.price) * Number(item.quantity));
      }, 0);
    }

    function getSummary() {
      var subtotal = getSubtotal();
      var coupon = getAppliedCoupon();
      var discount = 0;
      if (coupon && coupon.active && subtotal >= coupon.minOrder) {
        if (coupon.type === 'percent') {
          discount = Math.round((subtotal * coupon.value) / 100);
          if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
        } else {
          discount = coupon.value;
        }
        discount = Math.min(discount, subtotal);
      }
      var settings = DataService.getSettings();
      var shipping = subtotal === 0 ? 0 : (subtotal >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee);
      var total = Math.max(0, subtotal - discount + shipping);
      return {
        subtotal: subtotal,
        discount: discount,
        shipping: shipping,
        total: total,
        coupon: discount > 0 ? coupon : null
      };
    }

    return {
      getItems: getItems,
      addItem: addItem,
      updateQty: updateQty,
      removeItem: removeItem,
      clearCart: clearCart,
      getCount: getCount,
      applyCoupon: applyCoupon,
      removeCoupon: removeCoupon,
      getAppliedCoupon: getAppliedCoupon,
      getSummary: getSummary
    };
  }]);
})();
