import assert from 'node:assert';
import * as text from '../src/lib/text.js';
import * as names from '../src/lib/names.js';
import * as dates from '../src/lib/dates.js';
import * as records from '../src/lib/records.js';
import * as parsers from '../src/lib/parsers.js';
import * as merge from '../src/lib/merge.js';
import * as shifts from '../src/lib/shifts.js';
import * as recurrence from '../src/lib/recurrence.js';
import * as availability from '../src/lib/availability.js';
import * as regions from '../src/lib/regions.js';
import * as geo from '../src/lib/geo.js';
import * as award from '../src/lib/award.js';
import * as replacement from '../src/lib/replacement.js';
const R = { ...text, ...names, ...dates, ...records, ...parsers, ...merge, ...shifts, ...recurrence, ...availability, ...regions, ...geo, ...award, ...replacement };
const emp=R.parseEmployees(JSON.stringify([{userId:8244,firstName:'(Jenny) Thi Kim',lastName:'Dang',userName:'(Jenny) Thi Kim Dang',isCompliant:true},{userId:2,firstName:'Chau Thy',lastName:'Ho',userName:'Chau Thy Ho'},{userId:3,firstName:'(Sophie) Huong',lastName:'Tran',userName:'(Sophie) Huong Tran'}])).records;
assert.deepStrictEqual(Object.keys(emp[0]),['userId','userName','firstName','lastName']);
const sh=R.parseShifts(JSON.stringify({eventListDetails:[{id:1,originalShiftStart:'2026-12-07T06:00:00',originalShiftEnd:'2026-12-07T14:00:00',statusLabel:'Published',isRecurred:true,eventResources:[{userFullName:'Chau Thy Ho',userShortCode:'x'}],eventScheduleAddress:'A',priceDescription:'p'}]})).records;
const hol=R.parseHolidays('Sophie Huong Tran\t1/02/2027\t5/02/2027\nJenny Thi Kim Dang   7/12/2026   7/12/2026\nbad line');
assert.equal(hol.records.length,2);assert.equal(hol.errors.length,1);
const d={employees:emp,shifts:sh,holidays:hol.records};
const q=(date,start,end)=>R.findAvailable(d,{date,start,end}).free.map(f=>f.employee.userId).sort((a,b)=>a-b);
assert.deepStrictEqual(q('2026-12-07','13:00','15:00'),[3]);
assert.deepStrictEqual(q('2026-12-07','14:00','18:00'),[2,3]);
assert.deepStrictEqual(q('2027-02-05','09:00','10:00'),[2,8244]);
assert.deepStrictEqual(q('2027-01-31','22:00','06:00'),[2,8244]);
assert.deepStrictEqual(q('2026-12-06','22:00','07:00'),[3]);
assert.equal(R.findAvailable(d,{date:'2026-12-07',start:'15:00',end:'16:00'}).free.find(f=>f.employee.userId===2).nearest.id,1);
assert.equal(R.mergeShifts(sh,sh).list.length,1);assert.equal(R.mergeEmployees(emp,emp).list.length,3);
assert.equal(R.mergeHolidays(hol.records,hol.records).list.length,2);
assert.equal(R.parseShifts('id,originalShiftStart,originalShiftEnd,userFullName,statusLabel,isRecurred\n5,2026-12-07T06:00,2026-12-07T07:00,A,Published,true\n5,2026-12-07T06:00,2026-12-07T07:00,B,Published,true').records[0].eventResources.length,2);
assert.equal(R.parseShifts('"eventListDetails": '+JSON.stringify(sh)).records.length,1);
assert.equal(R.parseShifts(JSON.stringify(sh)).records.length,1);
console.log('OK');
const m=R.parseShifts(JSON.stringify([{...sh[0],statusLabel:'Draft'},{...sh[0],id:2,isRecurred:false}]));
assert.equal(m.records.length,0);assert.deepStrictEqual(m.skippedIds,['1','2']);console.log('filter OK');

const E=[{userName:'A',firstName:'A',lastName:''},{userName:'B',firstName:'B',lastName:''}];
const k=(id,st,...n)=>({id,statusLabel:st,isRecurred:true,originalShiftStart:'2026-12-0'+(id%2?7:7)+'T09:00',originalShiftEnd:'2026-12-07T10:00',eventScheduleAddress:'',eventResources:n.map(userFullName=>({userFullName}))});
const r=R.importShiftsFor({employees:E,shifts:[k(1,'Published','B'),k(2,'Published','A','B'),k(3,'Published','A')]},E[0],{records:[k(9,'Invoiced','A'),k(8,'Published','B')]});
assert.deepStrictEqual(r.list.map(x=>x.id+':'+x.eventResources.map(e=>e.userFullName)),['1:B','2:B','9:A']);
for(const s of ['Published','Cancelled','Approved','Invoiced']) assert(R.isWanted(k(1,s)));
assert(!R.isWanted(k(1,'Draft')));
assert.equal(R.findAvailable({employees:E,holidays:[],shifts:[k(1,'Cancelled','A')]},{date:'2026-12-07',start:'09:00',end:'10:00'}).free.length,2);
const w=R.projectWeek([k(1,'Published','A'),{...k(2,'Cancelled','A'),originalShiftStart:'2026-12-14T09:00',originalShiftEnd:'2026-12-14T10:00'}],'2026-12-07');
assert(w.every(x=>x.statusLabel==='Published'));console.log('override OK');

