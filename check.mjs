import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const read=name=>fs.readFileSync('public/'+name,'utf8')
const manifest=JSON.parse(read('manifest.webmanifest'))
assert.equal(manifest.scope,'./')
assert.equal(manifest.start_url,'./')
for(const icon of manifest.icons)assert.ok(fs.existsSync('public/'+icon.src))
for(const file of ['app.js','sw.js'])new vm.Script(read(file))
assert.ok(!/(href|src)="\//.test(read('index.html')))
assert.ok(read('app.js').includes("'./data.json'"))
assert.ok(read('app.js').includes("'./sw.js'"))
console.log('Staging paths and syntax OK')
const context=vm.createContext({})
vm.runInContext(read('map.js'),context)
assert.equal(vm.runInContext('new Set(points.map(p=>p.id)).size',context),4)
assert.equal(vm.runInContext('valuesFor(points[3],{dust:[[123,17]]})[1][1]',context),17)
assert.equal(vm.runInContext('valuesFor(points[0],{78386:[123,0,9]})[0][1]',context),0)
assert.equal(vm.runInContext('valuesFor(points[2],{})[0][1]',context),undefined)
assert.ok(read('sw.js').includes('./map.js?v=060'))
assert.ok(read('index.html').includes('id="map"'))
vm.runInContext(read('wind.js'),context)
const analyze=vm.runInContext('windAnalysis',context)
assert.equal(analyze([100,10,180],100).to,0)
assert.ok(analyze([100,10,180],100).offset<10)
assert.ok(analyze([100,10,0],100).offset>160)
assert.equal(analyze([100,12,270],100).to,90)
assert.equal(analyze([100,1,180],100).to,undefined)
assert.equal(analyze([100,8,180],3600101).to,undefined)
assert.equal(analyze(null,100).to,undefined)
assert.equal(analyze([100,10,135],100).label.includes('skośnie'),true)
import {createHash} from 'node:crypto'
for(const file of ['leaflet.css','leaflet.js']){
 const hash=createHash('sha256').update(fs.readFileSync('public/'+file)).digest('base64')
 assert.ok(read('index.html').includes('./'+file+'" integrity="sha256-'+hash))
}
assert.ok(read('index.html').includes('href="#stations"'))
for(const file of ['map.js','app.js','wind.js']){
 assert.ok(read('index.html').includes('./'+file+'?v=060'))
 assert.ok(read('sw.js').includes('./'+file+'?v=060'))
}
const band=vm.runInContext('dustBand',context)
for(const [metric,limits] of [[0,[13,35,55]],[1,[20,50,80]]]){
 const names=['Bardzo dobre','Dobre','Umiarkowane','Niekorzystne']
 limits.forEach((value,i)=>{
  assert.equal(band(metric,value,false)[0],names[i])
  assert.equal(band(String(metric),value+0.01,false)[0],names[i+1])
 })
}
assert.equal(band(0,0,false)[0],'Bardzo dobre')
assert.equal(band(0,null,false)[0],'Brak danych')
assert.equal(band(0,1,true)[0],'Nieaktualne')
assert.equal(vm.runInContext('directionText(271)',context),'Z zachodu na wschód')
vm.runInContext("const labels=['Bardzo dobry','Dobry','Umiarkowany','Dostateczny','Zły','Bardzo zły']",context)
vm.runInContext(read('advice.js'),context)
const now=Date.now()
const assess=vm.runInContext('outlook',context)
const base={index:[now,0],78386:[now,5,10]}
assert.equal(assess(base,now).kind,0)
assert.equal(assess({},now).kind,4)
assert.equal(assess(base,now+21*60000).kind,4)
assert.equal(assess({index:[now,5]},now).kind,3)
assert.equal(assess({...base,57023:[now,12,100]},now).kind,2)
assert.equal(assess({...base,38645:[now,40,45]},now).kind,1)
assert.equal(assess({...base,index:[now,4]},now).kind,3)
assert.equal(assess({...base,index:[now,3]},now).kind,2)
assert.equal(assess({...base,index:[now,2]},now).kind,1)
assert.equal(assess({...base,index:[now-121*60000,0]},now).kind,4)
assert.ok(read('sw.js').includes('./advice.js?v=060'))
import {combine} from './forecast-data.mjs'
vm.runInContext(read('forecast.js'),context)
const choose=vm.runInContext('chooseHour',context)
const byDay=vm.runInContext('optionsForDay',context)
const start=Date.parse('2026-12-28T16:30:00Z')
const first=[start+1800000,14,4,8,90,8,270,5]
const second=[first[0]+3600000,22,6,9,0,9,175,8]
assert.equal(choose([first,second],true),second)
assert.equal(choose([first,second],false),first)
assert.equal(choose([[first[0],60,10,20,0,5,275,9]],true),undefined)
assert.equal(byDay([first,second],first[0],0).length,1)
assert.equal(byDay([first,second],start,1).length,0)
assert.equal(combine({time:[first[0]/1000],european_aqi:[null],pm2_5:[1],pm10:[2]},{time:[],precipitation_probability:[],wind_speed_10m:[],wind_direction_10m:[],temperature_2m:[]},start),null)
assert.ok(read('sw.js').includes('./forecast.js?v=060'))
