import { describe, expect, it } from 'vitest';
import { createOrder, merchantAccountSummaries, processPayment, refundOrder, type Entity, type Product, type State } from '@/features/sadan/engine';

function entity(id: string, name: string, commission = 0): Entity {
 return { id, name, phone: '07700000000', category: 'بقالة', active: true, wallet: id.startsWith('C') ? 250000 : 0, cash: 0, commission, lat: 33.42, lng: 43.3 };
}
function fixture() {
 const merchants = [entity('M-1', 'ماركت البركة', 4), entity('M-2', 'ماركت الرافدين', 4)];
 const products: Product[] = [
  { id: 'P-1', merchantId: 'M-1', name: 'رز', price: 10000, stock: 20, category: 'بقالة', sku: 'A' },
  { id: 'P-2', merchantId: 'M-2', name: 'زيت', price: 10100, stock: 20, category: 'بقالة', sku: 'B' },
 ];
 let state: State = { merchants, drivers: [entity('D-1', 'أحمد')], customers: [entity('C-1', 'علي')], products, orders: [], entries: [], records: {}, settings: { service: 500, delivery: 1500, rounding: 250, radius: 4, otherFee: 0 } };
 for (const [index, product] of products.entries()) {
  const order = createOrder(state, 'C-1', [{ productId: product.id, merchantId: product.merchantId, name: product.name, price: product.price, quantity: 1, available: true }], 'محفظة سدن');
  order.driverId = 'D-1';
  order.date = index === 0 ? '2026-12-01T10:00:00.000Z' : '2026-12-08T10:00:00.000Z';
  state.orders.push(order);
  state = processPayment(state, order.id);
  state.entries.filter(entry => entry.orderId === order.id).forEach(entry => { entry.date = order.date; });
 }
 return state;
}

describe('separate merchant accounts', () => {
 it('returns only the selected merchant with its exact sales, commission and rounded settlement', () => {
  const rows = merchantAccountSummaries(fixture(), null, 'M-2');
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ merchantId: 'M-2', orders: 1, sales: 10100, commission: 404, rounding: 54, settlement: 9750, electronicSettlement: 9750, cashSettlement: 0, wallet: 9750 });
 });
 it('combines every merchant only when all merchants are selected', () => {
  const rows = merchantAccountSummaries(fixture());
  expect(rows).toHaveLength(2);
  expect(rows.reduce((sum, row) => sum + row.sales, 0)).toBe(20100);
  expect(rows.reduce((sum, row) => sum + row.commission, 0)).toBe(804);
  expect(rows.reduce((sum, row) => sum + row.settlement, 0)).toBe(19350);
 });
 it('filters period activity without changing the merchant current wallet', () => {
  const row = merchantAccountSummaries(fixture(), new Date('2026-12-08T00:00:00.000Z'), 'M-1')[0];
  expect(row).toMatchObject({ orders: 0, sales: 0, commission: 0, settlement: 0, wallet: 9600 });
 });
 it('nets refunded commission and settlement back to zero', () => {
  const state = fixture();
  const firstOrder = state.orders[0];
  if (!firstOrder) throw new Error('Missing order fixture');
  const refunded = refundOrder(state, firstOrder.id);
  expect(merchantAccountSummaries(refunded, null, 'M-1')[0]).toMatchObject({ orders: 0, sales: 0, commission: 0, settlement: 0, wallet: 0 });
 });
});
