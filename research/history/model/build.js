import {buildSync} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const here=dirname(fileURLToPath(import.meta.url))
const read=p=>readFileSync(resolve(here,p),'utf8')
const license=read(resolve(dirname(createRequire(import.meta.url).resolve('three')),'../LICENSE'))
const {outputFiles:[bundle]}=buildSync({entryPoints:[resolve(here,'viewer.js')],bundle:true,
 // Emit multiline shader strings with escapes so generated GLSL indentation stays intact.
 supported:{'template-literal':false},minify:true,format:'iife',write:false,legalComments:'inline',charset:'utf8',target:'es2022'})
const page=read('template.html').replace('/*SCRIPT*/',()=> '/*\n'+license+'*/\n'+bundle.text.replace(/<\/script/gi,'<\\/script'))
if(!page.includes('/*\n'+license))throw Error('Missing inline script')
writeFileSync(resolve(here,'../../../public/history/model.html'),page)
