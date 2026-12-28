const points=[
 {id:78386,coords:[54.339556,18.540713]},
 {id:57023,coords:[54.346,18.562]},
 {id:38645,coords:[54.361679,18.567631]},
 {id:20347,coords:[54.328833,18.568819],official:true}
]
const stationName=p=>p.official?'GIOŚ · Lawendowe Wzgórze':'Sensor.Community #'+p.id
function valuesFor(p,data){
 const [date,fine,dust]=data[p.id]||[]
 return p.official?[data.fine?.[0]||[],data.dust?.[0]||[]]:[[date,fine],[date,dust]]
}
// Simplified dust bands, independent of the official multi-pollutant station index.
const dustBands=[
 ['Mało','mało pyłu','#08654e','white'],
 ['Średnio','średnia ilość pyłu','#bde3a1','#153c32'],
 ['Dużo','dużo pyłu','#ffcc72','#512903'],
 ['Bardzo dużo','bardzo dużo pyłu','#982039','white']
]
function dustBand(metric,value,expired){
 if(!Number.isFinite(value)||value<0)return ['Brak','brak pomiaru','#52606b','white']
 if(expired)return ['Stary','odczyt jest nieaktualny','#52606b','white']
 const limits=Number(metric)===0?[13,35,55]:[20,50,80]
 return dustBands[limits.filter(limit=>value>limit).length]
}
const places=['Na południe od osiedla','Na wschód od osiedla','Na północny wschód od osiedla','Lawendowe Wzgórze']
function describe(point,data,metric){
 const [date,n]=valuesFor(point,data)[metric]
 return dustBand(metric,n,stale(date,point.official?120:20))
}
function initMap(){
 const area=el('map')
 const metric=el('metric')
 const details=el('selected')
 let selected=points[0]
 const pins=[]
 function display(){
  updateWind()
  const name=metric.value==='0'?'drobny pył PM2,5':'pył PM10'
  el('dustHint').textContent=metric.value==='0'?'PM2,5 to drobne cząstki pyłu.':'PM10 obejmuje drobne i większe cząstki pyłu.'
  const nearest=describe(points[0],state,metric.value)
  el('summary').textContent='Najbliższy czujnik (1,2 km) · '+nearest[1]+'.'
  el('summary').style.borderColor=nearest[2]
  for(const {point,button} of pins){
   const [date]=valuesFor(point,state)[metric.value]
   const old=stale(date,point.official?120:20)
   const [label,phrase,bg,ink]=describe(point,state,metric.value)
   button.textContent=label
   button.style.backgroundColor=bg
   button.style.color=ink
   button.classList.toggle('old',old)
   button.setAttribute('aria-pressed',String(selected===point))
   button.setAttribute('aria-label',places[points.indexOf(point)]+' · '+name+' · '+phrase+' · '+stamp(date,point.official?120:20))
  }
  const km=selected.official?'3,25':stations[selected.id]
  const rows=valuesFor(selected,state).map(([time,n],i)=>
   '<div><b>'+(i?'PM10':'PM2,5')+' · '+describe(selected,state,i)[0]+'</b><br>'+(Number.isFinite(n)?format(n)+' µg/m³':'—')+'<br><small>'+stamp(time,selected.official?120:20)+'</small></div>').join('')
  details.innerHTML='<b>'+places[points.indexOf(selected)]+'</b><br><small>'+stationName(selected)+' · '+km+' km · '+(selected.official?'średnie godzinowe':'pomiar chwilowy')+'</small><div class="readings">'+rows+'</div>'
 }
 const map=window.L?L.map(area,{scrollWheelZoom:false,zoomSnap:0.25,attributionControl:true}):null
 const fit=()=>map?.fitBounds([plant,estate,...points.map(p=>p.coords)],{padding:[54,56]})
 if(map){
  fit()
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).on('tileerror',()=>{el('mapNote').textContent='Brak części podkładu mapy. Punkty nadal działają.'}).addTo(map)
  map.on('resize',fit)
 }else{
  el('mapNote').textContent='Schemat lokalizacji · podkład wymaga internetu'
  el('fit').hidden=true
 }
 const updateWind=windLayer(map)
 for(const point of points){
  const button=document.createElement('button')
  button.className='pin'+(point.official?' official':'')
  button.onclick=()=>{selected=point;display();details.scrollIntoView({block:'nearest'})}
  if(map){
   const icon=L.divIcon({html:button,className:'air-marker',iconSize:[78,44]})
   L.marker(point.coords,{icon,keyboard:false,interactive:false}).addTo(map)
   L.DomEvent.disableClickPropagation(button)
  }else{
   button.style.left=(50+(point.coords[1]-18.555)*1800)+'%'
   button.style.top=(50-(point.coords[0]-54.345)*1920)+'%'
   area.append(button)
  }
  pins.push({point,button})
 }
 el('fit').onclick=fit
 metric.onchange=display
 display()
 return display
}
