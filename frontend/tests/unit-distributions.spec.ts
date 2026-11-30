import {test,expect} from '@playwright/test';import {simulateAnnouncements,type Distribution} from '../src/distributions';import fs from 'node:fs';
const events=JSON.parse(fs.readFileSync('scripts/data/ipe-reviewed-distributions.json','utf8')).events as Distribution[];
test('documented gross installments agree with independent decimal reference and never include FRE class totals',()=>{
 const r=simulateAnnouncements(events,'PETR4',100,'2026-01-01','2026-12-31');expect(r.rows).toHaveLength(3);expect(r.total).toBe('134.814262000000');expect(r.dividends).toBe('47.156696000000');expect(r.jcp).toBe('87.657566000000');
 expect(simulateAnnouncements(events,'PETR4',100,'2026-11-23','2026-11-23',false,true).total).toBe('67.407131000000');
 expect(simulateAnnouncements(events,'ABEV3',100,'2026-01-01','2026-12-31').total).toBe('7.500000000000');
 expect(()=>simulateAnnouncements(events,'PETR4',0,'2026-01-01','2026-12-31')).toThrow();expect(()=>simulateAnnouncements(events,'PETR4',1,'2026-02-30','2026-12-31')).toThrow();
 expect(simulateAnnouncements(events.map(e=>({...e,status:'cancelled' as const})),'PETR4',100,'2026-01-01','2026-12-31').rows).toHaveLength(0);
 expect(simulateAnnouncements(events,'PETR4',100,'2020-01-01','2020-12-31').rows).toHaveLength(0);
 expect(()=>simulateAnnouncements([...events,{...events.find(e=>e.symbol==='PETR4')!,id:'second-eligibility',record_date:'2026-09-01'}],'PETR4',100,'2026-01-01','2026-12-31')).toThrow('mais de uma base');
});
