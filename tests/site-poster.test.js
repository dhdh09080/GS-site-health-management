import test from 'node:test';
import assert from 'node:assert/strict';
import {sitePlan,ranges} from '../src/lib/site-poster.js';
import {posterModel,buildHealthPosterSvg} from '../src/lib/weather-poster.js';
const site={id:'254e8bbe-b673-4438-b5f7-cae7a22db492',name:'성동자이리버뷰(서울)'};
const forecast=(hot,values,alert)=>({
 date:hot?'2026-07-20':'2026-12-28',week:[{date:'2026-12-28',min:-17}],
 hours:values.map((v,i)=>({hour:6+i,temp:hot?v-2:v,feel:hot?v:v-4,humidity:68,wind:2,code:i===3||i===4?(hot?61:71):i<8?3:0})),
 advisory:alert?{state:'active',area:'서울 성동구',labels:[alert],issuedAt:'2026-12-28T03:00:00+09:00'}:{state:'unmatched'}
});
test('winter uses work-hour air temperatures and actual bulletin, not overnight low',()=>{
 const f=forecast(false,[-14,-15,-16,-12,-9,-8,-7,-6,-5,-3,-4,-5,-6,-8],'한파경보');
 let svg=buildHealthPosterSvg(f,site);
 assert.match(svg,/7~8시.*모든 작업/);assert.match(svg,/9~10시 눈/);
 assert.match(svg,/−17°C/);
 f.advisory.labels=['한파주의보'];svg=buildHealthPosterSvg(f,site);
 assert.match(svg,/6~9시.*옥외작업/);assert.match(svg,/시간당 15분 휴식/);
 f.advisory={state:'unmatched'};svg=buildHealthPosterSvg(f,site);
 assert.match(svg,/>현장 예보</);assert.doesNotMatch(svg,/모든 작업이 중지/);
 const warm=forecast(false,Array(14).fill(-3),'한파경보');
 assert.match(buildHealthPosterSvg(warm,site),/오늘 챙길 세 가지/);
});
test('summer preserves disconnected periods and measured thresholds',()=>{
 assert.equal(ranges([6,7,9,11,12]),'6~7, 9, 11~12');
 const f=forecast(true,[30,31,34,35,37.9,38,39,37,38,35,31,30,28,27],'폭염경보');
 assert.deepEqual(sitePlan(posterModel(f),f.advisory).levels.slice(0,7),[0,1,1,2,2,3,3]);
 const svg=buildHealthPosterSvg(f,site);
 assert.match(svg,/11~12, 14시/);assert.match(svg,/9~10시 비/);
 assert.match(svg,/예보는 참고자료이며, 시간대별로 달라질 수 있습니다/);
 assert.doesNotMatch(buildHealthPosterSvg(f,{name:'other'}),/전면 작업 중지/);
});
test('no invented hours, missing codes, zero range, XML escaping and archive parity',()=>{
 for(const lang of ['ko','zh','ru','my']){
  const f=forecast(false,[-16,null,-16],'한파경보');
  f.hours.forEach(h=>delete h.code);
  const input={...site,name:'<A & B>'};
  const svg=buildHealthPosterSvg(f,input,'auto',lang);
  assert.doesNotMatch(svg,/NaN|undefined|Infinity|<A & B>/);
  assert.match(svg,/&lt;A &amp; B&gt;/);
  assert.equal(svg,buildHealthPosterSvg(JSON.parse(JSON.stringify(f)),input,'auto',lang,{advisory:f.advisory}));
 }
});
test('cold advisory and warning have different indoor actions and time windows',()=>{
 const f=forecast(false,[-12,-15,-16,-13,-11],'한파경보');
 const svg=buildHealthPosterSvg(f,site);
 assert.match(svg,/옥외작업 · 6~9시 작업 중지 예상/);
 assert.match(svg,/옥내작업 · 7~8시 작업 중지 예상/);
 f.advisory.labels=['한파주의보'];
 assert.match(buildHealthPosterSvg(f,site),/보온조치 후 작업 가능/);
});
test('forecast labels do not create official bulletins',()=>{
 const f=forecast(true,[30,34,34.5,35,38]);
 const svg=buildHealthPosterSvg(f,site);
 assert.doesNotMatch(svg,/폭염경보/);
 assert.match(svg,/10시.*모든 작업/);
 assert.match(svg,/관리자에게 기준 확인/);
});
test('ordinary days and rest-only hours omit all stop instructions',()=>{
 for(const f of [
   forecast(false,[-0.5,-1.3,-1.5,-1.3,-1,-0.6,0.4,1.3,2.5,3.2,3.2,2.7,1.9,1.3]),
   forecast(false,Array(14).fill(-2),'한파주의보'),
   forecast(true,Array(14).fill(30)),
   forecast(true,Array(14).fill(33),'폭염주의보')
 ]){
  const svg=buildHealthPosterSvg(f,site);
  assert.match(svg,/오늘 챙길 세 가지/);
  assert.doesNotMatch(svg,/작업 중지|전면 중지|#8A2838|작업·휴식 기준/);
  if(f.advisory.labels?.includes('폭염주의보'))assert.match(svg,/시간당 강제휴식 10분 이상/);
  if(f.advisory.labels?.includes('한파주의보'))assert.match(svg,/시간당 15분 휴식/);
  for(const lang of ['zh','my','ru']) assert.doesNotMatch(buildHealthPosterSvg(f,site,'auto',lang),/#8A2838|undefined/);
 }
});
test('only affected areas get stop symbols',()=>{
 for(const [hot,temp,alert,count] of [[false,-13,'한파경보',1],[false,-15,'한파경보',2],[true,35,'폭염경보',1],[true,38,'폭염경보',2],[false,-12,null,0]]){
   const svg=buildHealthPosterSvg(forecast(hot,Array(14).fill(temp),alert),site);
   assert.equal((svg.match(/M-7 -17H7/g)||[]).length,count);
 }
});

import {tipLayout} from '../src/lib/site-poster.js';
import {ALL_ADVICE} from '../src/lib/weather-advice.js';
import {localizeAdvice} from '../src/lib/weather-poster-i18n.js';

test('all tip catalogs allow one line, with room for fallback fonts',()=>{
 for(const lang of ['ko','zh','ru','my']){
  for(const tip of localizeAdvice(ALL_ADVICE,lang)){
   for(const step of [70,82]){
    const {lines,size}=tipLayout(tip,lang,step,()=>0);
    assert.ok(lines.length===1 && size>0);
    assert.equal(lines.join('').replace(/\s/g,''),tip.replace(/\s/g,''));
    for(const line of lines) {
     const width=Array.from(line).reduce((n,c)=>n+(/\s/.test(c)?.38:/[a-z0-9.,]/i.test(c)?.75:1),0);
     assert.ok(width*size<=645);
    }
   }
  }
 }
});
test('long snow tip shrinks even if the canvas underestimates Korean glyphs',()=>{
 const layout=tipLayout('그늘진 통로나 계단은 얼어 있을 수 있으니 발밑부터 살펴주세요.','ko',82,()=>0);
 assert.equal(layout.lines.length,1);
 assert.ok(layout.size<25);
 assert.equal(tipLayout("장갑을 끼세요.","ko",82,()=>0).size,25);
 const svg=buildHealthPosterSvg(forecast(false,Array(14).fill(-1)),site);
 assert.match(svg,/살얼음을 확인하세요/);
 assert.equal((svg.match(/<text x="119"/g)||[]).length,3);
 assert.doesNotMatch(svg,/작업 중지/);
});
