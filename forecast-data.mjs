const location='latitude=54.35&longitude=18.53'
const period='forecast_days=3&timeformat=unixtime'
async function hourly(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(16000)})
 if(!response.ok)throw Error('Forecast HTTP '+response.status)
 return (await response.json()).hourly
}
export function combine(air,weather,now){
 const rows=[]
 for(const [i,t] of air.time.entries()){
  const j=weather.time.indexOf(t)
  const row=[t*1000,air.european_aqi[i],air.pm2_5[i],air.pm10[i],weather.precipitation_probability[j],weather.wind_speed_10m[j],weather.wind_direction_10m[j],weather.temperature_2m[j]]
  if(j<0||!row.every(Number.isFinite)||row[0]<=now||row[0]>now+48*3600000)continue
  if(row.slice(1,7).some(n=>n<0)||row[4]>100||row[6]>360)continue
  rows.push(row)
 }
 return rows.length?[now,rows]:null
}
export async function forecast(){
 const [air,weather]=await Promise.all([
  hourly('https://air-quality-api.open-meteo.com/v1/air-quality?'+location+'&hourly=european_aqi,pm2_5,pm10&'+period),
  hourly('https://api.open-meteo.com/v1/forecast?'+location+'&hourly=precipitation_probability,wind_speed_10m,wind_direction_10m,temperature_2m&'+period)
 ])
 return combine(air,weather,Date.now())
}
