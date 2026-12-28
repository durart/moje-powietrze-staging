// Approximate neighbourhood centre and the facility's address, not emission points.
const estate=[54.349,18.533]
const plant=[54.32242,18.53983]
const degrees=Math.PI/180
const normalize=angle=>(angle+360)%360
function directionText(deg){
 const from=['Z północy','Z północnego wschodu','Ze wschodu','Z południowego wschodu','Z południa','Z południowego zachodu','Z zachodu','Z północnego zachodu']
 const toward=['południe','południowy zachód','zachód','północny zachód','północ','północny wschód','wschód','południowy wschód']
 const i=Math.round(deg/45)%8
 return from[i]+' na '+toward[i]
}
const bearing=normalize(Math.atan2((estate[1]-plant[1])*Math.cos(estate[0]*degrees),estate[0]-plant[0])/degrees)
function windAnalysis(reading,now){
 if(!reading||reading.length!==3||!reading.every(Number.isFinite))return {label:'Brak danych o wietrze'}
 const [time,speed,from]=reading
 if(now-time>3600000||time>now+900000)return {label:'Brak aktualnych danych o wietrze'}
 if(speed<2)return {label:'Wiatr zbyt słaby do oceny kierunku',speed,time}
 const to=normalize(from+180)
 const offset=Math.abs(normalize(to-bearing+180)-180)
 const label=offset<=30?'Wiatr wieje od Szadółek w stronę osiedla':offset<=60?'Wiatr wieje skośnie w stronę osiedla':'Wiatr nie wieje od Szadółek w stronę osiedla'
 return {time,speed,from,to,offset,label}
}
function windLayer(map){
 let arrow
 if(map){
  L.polyline([plant,estate],{color:'#634486',weight:3,dashArray:'5 7',interactive:false}).addTo(map)
  for(const [coords,label] of [[plant,'Szadółki'],[estate,'Nasze osiedle']]){
   const point=L.circleMarker(coords,{radius:5,color:'white',fillColor:'#522e81',fillOpacity:1,weight:2}).addTo(map)
   point.bindTooltip(label,{permanent:true,direction:coords===plant?'bottom':'top',offset:[0,coords===plant?5:-5]})
  }
  arrow=document.createElement('div')
  arrow.className='air-arrow'
  arrow.innerHTML='<svg width="86" height="86" viewBox="0 0 86 86"><path fill="#bc4014" stroke="white" stroke-width="1.5" d="M43 1L55 21L47 18V38H39V18L31 21Z"/></svg>'
  L.marker(plant,{interactive:false,keyboard:false,icon:L.divIcon({className:'wind-icon',html:arrow,iconSize:[86,86]})}).addTo(map)
 }
 return ()=>{
  const w=windAnalysis(state.wind,Date.now())
  const directed=w.to!==undefined
  if(arrow){
   arrow.hidden=!directed
   if(directed)arrow.style.transform='rotate('+w.to+'deg)'
  }
  el('windArrow').hidden=!directed
  if(directed)el('windArrow').style.transform='rotate('+w.to+'deg)'
  el('analysis').textContent=w.label
  el('direction').textContent=directed?directionText(w.from)+' · '+format(w.speed)+' km/h':w.time?format(w.speed)+' km/h':'Ocena wstrzymana'
  el('windTime').textContent=(directed?'Odchylenie od trasy do osiedla: '+Math.round(w.offset)+'° · ':'')+stamp(state.wind?.[0],60)
 }
}
