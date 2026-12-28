import {TIPS} from './weather-advice.js';
import {localizeAdvice} from './weather-poster-i18n.js';

const checklistTitles={
 ko:'오늘 챙길 세 가지',zh:'今天要记住的三件事',ru:'Три совета на сегодня',my:'ယနေ့ သတိပြုရန် ၃ ချက်'
};
// This workspace's work/rest rules must not be applied to other employers.
const workspace='254e8bbe-b673-4438-b5f7-cae7a22db492';
export function usesSitePoster(site,model){
  return site?.id===workspace && ['winter','summer'].includes(model.season);
}
const finite=Number.isFinite;
const escapeXml=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[k]));
function weather(code){
  if([0,1].includes(code))return 's';
  if([2,3,45,48].includes(code))return 'c';
  if([71,73,75,77,85,86].includes(code))return 'n';
  if([95,96,99].includes(code))return 't';
  if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code))return 'r';
  return '-';
}
export function ranges(hours){
  const groups=[];
  for(const hour of hours){
    if(groups.length && groups.at(-1)[1]+1===hour)groups.at(-1)[1]=hour;
    else groups.push([hour,hour]);
  }
  return groups.map(([a,b])=>a===b?String(a):a+'~'+b).join(', ');
}
export function sitePlan(model,advisory){
  const hot=model.season==='summer';
  const labels=advisory?.state==='active'?advisory.labels:[];
  const cold=labels.includes('한파경보')?2:labels.includes('한파주의보')?1:0;
  const slots=Array.from({length:14},(_,i)=>model.hours.find(h=>h.hour===i+6)||{hour:i+6});
  const values=slots.map(h=>hot?h.feel:h.temp);
  const levels=values.map(v=>!finite(v)?-1:hot?(v>=38?3:v>=35?2:v>34?-2:v>=31?1:0):(v<=-15&&cold===2?3:v<=-12?2:0));
  const peak=Math.max(0,...levels);
  const span=ranges(slots.filter((_,i)=>levels[i]===peak&&peak).map(h=>h.hour));
  const icons=slots.map(h=>weather(h.code));
  const sky=['t','n','r'].find(c=>icons.includes(c)) || (icons.every(c=>c==='-')?'-':icons.filter(c=>c==='s').length>icons.filter(c=>c==='c').length?'s':'c');
  return {hot,labels,cold,slots,values,levels,peak,span,icons,sky};
}
const messages={
 ko:[
 '작업시간 최고 체감온도','일 최저기온','체감온도','기온','최저 체감','최고 기온','최대 풍속','최고 습도',
 '현장 예보','특보 확인 필요','작업·휴식 기준','작업 전 현장 체감온도를 확인하세요','작업 전 현장 기온을 확인하세요',
 '옥외작업','옥내작업','작업 중지','전면 작업 중지','시간당 강제휴식','10분 이상','15분','보온조치 후 작업 가능','시간당 15분 휴식',
 '강제휴식이 필요할 수 있어요','옥외작업이 중지될 수 있어요','모든 작업이 중지될 수 있어요','작업 중지 기준에 이르는 시간 없음','예보 자료 확인 필요',
 '시간별 체감온도','시간별 기온','눈','비','뇌우','흐림','맑음','예보는 참고자료이며, 시간대별로 달라질 수 있습니다.',
 '옥내·옥외 시간당 10분 이상 강제휴식','옥외작업 중지 · 옥내 시간당 15분 강제휴식','옥내·옥외 전면 작업 중지',
 '한파주의보','한파경보','두 특보 모두','한파특보 발효 여부를 확인하세요','기온이 낮은 시간대','시간별 날씨 미제공','예보','시',
 '강제휴식 기준에 이르는 시간 없음','체감 31°C부터 아래 기준 적용','특보에 따라 달라지는 작업 기준','특보 확인 후 적용','이상','이하','미만','강풍 시 자재 고정 상태를 확인하세요','시안','기온 기준','예상','기상청','체감','혼합 예보'
 ],
 zh:[
 '作业时段最高体感温度','全天最低气温','体感温度','气温','最低体感','最高气温','最大风速','最高湿度',
 '工地预报','请核实预警','作业与休息规定','作业前确认现场体感温度','作业前确认现场气温',
 '室外作业','室内作业','停止作业','全面停工','每小时强制休息','至少10分钟','15分钟','保暖后方可作业','每小时休息15分钟',
 '可能需要强制休息','可能暂停室外作业','可能全面停工','未预测到停工温度','请核实预报数据',
 '逐小时体感温度','逐小时气温','雪','雨','雷暴','阴','晴','预报仅供参考，可能随时段变化。',
 '室内外每小时强制休息至少10分钟','室外停工 · 室内每小时强制休息15分钟','室内外全面停工',
 '寒潮注意报','寒潮警报','两种预警','请确认寒潮预警是否生效','低温时段','暂无逐小时天气','预报','时',
 '预报未达到强制休息标准','体感31°C起适用以下规定','按预警等级执行','确认预警后执行','及以上','及以下','以下（不含）','大风时检查材料固定情况','示例','气温','预计','气象厅','体感','天气变化'
 ],
 ru:[
 'Пик ощущаемой температуры','Минимум за сутки','Ощущается','Воздух','Мин. по ощущениям','Макс. температура','Макс. ветер','Макс. влажность',
 'Прогноз','Уточните сводку','Работа и отдых','Уточните ощущаемую температуру на месте','Проверьте температуру воздуха',
 'На улице','Внутри','Стоп','Полная остановка','Перерыв каждый час','от 10 мин','15 мин','После утепления','15 мин отдыха в час',
 'Возможен обязательный перерыв','Возможна остановка на улице','Возможна полная остановка','Порог остановки не прогнозируется','Уточните прогноз',
 'По ощущениям','Температура воздуха','Снег','Дождь','Гроза','Облачно','Ясно','Прогноз ориентировочный и может меняться в течение дня.',
 'Везде минимум 10 мин обязательного отдыха в час','На улице стоп · внутри обязательный отдых 15 мин в час','Все работы остановить',
 'Холод I','Холод II','Оба уровня','Уточните уровень предупреждения о холоде','Часы холода','Нет погодных данных','Прогноз',' ч',
 'Порог перерыва не прогнозируется','Правила от 31°C по ощущениям','Правила зависят от предупреждения','Сверьте предупреждение','и выше','и ниже','не включая','При ветре проверьте крепления','Пример','Воздух','Прогноз','KMA','Ощущается','Переменно'
 ],
 my:[
 'အမြင့်ဆုံး ခံစားရအပူချိန်','တစ်နေ့တာ အနိမ့်ဆုံးအပူချိန်','ခံစားရအပူချိန်','လေအပူချိန်','အနိမ့်ဆုံး ခံစားရမှု','အမြင့်ဆုံးအပူချိန်','အမြင့်ဆုံးလေတိုက်နှုန်း','အမြင့်ဆုံးစိုထိုင်းဆ',
 'ခန့်မှန်းချက်','သတိပေးချက်စစ်ပါ','အလုပ်နှင့်နားချိန်','လုပ်ငန်းခွင် ခံစားရအပူချိန်ကို စစ်ပါ','လုပ်ငန်းခွင် အပူချိန်ကို စစ်ပါ',
 'အပြင်','အတွင်း','အလုပ်ရပ်ပါ','အားလုံးရပ်ပါ','တစ်နာရီတိုင်း နားရန်','အနည်းဆုံး ၁၀ မိနစ်','၁၅ မိနစ်','နွေးထွေးအောင်လုပ်ပြီးမှ အလုပ်လုပ်ပါ','တစ်နာရီလျှင် ၁၅ မိနစ်နားပါ',
 'နားရန်လိုနိုင်သည်','ပြင်ပအလုပ်ရပ်နိုင်သည်','အလုပ်အားလုံးရပ်နိုင်သည်','ရပ်ရန်အဆင့် မရောက်ပါ','ခန့်မှန်းချက်စစ်ပါ',
 'နာရီအလိုက် ခံစားရအပူချိန်','နာရီအလိုက် အပူချိန်','နှင်း','မိုး','မိုးကြိုး','တိမ်ထူ','နေသာ','ခန့်မှန်းချက်သည် ကိုးကားရန်သာဖြစ်ပြီး အချိန်အလိုက် ပြောင်းနိုင်သည်။',
 'အတွင်းအပြင် တစ်နာရီတိုင်း အနည်းဆုံး ၁၀ မိနစ်နားပါ','အပြင်ရပ်ပါ · အတွင်း တစ်နာရီလျှင် ၁၅ မိနစ်နားပါ','အတွင်းအပြင် အားလုံးရပ်ပါ',
 'အအေးသတိပေးချက်','အအေးသတိပေးအဆင့်မြင့်','နှစ်မျိုးလုံး','အအေးသတိပေးချက်စစ်ပါ','အေးသောအချိန်','မိုးလေဝသဒေတာမရှိ','ခန့်မှန်းချက်',' နာရီ',
 'နားရန်အဆင့် မရောက်ပါ','ခံစားရအပူချိန် 31°C မှစတင်သည်','သတိပေးချက်အလိုက် လိုက်နာပါ','သတိပေးချက်စစ်ပါ','နှင့်အထက်','နှင့်အောက်','အောက်','လေပြင်းချိန် ချည်နှောင်မှုစစ်ပါ','နမူနာ','လေအပူချိန်','ခန့်မှန်း','KMA','ခံစားရမှု','အပြောင်းအလဲ'
 ]
};