const f={...k(1,'Published','A'),frequency:'fortnightly'};
const inWeek=(s,m)=>R.projectWeek([s],m).filter(x=>x.originalShiftStart.slice(0,10)===m).length;
assert.deepStrictEqual(['2026-12-07','2026-12-14','2026-12-21','2026-11-23'].map(m=>inWeek(f,m)),[1,0,1,1]);
const mo={...f,frequency:'monthly'}; // thứ 2 đầu tiên của tháng
assert.deepStrictEqual(['2026-12-07','2026-12-14','2027-01-04','2027-01-11'].map(m=>inWeek(mo,m)),[1,0,1,0]);
const rep=R.awardReport({employees:E,holidays:[],shifts:[f]},'2026-12-07')[0];
assert.equal(rep.total,1);assert.equal(rep.fortnight,1);
assert.equal(R.awardReport({employees:E,holidays:[],shifts:[k(1,'Published','A')]},'2026-12-07')[0].fortnight,2);
console.log('frequency OK');

const hd={employees:E,holidays:[{name:'A',startDate:'2026-12-07',endDate:'2026-12-07'}],shifts:[k(1,'Published','A'),k(2,'Published','A','B')]};
assert.deepStrictEqual(R.withoutLeave(hd,hd.shifts).map(s=>s.id+':'+s.eventResources.map(r=>r.userFullName)),['2:B']);
const lr=R.awardReport(hd,'2026-12-07')[0];assert.equal(lr.total,0);assert.equal(lr.fortnight,1);
console.log('leave OK');

const P=['A','B','C','D'].map(n=>({userName:n,firstName:n,lastName:'',gender:n==='D'?'male':'female'}));
const sw=(id,who,a,b,day='07')=>({id,statusLabel:'Published',isRecurred:true,originalShiftStart:`2026-12-${day}T${a}`,originalShiftEnd:`2026-12-${day}T${b}`,eventScheduleAddress:'',eventResources:[{userFullName:who}]});
const sd={employees:P,holidays:[],shifts:[sw(1,'A','09:00','11:00'),sw(2,'B','09:00','12:00'),sw(3,'C','22:00','23:59','06')]};
const nm=x=>x.map(c=>c.employee.userName+' '+c.start).sort();
let s1=R.suggestReplacements(sd,sd.shifts[0],{gender:''});
assert.deepStrictEqual(nm(s1.candidates),['C 09:00','D 09:00']);assert.equal(s1.candidates[0].employee.userName,'D');assert(s1.candidates[1].issues.some(i=>i.rule==='rest'));
let s2=R.suggestReplacements(sd,sd.shifts[0],{gender:'female',window:{from:'09:00',to:'14:00'}});
console.log('flex',nm(s2.candidates),'rejected',nm(s2.rejected),s1.rejected.map(c=>c.employee.userName+':'+c.issues.map(i=>i.text)));

const at=(x,a)=>({...x,eventScheduleAddress:a});
const rg={employees:P,holidays:[],shifts:[at(sw(1,'A','09:00','11:00'),'Cabramatta NSW 2166'),at(sw(2,'B','09:00','11:00','08'),'Liverpool NSW 2170'),at(sw(3,'C','09:00','11:00','08'),'Chatswood NSW 2067')]};
const only=R.suggestReplacements(rg,rg.shifts[0],{gender:''});
assert.deepStrictEqual(only.candidates.map(c=>c.employee.userName),['B']);
assert(only.region);
console.log('region OK');

const W=await import('../src/lib/workload.js');
let logs=W.addLog([],{id:'1',memberId:'a',date:'2026-12-07',standard:10,staffing:2,leave:1,leaveLinks:[{name:'Z',startDate:'2026-12-01',endDate:'2026-12-01'}]});
logs=W.addLog(logs,{id:'2',memberId:'a',date:'2026-12-07',standard:10,staffing:0,leave:0});
logs=W.addLog(logs,{id:'3',memberId:'b',date:'2026-12-07',standard:3,staffing:0,leave:0});
const sm=W.summarise([{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}],logs,'2026-12-07','2026-12-13',20,'2026-12-08');
assert.equal(logs.length,2);
assert.deepStrictEqual(sm.people.map(p=>[p.member.name,p.points,p.status]),[['A',25,'over'],['B',3,'light'],['C',0,'none']]);
console.log('workload OK');

const H=await import('../src/lib/nswHolidays.js');
const weekdayHolidays=y=>[...H.nswHolidays(y).keys()].sort().map(d=>d.slice(5));
assert.deepStrictEqual(weekdayHolidays(2026),['01-01','01-26','04-03','04-04','04-05','04-06','04-25','04-27','06-08','10-05','12-25','12-26','12-28']);
assert.deepStrictEqual(weekdayHolidays(2027),['01-01','01-26','03-26','03-27','03-28','03-29','04-25','04-26','06-14','10-04','12-25','12-26','12-27','12-28']);
const off=W.summarise([{id:'a',name:'A',daysOff:[{from:'2026-12-09',to:'2026-12-09'}]}],logs,'2026-12-07','2026-12-13',20,'2026-12-31');
assert.deepStrictEqual([off.workingDays,off.people[0].days,off.people[0].daysOff,off.people[0].average],[5,4,1,6.25]);
console.log('working days OK');

const lk=(name)=>({name,startDate:'2026-12-20',endDate:'2026-12-21'});
const merged=W.addLog([{id:'x',memberId:'a',date:'2026-12-07',standard:0,staffing:0,leave:1,leaveLinks:[lk('A')]}],{id:'y',memberId:'a',date:'2026-12-07',standard:0,staffing:0,leave:1,leaveLinks:[lk('B')]});
assert.deepStrictEqual([merged[0].leave,W.pointsOf(merged[0]),W.parseLogs(merged)[0].leaveLinks.map(h=>h.name)],[2,4,['A','B']]);
console.log('leave link OK');

const B=await import('../src/lib/backup.js');
const h=(y)=>({name:'A',startDate:y+'-03-01',endDate:y+'-03-02'});
const full={employees:[],shifts:[],documents:[],holidays:[h(2025),h(2026)],emailLogs:[{id:'1',date:'2025-05-05'},{id:'2',date:'2026-05-05'}],teamMembers:[{id:'a',daysOff:[{from:'2025-01-02',to:'2025-01-02'},{from:'2026-01-02',to:'2026-01-02'}]}]};
const slice=B.yearSlice(full,2025);
assert.deepStrictEqual([slice.holidays.length,slice.emailLogs.map(l=>l.id),slice.teamMembers[0].daysOff.length],[1,['1'],1]);
const back=B.mergeYear(full,slice);
assert.deepStrictEqual([back.holidays.length,back.emailLogs.length,back.teamMembers[0].daysOff.length,back.year],[2,2,2,undefined]);
console.log('year backup OK');

