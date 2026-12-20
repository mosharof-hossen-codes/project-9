import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canPayBooking,
  canTransitionStatus,
  hasActiveRequestForService,
  isFutureOrTodayDate,
  queryPublicServices,
  sanitizeSignupRole,
  validatePassword,
} from './rules';
import type { RepairService } from './types';

test('validatePassword enforces length, uppercase, and lowercase', () => {
  assert.equal(validatePassword('abc').valid, false);
  assert.equal(validatePassword('abcdef').valid, false);
  assert.equal(validatePassword('ABCDEF').valid, false);
  assert.equal(validatePassword('Abc12').valid, false);
  assert.equal(validatePassword('FixMate1').valid, true);
});

test('sanitizeSignupRole prevents admin self-registration', () => {
  assert.equal(sanitizeSignupRole('admin'), 'customer');
  assert.equal(sanitizeSignupRole('superadmin'), 'customer');
  assert.equal(sanitizeSignupRole('customer'), 'customer');
  assert.equal(sanitizeSignupRole('technician'), 'technician');
  assert.equal(sanitizeSignupRole(undefined), 'customer');
});

test('job status pipeline permits valid transitions and rejects invalid jumps', () => {
  // Valid technician pipeline
  assert.equal(
    canTransitionStatus({
      currentStatus: 'requested',
      nextStatus: 'accepted',
      actorRole: 'technician',
      isOwner: true,
    }).allowed,
    true
  );
  assert.equal(
    canTransitionStatus({
      currentStatus: 'accepted',
      nextStatus: 'in-progress',
      actorRole: 'technician',
      isOwner: true,
    }).allowed,
    true
  );
  assert.equal(
    canTransitionStatus({
      currentStatus: 'in-progress',
      nextStatus: 'completed',
      actorRole: 'technician',
      isOwner: true,
      finalAmount: 55,
    }).allowed,
    true
  );

  // Rejects completion without valid positive finalAmount
  assert.equal(
    canTransitionStatus({
      currentStatus: 'in-progress',
      nextStatus: 'completed',
      actorRole: 'technician',
      isOwner: true,
      finalAmount: 0,
    }).allowed,
    false
  );

  // Rejects illegal status jump requested -> completed
  assert.equal(
    canTransitionStatus({
      currentStatus: 'requested',
      nextStatus: 'completed',
      actorRole: 'technician',
      isOwner: true,
      finalAmount: 40,
    }).allowed,
    false
  );

  // Rejects non-owner technician
  assert.equal(
    canTransitionStatus({
      currentStatus: 'requested',
      nextStatus: 'accepted',
      actorRole: 'technician',
      isOwner: false,
    }).allowed,
    false
  );

  // Customer can cancel only while requested
  assert.equal(
    canTransitionStatus({
      currentStatus: 'requested',
      nextStatus: 'cancelled',
      actorRole: 'customer',
      isOwner: true,
    }).allowed,
    true
  );
  assert.equal(
    canTransitionStatus({
      currentStatus: 'accepted',
      nextStatus: 'cancelled',
      actorRole: 'customer',
      isOwner: true,
    }).allowed,
    false
  );
});

test('payment gate allows only completed unpaid bookings owned by customer', () => {
  assert.equal(
    canPayBooking(
      { status: 'completed', paymentStatus: 'unpaid', customerEmail: 'customer@fixmate.com' },
      'customer@fixmate.com'
    ).allowed,
    true
  );
  assert.equal(
    canPayBooking(
      { status: 'in-progress', paymentStatus: 'unpaid', customerEmail: 'customer@fixmate.com' },
      'customer@fixmate.com'
    ).allowed,
    false
  );
  assert.equal(
    canPayBooking(
      { status: 'completed', paymentStatus: 'paid', customerEmail: 'customer@fixmate.com' },
      'customer@fixmate.com'
    ).allowed,
    false
  );
  assert.equal(
    canPayBooking(
      { status: 'completed', paymentStatus: 'unpaid', customerEmail: 'other@fixmate.com' },
      'customer@fixmate.com'
    ).allowed,
    false
  );
});

test('hasActiveRequestForService blocks duplicate active bookings but allows rebooking after completion/cancellation', () => {
  const bookings = [
    { serviceId: 'svc-1', customerEmail: 'a@test.com', status: 'in-progress' as const },
    { serviceId: 'svc-2', customerEmail: 'a@test.com', status: 'completed' as const },
    { serviceId: 'svc-3', customerEmail: 'a@test.com', status: 'cancelled' as const },
  ];
  assert.equal(hasActiveRequestForService(bookings, 'svc-1', 'a@test.com'), true);
  assert.equal(hasActiveRequestForService(bookings, 'svc-2', 'a@test.com'), false);
  assert.equal(hasActiveRequestForService(bookings, 'svc-3', 'a@test.com'), false);
});

test('queryPublicServices filters approved/available, searches, sorts, and paginates', () => {
  const mockServices: RepairService[] = [
    {
      _id: '1',
      title: 'AC Servicing',
      category: 'AC',
      description: 'Foam wash',
      image: '',
      basePrice: 40,
      estimatedDuration: '2 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Dhanmondi',
      technicianName: 'Nusrat',
      technicianEmail: 'n@t.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-10T00:00:00.000Z',
    },
    {
      _id: '2',
      title: 'Split AC Install',
      category: 'AC',
      description: 'Full install',
      image: '',
      basePrice: 75,
      estimatedDuration: '3 hours',
      serviceMode: 'Home Visit',
      serviceArea: 'Gulshan',
      technicianName: 'Nusrat',
      technicianEmail: 'n@t.com',
      approvalStatus: 'approved',
      isAvailable: true,
      createdAt: '2026-11-12T00:00:00.000Z',
    },
    {
      _id: '3',
      title: 'Pending AC PCB',
      category: 'AC',
      description: 'PCB repair',
      image: '',
      basePrice: 90,
      estimatedDuration: '1 day',
      serviceMode: 'Shop Drop-off',
      serviceArea: 'Mirpur',
      technicianName: 'Nusrat',
      technicianEmail: 'n@t.com',
      approvalStatus: 'pending',
      isAvailable: true,
      createdAt: '2026-11-15T00:00:00.000Z',
    },
  ];

  const acSortedAsc = queryPublicServices(mockServices, {
    category: 'AC',
    sort: 'price_asc',
    page: 1,
    limit: 10,
  });
  assert.equal(acSortedAsc.total, 2);
  assert.equal(acSortedAsc.services[0]._id, '1');
  assert.equal(acSortedAsc.services[1]._id, '2');

  const paged = queryPublicServices(mockServices, { category: 'AC', sort: 'price_desc', page: 2, limit: 1 });
  assert.equal(paged.totalPages, 2);
  assert.equal(paged.services.length, 1);
  assert.equal(paged.services[0]._id, '1');
});

test('isFutureOrTodayDate validates YYYY-MM-DD against current day', () => {
  const ref = new Date(2026, 11, 20, 14, 0, 0);
  assert.equal(isFutureOrTodayDate('2026-12-20', ref), true);
  assert.equal(isFutureOrTodayDate('2026-12-21', ref), true);
  assert.equal(isFutureOrTodayDate('2026-12-19', ref), false);
});