// SVG image viewers can substitute a wider font than the browser canvas.
const tipWidth=644;
function tipEm(text){
 return Array.from(text).reduce((sum,c)=>sum+(/\s/u.test(c)?.42:/[a-z0-9.,]/i.test(c)?.78:1.06),0);
}
export function tipLayout(text,lang,step,measure){
 const width=v=>Math.max(tipEm(v),measure(v,25,650)*1.06/25);
 const units=width(text);
 if(units*25<=tipWidth)return {lines:[text],size:25};
 const parts=Array.from(new Intl.Segmenter(lang,{granularity:'word'}).segment(text));
 const breaks=parts.filter(({index})=>index>0 && !/^[.,!?。，။]/u.test(text.slice(index)) &&
   (lang==='zh'||lang==='my'||/\s/u.test(text[index-1])));
 let split=null,best=Infinity;
 for(const {index} of breaks){
   const left=text.slice(0,index).trim(),right=text.slice(index).trim();
   if(!left||!right)continue;
   const score=Math.max(tipEm(left),tipEm(right));
   if(score<best){best=score;split=[left,right];}
 }
 const lines=split||[text];
 const maxSize=step===70?21:23;
 return {lines,size:Math.min(maxSize,tipWidth/Math.max(...lines.map(width)))};
}

