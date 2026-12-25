// Produce a temporary, offline QA harness only. No browser automation connection.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const dir=new URL('../../../.git/check/',import.meta.url)
mkdirSync(dir,{recursive:true})
const html=readFileSync(new URL('../../../public/history/model.html',import.meta.url),'utf8')
function checks(){
 const canvas=document.querySelector('canvas')
 const click=id=>document.getElementById(id).click()
 const results=[]
 function verify(value,description){
  if(!value)throw Error(description)
  results.push(description)
 }
 try{
  const gl=canvas.getContext('webgl2')
  function state(name){
   verify(canvas.dataset.view===name&&+canvas.dataset.drawn>0,name)
   const pixels=new Uint8Array(canvas.width*canvas.height*4)
   gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   let count=0
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]>64)count++
   verify(count>100&&gl.getError()===gl.NO_ERROR,name+' pixels='+count)
   for(const id of ['siteBridge','siteRace','viewModel','viewThird','viewFacts','info','plus','minus','reset']){
    const r=document.getElementById(id).getBoundingClientRect()
    if(r.left<0||r.right>innerWidth+.01||r.bottom>innerHeight)throw Error('Outside '+id)
   }
  }
  state('span')
  const before=canvas.toDataURL()
  click('plus');verify(before!==canvas.toDataURL(),'zoom')
  click('reset')
  canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}))
  verify(before!==canvas.toDataURL(),'orbit')
  click('labelsBtn');verify(document.getElementById('labels').hidden,'hide labels');click('labelsBtn')
  click('viewThird');state('span')
  click('viewFacts');state('survey')
  click('siteRace');state('relief')
  click('viewFacts');state('map')
  click('viewThird');state('comparison')
  click('info');verify(document.getElementById('sources').open,'dialog')
  click('close');click('siteBridge');state('span')
  document.body.dataset.result='OK '+results.join(', ')
 }catch(e){document.body.dataset.result='FAIL '+e.message;document.body.prepend('검증 실패 '+e.message)}
}
const harness=html.replace('</body>',()=>'<script>('+checks.toString()+')()</script></body>')
writeFileSync(new URL('verify.html',dir),harness)
const frame=page=>'<iframe width="390" height="844" style="display:block;border:0" srcdoc="'+page.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"></iframe>'
writeFileSync(new URL('mobile.html',dir),'<!doctype html><meta charset="utf-8"><body style="margin:0;display:flex">'+frame(harness)+frame(html.replace('</body>',"<script>document.querySelector('#siteRace').click()</script></body>")))
