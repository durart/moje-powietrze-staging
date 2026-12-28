const guidance=[
 ['Powietrze jest dobre','Tak, możesz wyjść','Tak, możesz biegać','Tak, możesz przewietrzyć','#08654e'],
 ['Powietrze jest umiarkowane','Tak, na spokojny spacer','Wybierz lekki bieg','Wietrz krótko, jeśli trzeba','#815000'],
 ['Warunki są niekorzystne','Ogranicz czas na zewnątrz','Lepiej przełóż trening','Poczekaj na poprawę','#a03d0b'],
 ['Powietrze jest złe','Wyjdź tylko w razie potrzeby','Nie biegaj na zewnątrz','Lepiej teraz nie otwieraj','#972039'],
 ['Brakuje świeżych danych','Sprawdź odczyty przed wyjściem','Poczekaj na aktualny wynik','Sprawdź warunki za oknem','#485966']
]
function outlook(data,now){
 const fresh=(t,minutes)=>Number.isFinite(t)&&t<=now&&now-t<=minutes*60000
 const [time,index]=data.index||[]
 const official=fresh(time,120)&&Number.isInteger(index)&&index>=0&&index<=5
 const levels=points.map(point=>valuesFor(point,data).map(([t,n],metric)=>{
  if(!fresh(t,point.official?120:20))return -1
  return dustBands.indexOf(dustBand(metric,n,false))
 }))
 const complete=official&&levels[0].every(n=>n>=0)
 const indexRisk=official?[0,0,1,2,3,3][index]:-1
 const highest=Math.max(...levels.flat())
 const dustRisk=highest<0?-1:[0,0,1,2][highest]
 const risk=Math.max(indexRisk,dustRisk)
 const kind=risk<=0&&!complete?4:risk
 const reason=[]
 if(official)reason.push('Indeks GIOŚ na Lawendowym Wzgórzu jest '+labels[index].toLowerCase()+'.')
 else reason.push('Brakuje aktualnego indeksu GIOŚ.')
 if(levels[0].includes(-1))reason.push('Najbliższy czujnik nie ma pełnego, świeżego pomiaru.')
 if(dustRisk>0){
  const i=levels.findIndex(row=>row.includes(highest))
  reason.push('Podwyższony poziom '+(levels[i][0]===highest?'PM2,5':'PM10')+' · '+places[i]+'.')
 }else if(complete)reason.push('Najbliższy czujnik nie wskazuje podwyższonego zapylenia.')
 return {kind,reason:reason.join(' ')}
}
function showAdvice(){
 const {kind,reason}=outlook(state,Date.now())
 const [title,walk,run,windowAdvice,color]=guidance[kind]
 el('verdict').textContent=title
 el('verdict').style.backgroundColor=color
 el('walk').textContent=walk
 el('run').textContent=run
 el('vent').textContent=windowAdvice
 el('why').textContent=reason
 el('sensitive').hidden=kind===0||kind===4
 el('summary').textContent=title+' · '+run+'.'
 el('summary').style.borderColor=color
}