export function drawSitePoster(m,site,l,options,notice,dateLabel){
 const ad=options.advisory;
 const {hot,labels,cold,slots,values,levels,peak,span,icons,sky}=sitePlan(m,ad);
 const w=messages[l.lang], ko=l.lang==='ko',ink='#102641',blue='#1057BC',gray='#475F76',white='white';
 const warn=labels.some(x=>x.endsWith('경보')),accent=hot?'#B73A12':blue,dark=hot?'#62291C':'#103660';
 const flag=warn?'#8C3140':labels.length?'#F4CC70':'#E9F0F7',fc=warn?white:ink;
 const fmt=(v,u='°C')=>finite(v)?String(v).replace('-','−')+u:'—';
 const period=span?span+w[45]+'  ':'';
 const precip=['r','n','t'].filter(k=>icons.includes(k));
 const weatherText=k=>w[{n:29,r:30,t:31,c:32,s:33,'-':43}[k]];
 const caption=precip.length?precip.map(k=>ranges(slots.filter((_,i)=>icons[i]===k).map(h=>h.hour))+w[45]+' '+weatherText(k)).join(' · '):
   icons.every(k=>k===sky)?weatherText(sky):w[59];
 const wind=labels.some(x=>/^(강풍|태풍)/.test(x));
 const advisoryText=labels.length?labels.map(x=>ko?x:({'한파주의보':w[38],'한파경보':w[39],'폭염주의보':{zh:'高温注意报',ru:'Жара I',my:'အပူသတိပေးချက်'}[l.lang],'폭염경보':{zh:'高温警报',ru:'Жара II',my:'အပူသတိပေးအဆင့်မြင့်'}[l.lang]})[x]||x).join(' · '):notice.note?w[9]:w[8];
 // Show a stop instruction only for the work area and hours that qualify.
 const showStops=peak>=2 && (hot || cold!==0);
 const indoorStop=showStops && peak===3;
 const uncertain=levels.includes(-2);
 const missing=values.some(v=>!finite(v));
 const forecast=peak?period+(!hot&&!cold?w[42]:w[21+peak]):
   uncertain?w[49]:missing?w[26]:wind?notice.tip||w[53]:caption;
 const extra=[notice.note,wind&&peak?w[53]:'',missing&&peak?w[26]:'',
   uncertain?(ko?'34°C 초과 35°C 미만은 관리자에게 기준 확인':w[26]):''].filter(Boolean).join(' · ');
 const measure=options.measureText||((v,size)=>Array.from(v).reduce((a,c)=>a+(c.charCodeAt(0)<256?.61:1),0)*size);
 const font=ko?"Pretendard, 'Noto Sans CJK KR', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif":"'"+l.font+"', sans-serif";
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="1782" viewBox="0 0 840 1188" lang="'+l.lang+'" font-family="'+font+'"><style>'+(options.fontCss||'')+'</style><title>'+escapeXml(site.name+' · '+dateLabel+' · '+forecast)+'</title>';
 const my=l.lang==='my';
 const t=(x,y,z,str,c=ink,weight=600,anchor='start',width=760)=>{
   const v=String(str),size=Math.min(z,z*width/Math.max(1,measure(v,z,weight)));
   s+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+c+'">'+escapeXml(v)+'</text>';
 };
const rect=(x,y,w,h,c,r=0)=>s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>'
const p=(d,c,w=2,f='none',ext='')=>s+='<path d="'+d+'" fill="'+f+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" '+ext+'/>'
const dot=(x,y,r,c)=>s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const line=(x,y,X,Y,c='#CAD6E4',w=1)=>p('M'+x+' '+y+'L'+X+' '+Y,c,w)
 rect(0,0,840,1188,white)
 rect(0,0,840,376,hot&&sky==='s'?'#FFF1DA':'#E3F2FF')
 t(42,45,22,site.name||l.site,dark,750,'start',425);t(798,44,19,(ad?.example?w[54]+' · ':'')+dateLabel,dark,650,'end',310)
 line(42,66,798,66,hot?'#E9CAB0':'#ABC9E6')
 const sun=hot?'#FF733B':'#FFBF5D'
function cloud(x,y,k,c){s+='<g transform="translate('+x+' '+y+') scale('+k+')">';p('M-15 6 A8 8 0 1 1 -13 -10 A12 12 0 0 1 10 -10 A8.5 8.5 0 1 1 15 6 Z','none',0,c);s+='</g>'}
function flake(x,y,r,c){for(let i=0;i<3;i++){let u=r*Math.cos(i*Math.PI/3),v=r*Math.sin(i*Math.PI/3);line(x-u,y-v,x+u,y+v,c,2)}}
function icon2(x,y,f){
 if(f==='-')return t(x,y+5,18,'—',gray,500,'middle');if(f==='t'){cloud(x,y-3,.77,ink);return p('M'+x+' '+(y+2)+'l-6 8h7l-3 8 10 -11h-7l3 -5Z','none',0,'#B15300')}if(f==='s'){dot(x,y,9,'#FFAC15');for(let i=0;i<8;i++){let u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4);line(x+u*12,y+v*12,x+u*16,y+v*16,'#E58D00',2.5)}}
 else {cloud(x,y+(f==='c'?5:-2),.77,f==='c'?'#869AAF':'#46658B')
 for(let dx of [-10,0,10])if(f==='r')line(x+dx+2,y+7,x+dx-1,y+15,'#0078E5',3);else if(f==='n')flake(x+dx,y+11,4,blue)}
}
if(sky!=='-'&&sky!=='s'){cloud(570,130,2.1,white);cloud(756,147,4.15,'#B1C5D9');cloud(667,147,2.75,'#8EAAC3');cloud(813,173,2.4,'#829EB8')}else if(sky==='s')
 for(let [r,c] of [[114,hot?'#FFE1AD':'#F5F7F3'],[93,hot?'#FFCB83':'#FFE2AC'],[72,sun]])dot(664,203,r,c)
 let a=hot&&sky!=='s'?['#ABC6CF','#739CAC','#416F82','#184456']:hot?['#FFB167','#EC7640','#9F3C26','#733024']:['#9DC7EA','#568CC4','#265892','#133D6C']
 p('M280 353L444 258L488 265L569 195L661 278L736 207L840 250V387H280Z','none',0,a[0])
 if(!hot)p('M522 236L569 195L619 240L583 223L574 233L557 217Z M695 246L736 207L801 234L745 224L731 233L722 226Z','none',0,'#FAFDFF')
 p('M160 374L417 305L462 312L543 279L595 295L720 242L778 267L840 244V398H160Z','none',0,a[1])
 // A construction skyline
 s+='<g transform="translate(535 137)">'
 const z=a[3]
 for(let x=0;x<2;x++)line(10*x,0,10*x,164,z,3)
 for(let i=0;i<10;i++)p('M0 '+i*16+'l10 8 -10 8',z,1.6)
 p('M-45 27H142L132 19H-45Z M-42 19L5 -6L91 19 M115 27V62L119 66L115 70',z,2)
 for(let x=-43;x<130;x+=16)p('M'+x+' 26l8 -7 8 7',z,1.5)
 rect(-44,28,23,14,z);rect(9,28,17,14,z);s+='</g>'
 for(let [x,y,w] of [[434,304,44],[484,267,51],[542,288,39],[650,310,44],[700,245,48],[756,214,54],[812,260,37]]){
 rect(x,y,w,370-y,a[2]);rect(x+5,y-6,w*.5,6,a[2]);rect(x+w*.72,y,w*.28,370-y,a[3])
 for(let j=y+8;j<350;j+=14)for(let i=x+5;i<x+w*.64;i+=11)rect(i,j,5,7,(j+i)%3? a[1]:'#FFE6AC')
 }
 p('M0 345Q160 310 370 345T840 325V407H0Z','none',0,a[3])
 for(let i=0;i<10;i++){let x=565+i*18,y=324+Math.sin(i*5)*13
 if(hot){dot(x,y,13,a[3]);line(x,y,x,365,a[3],5)}else p('M'+x+' '+(y-28)+'l-12 32h6l-12 22h36l-12 -22h6Z','none',0,a[3])}
