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
function initMap(){
 const area=el('map')
 const metric=el('metric')
 const details=el('selected')
 let selected=points[0]
 const pins=[]
 function display(){
  updateWind()
  for(const {point,button} of pins){
   const [date,value]=valuesFor(point,state)[metric.value]
   const old=stale(date,point.official?120:20)
   button.textContent=format(value)
   button.classList.toggle('old',old)
   button.setAttribute('aria-pressed',String(selected===point))
   button.setAttribute('aria-label',stationName(point)+' · '+metric.selectedOptions[0].text+' '+format(value)+' · '+stamp(date,point.official?120:20))
  }
  const km=selected.official?'3,25':stations[selected.id]
  const rows=valuesFor(selected,state).map(([time,n],i)=>
   '<div>'+(i?'PM10':'PM2,5')+' <b>'+format(n)+' µg/m³</b><br><small>'+stamp(time,selected.official?120:20)+'</small></div>').join('')
  details.innerHTML='<b>'+stationName(selected)+'</b><br><small>'+km+' km · '+(selected.official?'średnie godzinowe':'pomiar chwilowy')+'</small><div class="readings">'+rows+'</div>'
 }
 const map=window.L?L.map(area,{scrollWheelZoom:false,zoomSnap:0.25,attributionControl:true}):null
 const fit=()=>map?.fitBounds([plant,estate,...points.map(p=>p.coords)],{padding:[55,60]})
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
  button.onclick=()=>{selected=point;display()}
  if(map){
   const icon=L.divIcon({html:button,className:'air-marker',iconSize:[56,44]})
   L.marker(point.coords,{icon,keyboard:false,interactive:false}).addTo(map)
   L.DomEvent.disableClickPropagation(button)
  }else{
   button.style.left=(50+(point.coords[1]-18.555)*1600)+'%'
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
