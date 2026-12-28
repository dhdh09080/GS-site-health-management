import {createClient} from 'npm:@supabase/supabase-js@2.49.8';
import {buildHealthPosterSvg,kstDate} from '../../../src/lib/weather-poster.js';
import {siteAdvisory} from '../../../src/lib/poster-advisories.js';

const db=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
async function read(task){
  const {data,error}=await task;
  if(error) throw Error('archive operation failed');
  return data;
}
async function weather(site,action){
  const {address,latitude,longitude}=site;
  const result=await read(db.functions.invoke('site-weather',{body:{action,address,latitude,longitude},signal:AbortSignal.timeout(18500)}));
  if(!result?.result) throw Error('missing weather');
  return result.result;
}
Deno.serve(async req=>{
  const token=req.headers.get('x-archive-token');
  if(req.method!=='POST'||token?.length!==72||!await read(db.rpc('weather_archive_auth',{token}))) return new Response(null,{status:403});
  const {slot}=await req.json(), day=kstDate();
  if(!['forecast','am','pm'].includes(slot))return new Response(null,{status:400});
  const sites=await read(db.from('workspaces').select('id,name,address,latitude,longitude').eq('status','active').not('latitude','is',null).not('longitude','is',null));
  const existing=await read(db.from('weather_archive').select('workspace_id').eq('day',day).eq('slot',slot));
  const missing=sites.filter(s=>s.latitude&&s.longitude&&s.address&&!existing.some(r=>r.workspace_id===s.id));
  const results=await Promise.allSettled(missing.map(async site=>{
    const payload={id:site.id,name:site.name,address:site.address};
    if(slot==='forecast'){
      const [fc,report]=await Promise.all([weather(site,'forecast'),weather(site,'advisories').catch(()=>null)]);
      if(fc.date!==day||!fc.hours?.length)throw Error('wrong forecast day');
      payload.fc={date:day,week:(fc.week||[]).filter(d=>d.date===day),hours:fc.hours,source:fc.source,advisory:siteAdvisory(report,site.address)};
      payload.svg=buildHealthPosterSvg(payload.fc,site,'auto','ko',{advisory:payload.fc.advisory});
    }else{
      const obs=await weather(site,'observations');
      if(!obs.grid&&!obs.observations?.length)throw Error('no observation');
      payload.obs=obs;
    }
    if(day!==kstDate())throw Error('day changed');
    await read(db.from('weather_archive').insert({workspace_id:site.id,day,slot,payload}));
  }));
  const failed=results.filter(r=>r.status==='rejected').length;
  return Response.json({saved:results.length-failed,failed},{status:failed?503:200});
});
