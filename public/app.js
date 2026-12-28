const el=id=>document.getElementById(id)
const labels=['Bardzo dobry','Dobry','Umiarkowany','Dostateczny','Zły','Bardzo zły']
const colors=['#aff6c7','#dbf697','#ffe476','#ffbe82','#ff9797','#e7abff']
const stations={78386:'1,2',57023:'1,9',38645:'2,7'}
let state={}
try{state=JSON.parse(localStorage.getItem('air-staging-v1'))||{}}catch{}
const format=n=>Number.isFinite(n)?n.toLocaleString('pl-PL',{maximumFractionDigits:1}):'—'
const stale=(t,m)=>!t||Date.now()-t>m*60000
const stamp=(t,m=120)=>t?new Date(t).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+(stale(t,m)?' · archiwum':''):'Brak pomiaru'
function merge(next){
 if(next.forecast?.[0]>=(state.forecast?.[0]||0))state.forecast=next.forecast
 let count=0
 for(const key of ['fine','dust','index','wind',...Object.keys(stations)]){
  const value=next.local?.[key]||next[key]
  const date=v=>Array.isArray(v?.[0])?v[0][0]:v?.[0]
  if(date(value)&&date(value)>=(date(state[key])||0)){state[key]=value;count++}
 }
 try{localStorage.setItem('air-staging-v1',JSON.stringify(state))}catch{}
 return count
}
let refreshMap
try{refreshMap=initMap()}catch{el('mapNote').textContent='Nie udało się uruchomić mapy. Odśwież stronę.';refreshMap=windLayer(null)}
function draw(){
 showAdvice()
 showForecast()
 refreshMap?.()
 const expanded=el("history").querySelector("details")?.open
 const [t,level]=state.index||[]
 const card=(key,label)=>'<div>'+label+'<b>'+format(state[key]?.[0]?.[1])+'</b><small>'+stamp(state[key]?.[0]?.[0])+'</small></div>'
 const rows=Object.entries(stations).sort((a,b)=>a[1].localeCompare(b[1])).map(([id,km])=>{
 const [date,fine,dust]=state[id]||[]
 return '<tr><td>#'+id+' · '+km+' km<small>'+stamp(date,20)+'</small></td><td>'+format(fine)+'</td><td>'+format(dust)+'</td></tr>'
 }).join('')
 const history=(state.fine||[]).slice(0,12).reverse()
 const max=Math.max(1,...history.map(r=>r[1]))
 el('panel').innerHTML='<article><svg viewBox="0 0 300 180" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<path d="M0 '+(50+i*7)+' Q100 '+(145+i*5)+' 180 '+(58+i*6)+' T350 '+(52+i*7)+'" fill="none" stroke="#90eed1"/>').join('')+'</svg><small>INDEKS GIOŚ · '+stamp(t)+'</small><strong style="color:'+(stale(t,120)?'white':colors[level])+'">'+(stale(t,120)?'Brak bieżącego indeksu':labels[level])+'</strong><div>Lawendowe Wzgórze · 3,25 km</div><main>'+card('fine','PM2,5 · µg/m³')+card('dust','PM10 · µg/m³')+'</main></article>'+
 '<section><h2>Czujniki w okolicy</h2><p>Sensor.Community · chwilowe, µg/m³</p><table><thead><tr><th>Czujnik</th><th>PM2,5</th><th>PM10</th></tr></thead><tbody>'+rows+'</tbody></table></section>'
 el('history').innerHTML=
 (history.length?'<section><h2>PM2,5 · ostatnie pomiary GIOŚ</h2><small>Lawendowe Wzgórze · średnie godzinowe · µg/m³</small><div id="chart">'+history.map(([date,n])=>'<i title="'+stamp(date)+' · '+format(n)+'" style="height:'+Math.max(2,n/max*100)+'%"></i>').join('')+'</div><div class="row"><small>'+stamp(history[0][0]).split(' ·')[0]+'</small><small>'+stamp(history.at(-1)[0]).split(' ·')[0]+'</small></div><details><summary>Wartości pomiarów</summary>'+history.map(([d,n])=>'<div>'+stamp(d)+' — '+format(n)+'</div>').join('')+'</details></section>':'')
 if(expanded)el('history').querySelector('details').open=true
}
 
async function refresh(){
 if(el('refresh').disabled)return
 el('refresh').disabled=true
 el('status').textContent='Aktualizuję · widoczne są zapisane odczyty'
 let count=0
 try{const response=await fetch( './data.json',{cache:'no-store',signal:AbortSignal.timeout(19000)})
 if(response.ok)count=merge(await response.json())}catch{}
 draw()
 el('status').textContent=(count===7?'Pobrano dane · ':count?'Niepełne dane · ':Object.keys(state).length?'Tylko dane zapisane · ':'Brak danych · ')+ 'sprawdzono '+new Date().toLocaleTimeString('pl-PL')+' · co 10 min'
 el('refresh').disabled=false
}
el('refresh').onclick=refresh
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 el('install').hidden=false
 el('install').onclick=()=>{event.prompt();el('install').hidden=true}
})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{el('install').hidden=true})
draw()
if(['#stations','#forecast'].includes(location.hash))el(location.hash.slice(1)).scrollIntoView()
refresh()
setInterval(refresh,600000)
setInterval(draw,60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();refresh()}})
window.addEventListener('online',refresh)
