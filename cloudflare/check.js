import {readdirSync,statSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

let count=0,total=0,largest=0
function inspect(dir){
 for(const entry of readdirSync(dir,{withFileTypes:true})){
  const path=dir+'/'+entry.name
  assert.ok(!['private','Private','hydro','ngii-roads'].includes(entry.name),'Unexpected directory in upload')
  assert.ok(!entry.isSymbolicLink(),'Symbolic link in upload')
  if(entry.isDirectory()){inspect(path);continue}
  const {size}=statSync(path)
  assert.ok(size<=25*1024*1024,'File exceeds 25 MiB: '+path)
  largest=Math.max(size,largest)
  total+=size
  count++
 }
}
inspect('dist')
assert.ok(count<=20000,'More than 20,000 files')
assert.match(readFileSync('dist/index.html','utf8'),/href="\.\/\?demo=game"/)
for(const file of ['metro.js','walk-worker.js','metro-worker.js','map.json','metro-data/index.json']){
 assert.ok(statSync('dist/'+file).size>0)
}
console.log({files:count,bytes:total,largestBytes:largest})