// Duyệt 2 mục: chỉ hết pending khi cả hai xong; bản cũ approved:true = đã duyệt cả hai
const F = await import('../src/lib/format.js');
const PE = (o) => R.parseEmployees(JSON.stringify([{ userName: 'X', ...o }])).records[0];
assert.equal(F.isPending(PE({})), true);
assert.equal(F.isPending(PE({ scheduleReviewed: '2026-12-01' })), true);
const ALL = { scheduleReviewed: '2026-12-01', languageReviewed: '2026-12-03', busyReviewed: '2026-12-04', performance: 'consistent', clientTypes: ['NDIS'], serviceTypes: ['Sleepover'] };
assert.equal(F.isPending(PE(ALL)), false);
assert.equal(F.reviewProgress(PE({ scheduleReviewed: '2026-12-01' })).percent, 17);
assert.equal(F.reviewProgress(PE(ALL)).percent, 100);
assert.equal(F.lastReviewDate(PE({ scheduleReviewed: '2026-12-01', languageReviewed: '2026-12-05' })), '2026-12-05');
assert.equal(F.reviewProgress(PE({ approved: true })).percent, 50); // ba mục tính theo dữ liệu chưa có
// Có dữ liệu thì tự xong; chỉ còn mục schedule
const filled = { ...PE({}), languages: ['English'], unavailable: [{ day: 0, start: '09:00', end: '10:00' }], performance: 'outstanding', clientTypes: ['NDIS'], serviceTypes: ['Sleepover'] };
assert.equal(F.reviewProgress(filled).percent, 83);
assert.equal(F.isPending(filled), true);
assert.equal(F.isPending({ ...filled, scheduleReviewed: '2026-12-01' }), false);
// xác nhận tay cũ không còn giá trị khi không có dữ liệu
assert.equal(F.isPending({ ...filled, scheduleReviewed: '2026-12-01', performance: undefined, performanceReviewed: '2026-12-02' }), true);
assert.deepStrictEqual(PE({ clientTypes: ['NDIS', 'x', 'Aged Care'] }).clientTypes, ['NDIS', 'Aged Care']); assert.equal(PE({}).clientTypes, undefined);
assert.deepStrictEqual(PE({ serviceTypes: ['Sleepover', 'x', 'Personal Care'] }).serviceTypes, ['Personal Care', 'Sleepover']); assert.equal(PE({}).serviceTypes, undefined);
assert.equal(PE({ performance: 'bogus' }).performance, undefined); assert.equal(PE({ performance: 'outstanding' }).performance, 'outstanding');
console.log('review OK');

// Sao lưu .zip: mỗi tính năng một file, staff không có dữ liệu Dashboard
const A = await import('../src/lib/archive.js');
const { unzipSync, strFromU8 } = await import('fflate');
const fullData = { employees: emp, shifts: sh, holidays: hol.records, documents: [], teamMembers: [{ id: 'a', name: 'A' }], emailLogs: [] };
assert.deepStrictEqual(Object.keys(unzipSync(A.buildZip(fullData, 'admin'))).sort(), ['documents.json', 'emails.json', 'leave.json', 'meta.json', 'schedule.json', 'staff.json', 'team.json']);
assert.deepStrictEqual(Object.keys(unzipSync(A.buildZip(fullData, 'staff'))).sort(), ['documents.json', 'leave.json', 'meta.json', 'schedule.json', 'staff.json']);
const zipBack = JSON.parse(A.zipToBackupText(A.buildZip(fullData, 'admin', { year: 2026 })));
assert.equal(zipBack.employees.length, 3); assert.equal(zipBack.year, 2026); assert.equal(zipBack.teamMembers.length, 1);
assert.equal(JSON.parse(A.zipToBackupText(A.buildZip(fullData, 'staff'))).teamMembers, undefined);
console.log('zip OK');
const Store = await import('../src/state/storage.js');
const partial = Store.parseBackup(JSON.stringify({ employees: [{ userName: 'Only Staff', firstName: 'Only', lastName: 'Staff' }] }));
assert.deepStrictEqual(Object.keys(partial), ['employees']);
assert.throws(() => Store.parseBackup('{"foo":[]}'));
console.log('partial import OK');

// Swap shift: ca possible dời được nếu còn chỗ trống 06:00-18:00 trong ngày
const { findSwaps } = await import('../src/lib/swap.js');
{
  const D = '2026-12-14';
  const e = { userName: 'A', firstName: 'A', lastName: 'x' };
  const mk = (s, en, swap) => ({ id: Math.random(), originalShiftStart: `${D}T${s}`, originalShiftEnd: `${D}T${en}`, statusLabel: 'Published', ...(swap && { swap }), eventResources: [{ userFullName: 'A x' }], eventScheduleAddress: '' });
  const swaps = (shifts) => findSwaps({ employees: [e], holidays: [], shifts }, { date: D, start: '09:00', end: '11:00' });
  const slots = (r) => r[0].moves.map((m) => `${m.start.slice(11)}-${m.end.slice(11)}`);
  assert.deepStrictEqual(slots(swaps([mk('10:00', '12:00', 'possible')])), ['11:00-13:00']);
  assert.equal(swaps([mk('10:00', '12:00')]).length, 0); // mặc định impossible
  assert.deepStrictEqual(slots(swaps([mk('10:00', '12:00', 'possible'), mk('11:00', '18:00')])), ['07:00-09:00']); // chỉ còn chỗ trước
  assert.equal(swaps([mk('10:00', '12:00', 'possible'), mk('11:00', '18:00'), mk('06:00', '08:00')]).length, 0); // hết chỗ
  assert.deepStrictEqual(slots(swaps([mk('09:00', '10:00', 'possible'), mk('10:00', '12:00', 'possible')])), ['08:00-09:00', '11:00-13:00']); // nhiều ca possible
  assert.equal(swaps([mk('09:00', '10:00', 'possible'), mk('10:00', '12:00')]).length, 0); // 1 ca impossible chặn
  assert.deepStrictEqual(slots(swaps([mk('10:00', '12:00', 'possible'), mk('15:00', '17:00')])), ['11:00-13:00']); // ca impossible không đụng giờ cần thì không ảnh hưởng
  assert.equal(swaps([]).length, 0); // người rảnh hẳn không thuộc phần swap
  console.log('swap OK');
}

