import {forecast} from './forecast-data.mjs'
const root='https://api.gios.gov.pl/pjp-api/v1/rest/'
const community='https://data.sensor.community/airrohr/v1/filter/area=54.35,18.52,10'
const valid=x=>Number.isFinite(x)&&x>=0
const time=(s,zone='+01:00')=>Date.parse(s.replace(' ','T')+zone)
function official(data){
 return data['Lista danych pomiarowych'].filter(r=>valid(r.Wartość)).map(r=>[time(r.Data),r.Wartość]).filter(r=>valid(r[0])).sort((a,b)=>b[0]-a[0])
}
function nearby(data){
 const rows={}
 for(const r of data){
  const id=r.sensor.id
  if(![78386,57023,38645].includes(id))continue
  const get=k=>Number(r.sensordatavalues.find(v=>v.value_type===k)?.value||NaN)
  const values=[time(r.timestamp,'Z'),get('P2'),get('P1')]
  if(values.every(valid)&&values[0]>(rows[id]?.[0]||0))rows[id]=values
 }
 return rows
}
function category(data){
 const a=data.AqIndex
 const date=Object.keys(a).find(k=>k.startsWith('Data danych źródłowych'))
 const level=a['Wartość indeksu']
 return valid(level)&&level<=5?[time(a[date]),level]:null
}
function windReading({current,current_units}){
 const {time,wind_speed_10m:speed,wind_direction_10m:from}=current
 if(![time,speed,from].every(valid)||from>360||current_units.wind_speed_10m!=='km/h'||current_units.wind_direction_10m!=='°')return null
 return [time*1000,speed,from]
}
async function readings(){
 const result={}
 await Promise.all([
 ['fine',root+'data/getData/31797',official],
 ['dust',root+'data/getData/31623',official],
 ['index',root+'aqindex/getIndex/20347',category],
 ['local',community,nearby],
 ['wind','https://api.open-meteo.com/v1/forecast?latitude=54.33&longitude=18.54&current=wind_speed_10m,wind_direction_10m&timeformat=unixtime',windReading]
 ].map(async ([key,url,parse])=>{
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(30000)})
   if(response.ok)result[key]=parse(await response.json())
  }catch{ /* Partial responses preserve the other stations. */ }
 }))
 return result
}
import {writeFile} from 'node:fs/promises'
const [result,prediction]=await Promise.all([readings(),forecast().catch(()=>null)])
if(prediction)result.forecast=prediction
console.log('Sources',Object.keys(result),'Community sensors',Object.keys(result.local||{}))
if(!result.fine?.length&&!result.dust?.length&&!Object.keys(result.local||{}).length)throw Error('Missing measurements')
await writeFile('public/data.json',JSON.stringify(result))
