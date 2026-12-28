import test from 'node:test';
import assert from 'node:assert/strict';
import {posterModel,buildHealthPosterSvg,hourlyWeatherHtml} from '../src/lib/weather-poster.js';
const date='2026-12-28';
const fc={date,hours:[{hour:8,temp:-1.5,feel:-5,wind:2},{hour:14,temp:3,feel:1,wind:1}],week:[{date:'2026-12-27',min:-20},{date,min:-13}]};
test('winter uses the matching daily low for its leading metric and cold warning',()=>{
 const m=posterModel(fc);
 assert.equal(m.dayLow,-13);
 assert.equal(m.low,-1.5);
 assert.equal(m.alerts[0].kind,'cold');
 assert.match(hourlyWeatherHtml(fc),/일 최저기온 기준/);
 const svg=buildHealthPosterSvg(fc);
 assert.match(svg,/일 최저기온<.*?-13°C.*?최저 체감온도.*?-5°C/s);
 assert.doesNotMatch(svg,/最高|최고 체감온도|undefined|NaN/);
 for (const lang of ['zh','ru','my']) assert.match(buildHealthPosterSvg(fc,{},'auto',lang),/>-13°C</);
});
test('missing or mismatched daily minimum never becomes working-hours minimum',()=>{
 for(const week of [[],[fc.week[0]],[{date,min:null}]]) assert.match(buildHealthPosterSvg({...fc,week}),/>일 최저기온<.*?>—</s);
 assert.equal(posterModel({...fc,week:[{date,min:0}]}).dayLow,0);
});
test('season boundaries and summer priority',()=>{
 for(const month of ['11','12','01','02']) assert.equal(posterModel({...fc,date:'2026-'+month+'-01'}).season,'winter');
 for(const month of ['05','09']) assert.match(buildHealthPosterSvg({...fc,date:'2026-'+month+'-01'}),/최고 체감온도.*?최고 기온/s);
});