// Overview: số liệu tuần + độ phủ
const { overviewStats, coverage } = await import('../src/lib/overview.js');
{
  const D = '2026-12-14';
  const mkE = (n) => ({ userName: n, firstName: n, lastName: 'x' });
  const mk = (n, s, e, extra = {}) => ({ id: Math.random(), originalShiftStart: `${D}T${s}`, originalShiftEnd: `${D}T${e}`, statusLabel: 'Published', eventResources: [{ userFullName: `${n} x` }], eventScheduleAddress: '1 A St', ...extra });
  const d = { employees: [mkE('A'), mkE('B')], holidays: [{ name: 'B x', startDate: D, endDate: D }], shifts: [mk('A', '09:00', '11:00'), mk('A', '12:00', '13:00', { swap: 'possible', eventScheduleAddress: '' })] };
  const s = overviewStats(d, D);
  assert.equal(s.shifts, 2); assert.equal(s.hours, 3); assert.equal(s.onLeave, 1);
  assert.equal(s.pending.length, 2);
  assert.equal(overviewStats(d, '2026-12-21').shifts, 2); // ca lặp lại hằng tuần
  assert.deepStrictEqual(coverage(d, D)[0].slice(0, 8), [1, 1, 1, 0, 0, 1, 0, 1]); // 06..13h: A bận 9-11 và 12-13, B nghỉ phép
  assert.deepStrictEqual(coverage(d, D, 'Sydney - North')[0], new Array(16).fill(0)); // khu vực không có ai
  console.log('overview OK');
}

// Suy Client type / Service type từ dữ liệu ca
const SP = await import('../src/lib/shiftProfile.js');
{
  const t = (r, a = '2026-12-07T09:00', b = '2026-12-07T11:00') => SP.typesOfRecord(r, a, b);
  assert.deepStrictEqual(t({ clientType: 'NDIS', priceDescription: ['Assistance With Self-Care Activities - Standard'] }), { clientTypes: ['NDIS'], serviceTypes: ['Personal Care'] });
  assert.deepStrictEqual(t({ clientType: 'Aged Care', priceDescription: 'Individual social support' }), { clientTypes: ['Aged Care'], serviceTypes: ['Social Support'] });
  assert.deepStrictEqual(t({ priceDescription: 'Access Community Social and Rec' }).serviceTypes, ['Social Support']);
  assert.deepStrictEqual(t({ priceDescription: 'General House Cleaning' }).serviceTypes, ['Domestic Assistance']);
  assert.equal(SP.isSleepover('2026-12-07T22:00', '2026-12-08T06:00'), true);
  assert.equal(SP.isSleepover('2026-12-07T23:00', '2026-12-08T05:00'), true);
  assert.equal(SP.isSleepover('2026-12-07T21:00', '2026-12-08T07:00'), true);
  assert.equal(SP.isSleepover('2026-12-07T20:00', '2026-12-07T23:00'), false);
  assert.equal(SP.isSleepover('2026-12-07T06:00', '2026-12-07T14:00'), false);
  const people = [{ userName: 'A x', firstName: 'A', lastName: 'x', serviceTypes: ['Sleepover'] }, { userName: 'B x', firstName: 'B', lastName: 'x' }];
  const got = SP.applyProfiles(people, [{ name: 'A x', clientTypes: ['NDIS'], serviceTypes: ['Personal Care'] }]);
  assert.deepStrictEqual([got.changed, got.list[0].serviceTypes, got.list[0].clientTypes, got.list[1]], [1, ['Personal Care', 'Sleepover'], ['NDIS'], people[1]]);
  console.log('shift profile OK');
}

// Bulk import 2 tuần: ca chỉ có ở 1 tuần là fortnightly
const MG = await import('../src/lib/merge.js');
{
  const mk = (id, d, extra = {}) => ({ id, originalShiftStart: `${d}T09:00`, originalShiftEnd: `${d}T11:00`, eventScheduleAddress: 'A', eventResources: [{ userFullName: 'A x' }], ...extra });
  const two = [mk(1, '2026-12-07'), mk(2, '2026-12-08'), mk(3, '2026-12-15'), mk(4, '2026-12-16', { eventScheduleAddress: 'B' }), mk(5, '2026-12-09', { eventScheduleAddress: 'B' })];
  assert.deepStrictEqual(MG.detectFrequency([two[0], two[1], two[2]]).map((s) => s.frequency), ['fortnightly', 'weekly', 'weekly']);
  assert.deepStrictEqual(MG.detectFrequency(two).map((s) => s.frequency), ['fortnightly', 'weekly', 'weekly', 'weekly', 'weekly']);
  assert.equal(MG.detectFrequency([two[0]])[0].frequency, undefined); // 1 tuần: không đoán
  console.log('fortnight import OK');
}

