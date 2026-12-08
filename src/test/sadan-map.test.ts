import { describe, expect, it } from 'vitest';
import { mapAnalytics, seed } from '@/features/sadan/engine';

describe('customer and order map analytics',()=>{
 function fixture(){
  const state=seed();const customer=state.customers[0];const order=state.orders[0];
  if(!customer||!order)throw new Error('Missing fixture');
  state.customers=[{...customer,id:'A',category:'التأميم',lat:33.421,lng:43.301},{...customer,id:'B',category:'التأميم',lat:33.422,lng:43.302},{...customer,id:'C',category:'الملعب',lat:33.45,lng:43.35}];
  state.orders=['A','A','B','C','C'].map((customerId,i)=>({...order,id:String(i),customerId,date:'2026-12-08T10:00:00.000Z'}));return state;
 }
 it('counts customers and orders separately for each named area',()=>{
  expect(mapAnalytics(fixture()).areas).toEqual([{name:'التأميم',customers:2,orders:3},{name:'الملعب',customers:1,orders:2}]);
 });
 it('aggregates geographically close customers without counting merchant suborders',()=>{
  const result=mapAnalytics(fixture());expect(result.cells).toHaveLength(2);
  expect(result.cells.find(c=>c.customers===2)?.orders).toBe(3);expect(result.locatedOrders).toBe(5);
 });
 it('filters orders by time without removing registered customer locations',()=>{
  const state=fixture();const first=state.orders[0];if(!first)throw new Error('Missing order');first.date='2026-12-01T10:00:00.000Z';
  const result=mapAnalytics(state,'today',new Date('2026-12-08T12:00:00.000Z'));
  expect(result.orders).toHaveLength(4);expect(result.locatedCustomers).toBe(3);
 });
 it('keeps unknown or invalid locations out of density but reports their orders',()=>{
  const state=fixture();const first=state.customers[0];if(!first)throw new Error('Missing customer');first.lat=NaN;
  const result=mapAnalytics(state);expect(result.unlocatedCustomers).toBe(1);expect(result.unlocatedOrders).toBe(2);expect(result.locatedOrders).toBe(3);
 });
});