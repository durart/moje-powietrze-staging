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
