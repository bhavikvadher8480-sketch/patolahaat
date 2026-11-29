(function () {
  'use strict';

  window.PATOLA_MOCK = window.PATOLA_MOCK || {};

  window.PATOLA_MOCK.customers = [
    {
      id: 'cust-1',
      name: 'Kavita Mehta',
      email: 'customer@patolahaat.demo',
      phone: '+91 98790 11223',
      city: 'Ahmedabad',
      state: 'Gujarat',
      joinedDate: '2025-01-12',
      status: 'active',
      addresses: [
        {
          id: 'addr-1',
          label: 'Home',
          fullName: 'Kavita Mehta',
          phone: '+91 98790 11223',
          line1: '14 Gulmohar Park Society, Satellite',
          city: 'Ahmedabad',
          state: 'Gujarat',
          pincode: '380015',
          isDefault: true
        },
        {
          id: 'addr-2',
          label: 'Studio Office',
          fullName: 'Kavita Mehta',
          phone: '+91 98790 11223',
          line1: '402 Heritage Chambers, Ashram Road',
          city: 'Ahmedabad',
          state: 'Gujarat',
          pincode: '380009',
          isDefault: false
        }
      ]
    },
    { id: 'cust-2', name: 'Nandini Trivedi', email: 'nandini.trivedi@example.demo', phone: '+91 98240 22114', city: 'Vadodara', state: 'Gujarat', joinedDate: '2025-02-05', status: 'active', addresses: [{ id: 'addr-c2', label: 'Home', fullName: 'Nandini Trivedi', phone: '+91 98240 22114', line1: '22 Akota Gardens', city: 'Vadodara', state: 'Gujarat', pincode: '390020', isDefault: true }] },
    { id: 'cust-3', name: 'Priyanka Joshi', email: 'priyanka.joshi@example.demo', phone: '+91 98980 33115', city: 'Surat', state: 'Gujarat', joinedDate: '2025-03-19', status: 'active', addresses: [] },
    { id: 'cust-4', name: 'Riddhi Parekh', email: 'riddhi.parekh@example.demo', phone: '+91 97250 44116', city: 'Rajkot', state: 'Gujarat', joinedDate: '2025-04-08', status: 'active', addresses: [] },
    { id: 'cust-5', name: 'Devika Bhatt', email: 'devika.bhatt@example.demo', phone: '+91 98251 55117', city: 'Mumbai', state: 'Maharashtra', joinedDate: '2025-05-14', status: 'active', addresses: [] },
    { id: 'cust-6', name: 'Shruti Kapadia', email: 'shruti.kapadia@example.demo', phone: '+91 98252 66118', city: 'Surat', state: 'Gujarat', joinedDate: '2025-06-21', status: 'active', addresses: [] },
    { id: 'cust-7', name: 'Anjali Zaveri', email: 'anjali.zaveri@example.demo', phone: '+91 98253 77119', city: 'Ahmedabad', state: 'Gujarat', joinedDate: '2025-07-02', status: 'active', addresses: [] },
    { id: 'cust-8', name: 'Mitali Chokshi', email: 'mitali.chokshi@example.demo', phone: '+91 98254 88120', city: 'Jamnagar', state: 'Gujarat', joinedDate: '2025-08-11', status: 'active', addresses: [] },
    { id: 'cust-9', name: 'Hetal Pandya', email: 'hetal.pandya@example.demo', phone: '+91 98255 99121', city: 'Patan', state: 'Gujarat', joinedDate: '2025-09-09', status: 'active', addresses: [] },
    { id: 'cust-10', name: 'Aarti Banker', email: 'aarti.banker@example.demo', phone: '+91 98256 10122', city: 'Pune', state: 'Maharashtra', joinedDate: '2025-10-15', status: 'active', addresses: [] },
    { id: 'cust-11', name: 'Kajal Kothari', email: 'kajal.kothari@example.demo', phone: '+91 98257 20123', city: 'Bengaluru', state: 'Karnataka', joinedDate: '2025-11-28', status: 'active', addresses: [] },
    { id: 'cust-12', name: 'Bhumika Shroff', email: 'bhumika.shroff@example.demo', phone: '+91 98258 30124', city: 'Delhi', state: 'Delhi', joinedDate: '2026-01-17', status: 'active', addresses: [] },
    { id: 'cust-13', name: 'Jhanvi Amin', email: 'jhanvi.amin@example.demo', phone: '+91 98259 40125', city: 'Vadodara', state: 'Gujarat', joinedDate: '2026-03-04', status: 'active', addresses: [] },
    { id: 'cust-14', name: 'Vaishali Thakkar', email: 'vaishali.thakkar@example.demo', phone: '+91 98260 50126', city: 'Gandhinagar', state: 'Gujarat', joinedDate: '2026-05-22', status: 'active', addresses: [] },
    { id: 'cust-15', name: 'Roshni Vyas', email: 'roshni.vyas@example.demo', phone: '+91 98261 60127', city: 'Jaipur', state: 'Rajasthan', joinedDate: '2026-08-19', status: 'active', addresses: [] }
  ];
})();