// Địa chỉ chỉ lưu tới tên đường
const AD = await import('../src/lib/address.js');
{
  const f = AD.stripStreetNumber;
  assert.equal(f('15 matheson ave, mount pritchard, nsw 2170'), 'matheson ave, mount pritchard, nsw 2170');
  for (const a of ['15A Smith St', '3/15 Smith St', '15-17 Smith St', 'Unit 3, 15 Smith St', 'U3/15 Smith St', 'Lot 5 Smith St', '3, 15 Smith St', 'No. 15 Smith St']) assert.equal(f(a), 'Smith St', a);
  assert.equal(f('matheson ave, mount pritchard, nsw 2170'), 'matheson ave, mount pritchard, nsw 2170');
  assert.equal(f('2nd Ave, Parramatta NSW 2150'), '2nd Ave, Parramatta NSW 2150');
  assert.equal(f('Cabramatta, 2166'), 'Cabramatta, 2166');
  assert.equal(f(''), '');
  assert.equal(AD.stripStreetNumber(f('Unit 2/8 Hill Rd, Ryde NSW 2112')), 'Hill Rd, Ryde NSW 2112');
  console.log('address OK');
}

// Not Billable / Paid Travel => Travel paid (cả dữ liệu cũ)
{
  const old = { id: 1, clientType: 'Not Billable', eventScheduleAddress: 'A St' };
  const keep = { id: 2, clientType: 'NDIS', eventScheduleAddress: 'A St' };
  const [a, b] = AD.cleanShifts([old, keep]);
  assert.deepStrictEqual([a.clientType, a.swap, b === keep], ['Travel paid', 'possible', true]);
  assert.equal(AD.cleanShifts([a])[0], a); // đã đổi rồi thì không đổi nữa
  assert.equal(AD.isPaidTravel({ clientType: 'NDIS', eventScheduleType: 'Paid Travel' }), true);
  console.log('travel OK');
}

// Giờ làm chỉ tính thời gian ca; span của broken shift tính từ ca đầu tới ca cuối
const AW = await import('../src/lib/award.js');
{
  const D = '2026-12-07';
  const mk = (s, e) => ({ originalShiftStart: `${D}T${s}`, originalShiftEnd: `${D}T${e}`, statusLabel: 'Published', eventResources: [{ userFullName: 'A x' }] });
  const d = { employees: [{ userName: 'A x', firstName: 'A', lastName: 'x' }], holidays: [] };
  const run = (list) => AW.checkAward(d, list, D)[0];
  const tue = run([mk('06:45', '08:45'), mk('09:00', '11:00'), mk('11:45', '13:45'), mk('14:15', '16:15'), mk('16:45', '18:45')]);
  assert.equal(tue.total, 10); assert.equal(tue.broken, 0); assert.equal(tue.issues.some((i) => i.rule === 'daily'), false);
  assert.equal(run([mk('06:00', '08:00'), mk('19:00', '21:00')]).issues.some((i) => i.rule === 'span'), true); // span 15 giờ dù chỉ làm 4 giờ
  assert.equal(run([mk('09:00', '11:00'), mk('10:00', '12:00')]).total, 3); // đoạn chồng tính 1 lần
  const short = (list) => run(list).issues.filter((i) => i.rule === 'minimum').map((i) => i.level);
  assert.deepStrictEqual(short([mk('09:00', '10:00')]), ['high']);
  assert.deepStrictEqual(short([mk('09:00', '10:00'), mk('10:00', '11:00')]), ['medium']);
  assert.deepStrictEqual(short([mk('09:00', '10:00'), mk('10:15', '12:15')]), ['high']);
  assert.deepStrictEqual(short([mk('09:00', '09:45'), mk('09:45', '10:30')]), ['high']);
  assert.deepStrictEqual(short([mk('09:00', '11:00'), mk('11:00', '13:00')]), []);
  const at = (s, e, address) => ({ ...mk(s, e), eventScheduleAddress: address });
  assert.deepStrictEqual(short([at('09:00', '10:00', 'A St'), at('10:00', '11:00', 'a st')]), []); // cùng địa chỉ, liền sát
  assert.deepStrictEqual(short([at('09:00', '10:00', 'A St'), at('10:00', '11:00', 'B St')]), ['medium']);
  assert.deepStrictEqual(short([at('09:00', '09:45', 'A St'), at('09:45', '10:30', 'A St')]), ['high']); // tổng vẫn dưới 2 giờ
  assert.deepStrictEqual(short([at('09:00', '10:00', 'A St'), at('10:15', '12:15', 'A St')]), ['high']); // có khoảng trống
  console.log('working time OK');
}

// Overtime: đọc 1 tuần / fortnight và so với kỳ trước
const OT = await import('../src/lib/overtime.js');
{
  const people = [{ userName: 'A x', firstName: 'A', lastName: 'x' }];
  const rec = (id, d, s, e, extra = {}) => ({ id, originalShiftStart: `${d}T${s}`, originalShiftEnd: `${d}T${e}`, statusLabel: 'Approved', eventResources: [{ userFullName: 'A x' }], ...extra });
  const text = JSON.stringify([rec(1, '2026-12-07', '09:00', '17:00'), rec(1, '2026-12-07', '09:00', '17:00'), rec(2, '2026-12-15', '09:00', '13:00'),
    rec(3, '2026-12-16', '09:00', '13:00', { statusLabel: 'Cancelled' }), rec(4, '2026-12-16', '14:00', '15:00', { eventResources: [{ userFullName: 'Z z' }] })]);
  const got = OT.readPeriod(people, text, '2026-12-07');
  assert.deepStrictEqual([got.end, got.hours, got.weeks[0].hours, got.weeks[1].hours, got.outside], ['2026-12-20', { 'A x': 12 }, { 'A x': 8 }, { 'A x': 4 }, 0]);
  const amended = rec(5, '2026-12-07', '09:00', '17:00', { originalAmendedStartDate: '2026-12-07T09:30:00', originalAmendedEndDate: '2026-12-07T19:00:00' });
  assert.deepStrictEqual(OT.readPeriod(people, JSON.stringify([amended]), '2026-12-07').hours, { 'A x': 9.5 }); // giờ đã chỉnh thay giờ lịch
  assert.throws(() => OT.readPeriod(people, text, '2026-12-08')); // không phải thứ 2
  assert.throws(() => OT.readPeriod(people, JSON.stringify([rec(9, '2026-12-07', '09:00', '10:00', { statusLabel: 'Draft' })]), '2026-12-07'));
  const old = { start: '2026-11-23', end: '2026-12-06', hours: { 'A x': 10 } };
  assert.equal(OT.previousPeriod([{ start: '2026-11-16', weeks: 2, hours: {} }, old, got], got), old);
  assert.deepStrictEqual(OT.compare(got, old, 'A x'), { now: 12, before: 10, change: 2, percent: 20 });
  assert.equal(OT.compare(got, null, 'A x').change, null);
  console.log('overtime OK');
}

