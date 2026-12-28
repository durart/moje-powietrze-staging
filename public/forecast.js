const hourMs=3600000
const warsaw=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'})
function optionsForDay(rows,now,day){
 const target=new Date(Date.parse(calendar.format(now)+'T00:00:00Z')+day*24*hourMs).toISOString().slice(0,10)
 return rows.filter(([t])=>t>now&&calendar.format(t)===target&&Number(warsaw.format(t).slice(0,2))>=6&&Number(warsaw.format(t).slice(0,2))<22)
}
function chooseHour(rows,run){
 const ranked=[]
 for(const row of rows){
  const [t,aqi,fine,dust,rain,speed,from,temp]=row
  if(aqi>40||fine>35||dust>50)continue
  const aligned=windAnalysis([t,speed,from],t).offset<=30
  if(run&&(rain>=70||speed>=35||temp>=30||temp< -15))continue
  if(!run&&aligned)continue
  const air=aqi+fine*0.6+dust*0.2
  const score=air+(run?rain*0.35+speed*0.35+Math.abs(temp-10)*0.4:0)
  ranked.push({row,score})
 }
 return ranked.sort((a,b)=>a.score-b.score)[0]?.row
}
function recommendation(rows,run){
 const best=chooseHour(rows,run)
 const title=run?'🏃 Bieganie':'🪟 Wietrzenie'
 let when=rows.length?'Brak korzystnej pory':'Brak prognozy'
 let why=rows.length?'Sprawdź późniejszy termin.':''
 if(best){
  const [t,aqi,fine,dust,rain,speed,from,temp]=best
  when=warsaw.format(t)+'–'+warsaw.format(t+hourMs)
  why=run?'Korzystna prognoza powietrza · '+Math.round(temp)+'°C · '+Math.round(rain)+'% szans na opady':'Korzystna prognoza powietrza. '+(speed<2?'Wiatr jest słaby, sprawdź zapach za oknem.':'Wiatr nie wieje prosto od zakładu.')
  if(run&&temp<=1)why+='. Sprawdź, czy nie jest ślisko.'
 }
 return '<div class="slot"><div class="row"><b>'+title+'</b><b>'+when+'</b></div><small>'+why+'</small></div>'
}
function showForecast(){
 const now=Date.now()
 const [saved,rows]=state.forecast||[]
 const box=el('plans')
 el('forecastTime').textContent=''
 if(!Array.isArray(rows)||!saved||saved>now+300000||now-saved>3*hourMs){
  el('trendTitle').textContent='Brak aktualnej prognozy'
  el('hours').innerHTML=''
  box.textContent='Brak aktualnej prognozy. Sprawdź ponownie po odświeżeniu danych.'
  return
 }
 displayTrend(rows,now)
 const today=optionsForDay(rows,now,0)
 const tomorrow=optionsForDay(rows,now,1)
 const day=(name,data)=>'<h3>'+name+'</h3>'+recommendation(data,true)+recommendation(data,false)
 box.innerHTML=(today.length?day('Dzisiaj',today):'<p>Na dziś nie ma już godzin z prognozą w wybranym zakresie.</p>')+day('Jutro',tomorrow)
 el('forecastTime').textContent='Pobrano '+stamp(saved,180)
}

const airScale=['Bardzo dobre','Dobre','Umiarkowane','Złe','Bardzo złe','Skrajnie złe']
function airGrade(value){
 return [20,40,60,80,100].filter(limit=>value>limit).length
}
function hourlyTrend(rows,now){
 const first=(Math.floor(now/hourMs)+1)*hourMs
 const slots=Array.from({length:6},(_,i)=>{
  const t=first+i*hourMs
  const value=rows.find(row=>row[0]===t)?.[1]
  return {t,value:Number.isFinite(value)&&value>=0?value:null}
 })
 if(slots.some(s=>s.value===null))return {slots,title:'Za mało danych, by ocenić zmianę'}
 const values=slots.map(s=>s.value)
 const delta=values[5]-values[0]
 const worst=Math.max(...values)
 const peak=slots[values.indexOf(worst)]
 const changing=airGrade(worst)>Math.max(airGrade(values[0]),airGrade(values[5]))
 const title=changing?'Przejściowe pogorszenie około '+warsaw.format(peak.t):
  Math.abs(delta)<5&&airGrade(values[0])===airGrade(values[5])?'Warunki pozostaną podobne':
  delta<0?'Powietrze powinno się poprawić':'Powietrze może się pogorszyć'
 return {slots,title}
}
function displayTrend(rows,now){
 const {slots,title}=hourlyTrend(rows,now)
 el('trendTitle').textContent=title
 el('hours').innerHTML=slots.map(({t,value})=>{
  const grade=value===null?-1:airGrade(value)
  const day=calendar.format(t)===calendar.format(now)?'':'jutro '
  return '<div data-grade="'+grade+'"><small>'+day+warsaw.format(t)+'</small><b>'+(airScale[grade]||'Brak danych')+'</b></div>'
 }).join('')
}