if(precip.length)for(let j=0;j<46;j++){let x=445+j*113%390,y=182+j*67%153;if(sky!=='n')line(x,y,x-6,y+13,j%2?'#80CAFF':'#379BDE',2.5);else if(j%5===0)flake(x,y,6,white);else dot(x,y,2+j%3,white)}
 t(43,119,30,w[hot?0:1],accent,800,'start',405)
 t(30,254,144,fmt(hot?m.maxFeel:m.dayLow),dark,850,'start',413);
 t(45,301,22,(hot?'06~19':'00~24')+w[45]+' '+w[hot?2:3]+' '+w[44],dark,600,'start',365);
 rect(0,370,840,39,a[3]);
 const humidity=slots.map(h=>h.humidity).filter(finite);
 const metrics=hot?[[5,fmt(m.high)],[6,fmt(m.maxWind,' m/s')],[7,fmt(humidity.length?Math.max(...humidity):null,'%')]]:
 [[4,fmt(m.minFeel)],[6,fmt(m.maxWind,' m/s')],[5,fmt(m.high)]];
 metrics.forEach(([key,v],i)=>t(145+i*275,387,23,w[key]+'   '+v,white,700,'middle',247));
 rect(0,409,840,88,flag);
 if(labels.length||notice.note){
 p('M39 472L63 429L87 472Z',fc,4);line(63,444,63,455,fc,4);dot(63,463,2.5,fc);
 }else{dot(63,453,19,ink);t(63,462,25,'i',white,800,'middle')}
 t(106,labels.length?(my?447:453):465,35,advisoryText,fc,850,'start',218);
 if(labels.length)t(106,my?482:480,16,notice.time,fc,600,'start',215);
 t(797,463,26,forecast,fc,750,'end',455);
 if(!showStops){
   const rest=hot&&peak===1;
   const summary=rest?w[13]+' · '+w[14]+'   '+w[17]+' '+w[18]:
     cold===1?w[14]+' · '+w[20]+' / '+w[21]:
     !hot&&peak?w[41]:w[hot?11:12];
   const accentColor=hot?'#98400A':blue;
   t(42,544,29,checklistTitles[l.lang],ink,800,'start',295);
   t(798,543,21,summary,rest||cold===1?accentColor:gray,700,'end',440);
   // Snow days prioritise icy paths, dry gloves and a warm break.
   const today=!hot&&icons.includes('n')?
     [TIPS.winter[0][2],TIPS.winter[0][0],TIPS.winter[0][1]]:m.tips;
   const tips=ko&&!hot&&icons.includes('n')?[
     '그늘진 통로와 계단의 살얼음을 확인하세요.',
     '젖은 장갑은 마른 장갑으로 갈아 끼우세요.',
     '따뜻한 물과 몸을 녹일 휴게실을 확인하세요.'
   ]:localizeAdvice(today,l.lang);
   const step=extra?70:82;
   tips.slice(0,3).forEach((tip,i)=>{
     const y=560+step*i;
     rect(42,y,756,step-7,i%2?'#F6F8FA':hot?'#FFF6E9':'#EFF6FC',10);
     const mid=y+(step-7)/2;
     dot(80,mid,20,accentColor);
     t(80,mid+8,23,i+1,white,800,'middle');
     let {lines,size}=tipLayout(tip,l.lang,step,measure);
     if(my)size=Math.min(size,extra?15.5:18.5);
     lines.forEach((line,n)=>{
       const baseline=mid+size*(my ? .25 : .33)+(n-(lines.length-1)/2)*size*(my?1.87:1.32);
       t(119,baseline,size,line,ink,650,'start',tipWidth);
     });
   });
   if(extra)t(43,800,20,extra,gray,650,'start',752);
 }else{
   t(42,546,26,w[10],ink,800,'start',285);
   t(797,545,21,w[hot?11:12],gray,600,'end',447);
   const red='#8A2838';
   const above=n=>n+'°C '+w[50], below=n=>'−'+n+'°C '+w[51];
   const mid=ko?'35°C 이상 38°C 미만':'35°C ≤ T < 38°C';
   const low='31~34°C';
   const focus=peak;
   // Leave space for up to four heat rules and an additional weather notice.
   const compact=hot || !!extra;
   const rowHeight=compact?66:84;
   for(let j=0;j<2;j++){
     const y=566+j*(rowHeight+(compact?10:12));
     const stop=!j||indoorStop;
     const label=hot?(focus===3?above(38):j?mid:above(35)):
       !j?below(12):indoorStop?below(15):cold===1?w[20]:w[3];
     const action=hot?(focus===3?w[16]:w[15]):w[15];
     rect(42,y,756,rowHeight,stop?'#F9EDEE':'#F9F3E7',10);
     rect(42,y,145,rowHeight,ink,10);
     t(114,y+rowHeight/2+10,27,w[13+j],white,750,'middle',129);
     t(209,y+rowHeight/2+9,27,label,ink,700,'start',stop?308:306);
     if(stop){
       const x=hot&&focus===3?557:604;
       s+='<g transform="translate('+x+' '+(y+rowHeight/2)+')">';
       p('M-7 -17H7L17 -7V7L7 17H-7L-17 7V-7Z',red,0,red);line(-8,0,8,0,white,4);s+='</g>';
       t(775,y+rowHeight/2+12,33,action,red,850,'end',775-x-28);
     }else if(hot){
       t(675,y+23,my?15:18,w[17],gray,650,'middle',211);
       t(675,y+53,my?19:26,w[19],'#923D0C',850,'middle',215);
     }else if(cold===1)t(775,y+rowHeight/2+11,29,w[21],blue,800,'end',220);
     else t(775,y+rowHeight/2+11,24,missing?w[26]:w[12],gray,700,'end',385);
   }
   const outdoor=ranges(slots.filter((_,i)=>levels[i]>=2).map(h=>h.hour));
   const all=ranges(slots.filter((_,i)=>levels[i]===3).map(h=>h.hour));
   const expected=(label,time,action)=>label+' · '+time+w[45]+' '+action+' '+w[56];
   const notes=[expected(w[13],outdoor,w[15])];
   if(all)notes.push(expected(w[14],all,w[15]));
   if(hot&&levels.includes(1))notes.push(low+'   '+w[35]);
   if(hot&&indoorStop&&levels.includes(2))notes.push(mid+'   '+w[36]);
   if(extra)notes.push(extra);
   const spacing=compact?(notes.length>4?22:27):(my?34:30);
   const noteSize=compact?(notes.length>4?(my?12:16):(my?15:18)):(my?19:21);
   const first=compact?728:(my?770:778);
   notes.forEach((v,i)=>t(43,first+i*spacing,noteSize,v,gray,650,'start',752));
 }
 line(42,824,798,824,ink,2);
 t(42,870,28,w[hot?27:28],ink,800,'start',335);
 t(798,868,24,forecast===caption?'06~19'+w[45]:caption,precip.length?blue:accent,750,'end',410);
 const valid=values.filter(finite),lo=Math.min(...valid),hi=Math.max(...valid);
 const X=i=>65+i*54.6,Y=v=>hi===lo?954:988-(v-lo)/(hi-lo)*69;
 levels.forEach((n,i)=>{if(n>0)rect(X(i)-27,886,54.7,119,n===3?'#F5DDDD':hot?n===2?'#FAEAD6':'#FBF5E5':'#E1ECFF')});
 for(let y of [923,960,998])line(40,y,800,y,'#D4DFE9');
 values.forEach((v,i)=>{
   if(finite(v)){
     if(finite(values[i-1]))line(X(i-1),Y(values[i-1]),X(i),Y(v),accent,3.6);
     dot(X(i),Y(v),5,accent);
   }
   t(X(i),finite(v)?Y(v)-13:950,21,fmt(v,'°'),dark,750,'middle',46);
   icon2(X(i),1034,icons[i]);
   t(X(i),1083,my?16:19,(i+6)+w[45],ink,650,'middle',51);
 });
 rect(40,1107,760,60,'#EDF2F6',9);
 dot(75,1137,15,ink);t(75,1145,22,'i',white,800,'middle');
 t(105,1145,23,w[34],ink,650,'start',670);
 return s+'</svg>';
}