// Overview: giờ = số lớn hơn giữa lịch và bản import; người được flag luôn hiện
{
  const D = '2026-12-07';
  const d = { employees: [{ userName: 'A x', firstName: 'A', lastName: 'x' }, { userName: 'B x', firstName: 'B', lastName: 'x' }], holidays: [],
    shifts: [{ id: 1, originalShiftStart: `${D}T09:00`, originalShiftEnd: `${D}T11:00`, statusLabel: 'Published', eventResources: [{ userFullName: 'A x' }], eventScheduleAddress: 'A' }] };
  const ot = { flags: [{ staff: 'A x' }], periods: [{ start: D, end: '2026-12-13', hours: { 'A x': 1, 'B x': 40 } }] };
  const rows = overviewStats(d, D, ot).workload;
  assert.deepStrictEqual(rows.map((r) => [r.employee.userName, r.hours, r.note, r.mark]), [['B x', 40, 'imported', ''], ['A x', 2, 'schedule', '⚑']]);
  assert.deepStrictEqual(overviewStats(d, D, null).workload, []);
  console.log('combined hours OK');
}

// Giờ rảnh <-> giờ bận trong ngày
const BUSY = await import('../src/lib/busy.js');
{
  const free = [{ start: '15:00', end: '17:00' }, { start: '07:00', end: '09:00' }];
  const busy = [{ start: '00:00', end: '07:00' }, { start: '09:00', end: '15:00' }, { start: '17:00', end: '00:00' }];
  assert.deepStrictEqual(BUSY.restOfDay(free), busy);
  assert.deepStrictEqual(BUSY.restOfDay(busy), [free[1], free[0]]);
  assert.deepStrictEqual(BUSY.restOfDay([{ start: '00:00', end: '00:00' }]), []);
  assert.equal(BUSY.isOvernight({ start: '22:00', end: '06:00' }), true);
  assert.equal(BUSY.isOvernight({ start: '17:00', end: '00:00' }), false);
  console.log('busy times OK');
}

// Broken shift so với paid travel: 3 kịch bản
const TC = await import('../src/lib/travelCost.js');
{
  assert.equal(TC.tripCost(7, '2026-12-01'), 17.35);
  assert.equal(TC.tripCost(7, '2027-03-01'), 17.07);

  const people = [{ userName: 'A x', firstName: 'A', lastName: 'x' }];
  const sh = (day, s, e, clientType = '') => ({ id: day + s, originalShiftStart: `2026-12-${day}T${s}`, originalShiftEnd: `2026-12-${day}T${e}`, clientType, statusLabel: 'Approved', eventScheduleAddress: 'a', eventResources: [{ userFullName: 'A x' }] });
  // thứ 2: 1 khoảng nghỉ đã có travel; thứ 3: 1 khoảng chưa có; thứ 4: 2 khoảng
  const data = { employees: people, holidays: [], shifts: [sh('07', '09:00', '11:00'), sh('07', '11:00', '11:15', 'Travel paid'), sh('07', '11:15', '13:00'),
    sh('08', '08:00', '10:00'), sh('08', '12:00', '14:00'), sh('09', '08:00', '10:00'), sh('09', '12:00', '14:00'), sh('09', '16:00', '18:00')] };
  const rows = [{ id: 'r1', name: 'A x', day: 1, km: 3, breaks: 1, status: 'ok' }, { id: 'r2', name: 'A x', day: 0, km: 4, breaks: 1, status: 'ok' }];
  const got = TC.travelReport(data, '2026-12', () => null, rows);
  // tháng 12/2026: thứ 2 x4, thứ 3 x5, thứ 4 x5
  assert.deepStrictEqual([got.month.none.level1, got.month.none.level2, got.month.current.level1, got.month.upcoming.level1], [9, 5, 5, 0]);
  assert.deepStrictEqual([got.month.current.trips, got.month.upcoming.trips], [4, 9]);
  assert.equal(got.month.current.travelCost, Math.round(4 * TC.tripCost(4, '2026-12-07') * 100) / 100); // km lấy từ dòng đã áp dụng
  assert.deepStrictEqual(got.upcoming.map((r) => [r.id, r.gap]), [['r1', true]]); // thứ 2 đã có travel trong lịch nên rời danh sách chờ
  assert.equal(got.year.none > got.month.none.cost * 10, true);
  console.log('travel cost OK');
}

