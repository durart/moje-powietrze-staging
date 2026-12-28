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
  box.textContent='Brak aktualnej prognozy. Sprawdź ponownie po odświeżeniu danych.'
  return
 }
 const today=optionsForDay(rows,now,0)
 const tomorrow=optionsForDay(rows,now,1)
 const day=(name,data)=>'<h3>'+name+'</h3>'+recommendation(data,true)+recommendation(data,false)
 box.innerHTML=(today.length?day('Dzisiaj',today):'<p>Na dziś nie ma już godzin z prognozą w wybranym zakresie.</p>')+day('Jutro',tomorrow)
 el('forecastTime').textContent='Pobrano '+stamp(saved,180)
}
