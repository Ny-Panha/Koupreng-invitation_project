import { describe,it,expect } from 'vitest';
import { budgetView } from './budgetView';

describe('budget visualization ledger',() => {
  it('keeps currencies and minor units separate, including uncapped overage',() => {
    const expenses=[{budget:'100',amount:'125.25',currency:'USD',category:'Venue'},
      {budget:'10.20',amount:'0.10',currency:'KHR',category:'Flowers'},
      {budget:'20.30',amount:'0.20',currency:'KHR',category:'Flowers'}];
    expect(budgetView(expenses,'USD')).toMatchObject({planned:100,spent:125.25,remaining:-25.25,utilization:125.25,state:'over'});
    expect(budgetView(expenses,'KHR')).toMatchObject({planned:30.5,spent:.3,remaining:30.2,categories:[{key:'Flowers',value:.3}]});
  });
  it('does not invent zero-denominator percentages or accept invalid/foreign money',() => {
    const view=budgetView([{budget:0,amount:25,currency:'USD'},{budget:50,amount:-5,currency:'USD'},{budget:50,amount:20,currency:'EUR'}]);
    expect(view).toMatchObject({planned:0,spent:25,remaining:-25,utilization:null,state:'unplanned',invalidRecords:2});
    expect(budgetView([])).toMatchObject({state:'empty',utilization:null});
  });
  it('sorts actual calendar dates and discloses undated records',() => {
    const view=budgetView([{amount:20,date:'2026-11-30',currency:'USD'},{amount:10,date:'2026-11-01',currency:'USD'},{amount:5,date:'2026-02-30',currency:'USD'}]);
    expect(view.trend.map(row => [row.key,row.value])).toEqual([['2026-11-01',10],['2026-11-30',20]]);
    expect(view.undated).toBe(1);
  });
});