// Giờ cam kết part-time / full-time, tính theo fortnight
const CH = await import('../src/lib/award.js');
{
  // hours: số giờ mỗi ngày, từ thứ 2 2026-12-07; ca weekly nên lặp ở cả hai tuần
  const run = (employmentType, hours, holidays = []) => {
    const employees = [{ userName: 'A x', firstName: 'A', lastName: 'x', employmentType }];
    const shifts = hours.map((h, i) => ({ id: i, originalShiftStart: `2026-12-${String(7 + i).padStart(2, '0')}T08:00`, originalShiftEnd: `2026-12-${String(7 + i).padStart(2, '0')}T${String(8 + h).padStart(2, '0')}:00`, eventScheduleAddress: 'a', eventResources: [{ userFullName: 'A x' }] }));
    return CH.awardReport({ employees, holidays, shifts }, '2026-12-07')[0].issues.filter((i) => i.rule === 'committed').length;
  };
  assert.equal(run('part-time', [8]), 1); // 16h / fortnight < 20h
  assert.equal(run('part-time', [5, 5]), 0); // đúng 20h
  assert.equal(run('full-time', [8, 8]), 1); // 32h < 40h
  assert.equal(run('full-time', [10, 10]), 0); // 40h
  assert.equal(run('casual', [2]), 0);
  assert.equal(run('part-time', [8], [{ name: 'A x', startDate: '2026-12-17', endDate: '2026-12-18' }]), 0);
  console.log('committed hours OK');
}

// Người thuê ngoài (TCG): không giờ cam kết, không broken shift, không paid travel
{
  const AW3 = await import('../src/lib/award.js');
  const TC3 = await import('../src/lib/travelCost.js');
  const employees = [{ userName: 'A x', firstName: 'A', lastName: 'x', source: 'TCG', employmentType: 'full-time' }];
  const sh = (s, e) => ({ id: s, originalShiftStart: `2026-12-07T${s}`, originalShiftEnd: `2026-12-07T${e}`, eventScheduleAddress: 'a', eventResources: [{ userFullName: 'A x' }] });
  const shifts = [sh('06:00', '08:00'), sh('12:00', '14:00'), sh('17:00', '19:00')];
  const got = AW3.checkAward({ employees, holidays: [] }, shifts, '2026-12-07')[0];
  assert.deepStrictEqual(got.issues.filter((i) => ['committed', 'breaks', 'span'].includes(i.rule)), []);
  assert.equal(got.broken, 0);
  assert.equal(TC3.travelReport({ employees, holidays: [], shifts }, '2026-12', () => null).month.current.broken, 0);
  console.log('external staff OK');
}

// Nhập ca fortnight đè lên ca weekly đã có
{
  const M = await import('../src/lib/merge.js');
  const people = [{ userName: 'A x', firstName: 'A', lastName: 'x' }];
  const sh = (id, date, start, frequency) => ({ id, originalShiftStart: `${date}T${start}`, originalShiftEnd: `${date}T23:00`, eventScheduleAddress: 'a', eventResources: [{ userFullName: 'A x' }], ...(frequency && { frequency }) });
  const data = { employees: people, shifts: [sh(1, '2026-12-07', '09:00', 'weekly')] };
  const run = (records, options) => M.importShiftsFor(data, people[0], { records }, options).list.map((s) => `${s.id}:${s.frequency}`).sort();
  // 14 ngày bắt đầu từ thứ 5 (trải 3 tuần lịch)
  assert.deepStrictEqual(run([sh(1, '2026-12-07', '09:00'), sh(2, '2026-12-03', '10:00'), sh(3, '2026-12-10', '10:00'), sh(4, '2026-12-16', '12:00')]), ['1:fortnightly', '2:weekly', '3:weekly', '4:fortnightly']);
  // tuần thứ hai trống: chỉ đổi khi đánh dấu fortnight
  assert.deepStrictEqual(run([sh(1, '2026-12-07', '09:00')]), ['1:undefined']); // chu kỳ cũ bị xoá, mặc định là weekly
  assert.deepStrictEqual(run([sh(1, '2026-12-07', '09:00')], { twoWeeks: true }), ['1:fortnightly']);
  console.log('fortnight override OK');
}

// Thứ tự tìm staff: gần trước; trong 7 km thì người chưa có ca đứng trước
{
  const G = await import('../src/lib/geo.js');
  const who = (name, km, shift) => ({ name, distance: km === null ? null : { km }, free: new Map([[0, { nearest: shift ? {} : null }]]) });
  const list = [who('far-free', 10, false), who('near-busy', 2, true), who('near-free', 5, false), who('mid-busy', 8, true), who('unknown', null, false)];
  assert.deepStrictEqual(list.slice().sort(G.rankAvailable(true)).map((x) => x.name), ['near-free', 'near-busy', 'mid-busy', 'far-free', 'unknown']);
  assert.deepStrictEqual(list.slice().sort(G.rankAvailable(false)).map((x) => x.name), ['far-free', 'near-free', 'unknown', 'near-busy', 'mid-busy']);
  console.log('search ranking OK');
}

// 38h/tuần hoặc 76h/fortnight; tối đa 10h/ngày cho mọi hợp đồng
{
  const AW4 = await import('../src/lib/award.js');
  const employees = [{ userName: 'A x', firstName: 'A', lastName: 'x', employmentType: 'full-time' }];
  const sh = (date, end) => ({ id: date, originalShiftStart: `${date}T08:00`, originalShiftEnd: `${date}T${end}`, eventScheduleAddress: 'a', eventResources: [{ userFullName: 'A x' }] });
  const week = ['07', '08', '09', '10'].map((d) => sh(`2026-12-${d}`, '18:00')); // 40h, mỗi ngày 10h
  const rules = AW4.checkAward({ employees, holidays: [] }, week, '2026-12-07')[0].issues.map((i) => i.rule);
  assert.equal(rules.includes('weekly') || rules.includes('daily'), false);
  console.log('hours rules OK');
}

// Travel paid ngắn không bị cảnh báo ca tối thiểu 2 giờ
{
  const AW5 = await import('../src/lib/award.js');
  const employees = [{ userName: 'A x', firstName: 'A', lastName: 'x' }];
  const sh = (s, e, address, clientType = '') => ({ id: s, originalShiftStart: `2026-12-10T${s}`, originalShiftEnd: `2026-12-10T${e}`, clientType, eventScheduleAddress: address, eventResources: [{ userFullName: 'A x' }] });
  const issues = (shifts) => AW5.checkAward({ employees, holidays: [] }, shifts, '2026-12-07')[0].issues.filter((i) => i.rule === 'minimum').map((i) => i.level);
  assert.deepStrictEqual(issues([sh('09:00', '11:00', 'a'), sh('11:00', '11:18', 'b', 'Travel paid'), sh('11:18', '13:18', 'b')]), []);
  assert.deepStrictEqual(issues([sh('15:00', '15:18', 'a', 'Travel paid')]), []);
  assert.deepStrictEqual(issues([sh('09:00', '10:00', 'a'), sh('10:00', '10:18', 'b', 'Travel paid')]), ['high']); // ca làm vẫn dưới 2 giờ
  console.log('travel minimum OK');
}

// Import paid travel từ BrokenShift
{
  const TI = await import('../src/lib/travelImport.js');
  const TC6 = await import('../src/lib/travelCost.js');
  const employees = [{ userName: 'A x', firstName: 'A', lastName: 'x' }];
  const travel = { id: 1, originalShiftStart: '2026-12-07T11:00', originalShiftEnd: '2026-12-07T11:15', clientType: 'Travel paid', eventResources: [{ userFullName: 'A x' }] };
  const data = { employees, holidays: [], shifts: [travel] };
  const file = (rows) => JSON.stringify({ app: 'broken-shift-calculator', rows });
  const got = TI.readBrokenShift(data, file([{ employee: 'a X', day: 0, km: 5, breaks: 1 }, { employee: 'A x', day: 1, km: 7, breaks: 2 }, { employee: 'No One', day: 1, km: 1, breaks: 1 }]), [], 1);
  assert.deepStrictEqual([got.matched, got.added, got.pending, got.unmatched], [1, 1, 0, ['No One']]);
  const differs = TI.readBrokenShift(data, file([{ employee: 'A x', day: 0, km: 5, breaks: 2 }]), [], 9);
  assert.deepStrictEqual([differs.matched, differs.pending], [0, 1]); // số chuyến không khớp: duyệt tay
  assert.deepStrictEqual(TC6.travelReport(data, '2026-12', () => null, got.rows).upcoming.map((r) => r.day), [1]); // thứ 2 đã có trong lịch
  assert.equal(TI.readBrokenShift(data, file([{ employee: 'A x', day: 1, km: 7, breaks: 2 }]), got.rows, 2).same, 1);
  const changed = TI.readBrokenShift(data, file([{ employee: 'A x', day: 1, km: 9, breaks: 1 }]), got.rows, 3);
  const after = TI.approveRow(changed.rows, changed.rows[2].id);
  assert.equal(changed.pending, 1);
  assert.deepStrictEqual(after.filter((r) => r.day === 1).map((r) => [r.km, r.status]), [[9, 'ok']]); // duyệt thì thay dòng cũ
  // mảng thuần { breaks, day, employee, km }, số dạng chuỗi vẫn đọc được
  const plain = TI.readBrokenShift({ employees: [{ userName: 'A x', firstName: 'A', lastName: 'x' }], shifts: [] }, JSON.stringify([{ breaks: '2', day: '3', employee: 'A x', km: '4.5' }, { breaks: 1, day: '', employee: 'A x', km: 1 }]));
  assert.deepStrictEqual([plain.rows.map((r) => [r.day, r.km, r.breaks]), plain.invalid], [[[3, 4.5, 2]], 1]);
  assert.throws(() => TI.readBrokenShift({ employees: [], shifts: [] }, '{}'), /breaks, day, employee, km/);
  console.log('travel import OK');
}

// Chu kỳ payroll và tiền thất thoát do broken shift
{
  const PY = await import('../src/lib/payroll.js');
  const OT2 = await import('../src/lib/overtime.js');
  assert.equal(PY.cycleStart('2026-12-20', '2026-12-21'), '2026-12-07');
  assert.equal(PY.cycleStart('2027-01-05', '2026-12-21'), '2027-01-04');
  const people = [{ userName: 'A x', firstName: 'A', lastName: 'x' }];
  const rec = (id, d, s, e, extra = {}) => ({ id, originalShiftStart: `2026-12-${d}T${s}`, originalShiftEnd: `2026-12-${d}T${e}`, statusLabel: 'Approved', eventResources: [{ userFullName: 'A x' }], ...extra });
  // tuần 1: 1 ngày 13h (thứ 2) -> 3h overtime; tổng vượt 76h ở tuần 2; chủ nhật x2
  const got = OT2.readPeriod(people, JSON.stringify([rec(1, '21', '06:00', '19:00'), rec(2, '22', '08:00', '18:00'), rec(3, '23', '08:00', '18:00'),
    rec(4, '24', '08:00', '18:00'), rec(5, '28', '08:00', '18:00'), rec(6, '29', '08:00', '18:00'), rec(7, '30', '08:00', '18:00'), rec(8, '31', '08:00', '18:00')]), '2026-12-21');
  assert.deepStrictEqual([got.weeks[0].overtime['A x'], got.weeks[1].overtime['A x']], [[2, 1], [2, 2]]); // 83h = 76 thường + 7 overtime (3h quá ngày, 4h quá fortnight)
  assert.deepStrictEqual(OT2.overtimeByDay([{ date: '2026-12-27', hours: 12 }]).map((d) => [d.at15, d.at20]), [[0, 2]]);
  assert.equal(PY.overtimePay([2, 1], PY.payOf({})), Math.round(5 * 33.19 * 100) / 100);
  const week = (start, n) => ({ start, end: start.slice(0, 8) + String(+start.slice(8) + 6).padStart(2, '0'), hours: { 'A x': n } });
  assert.deepStrictEqual(OT2.fortnightHours([week('2026-12-07', 30), week('2026-12-14', 12.5)], '2026-12-07'), { hours: { 'A x': 42.5 }, missing: null });
  assert.equal(OT2.fortnightHours([week('2026-12-07', 30)], '2026-12-07').missing, '2026-12-14');
  console.log('payroll OK');
}
