// Two-player LAN demo. Run from the repository root after building dist.
import {networkInterfaces} from 'node:os'
import {resolve,sep} from 'node:path'
import {realpath} from 'node:fs/promises'
import {left,right,north,south} from '../src/metro-grid.js'

const slots=[
 {x:140,z:0,heading:0,character:'b',name:'망원'},
 {x:350,z:0,heading:Math.PI,character:'l',name:'한강'}
]
const send=(socket,data)=>socket.send(JSON.stringify(data))
const deny=()=>new Response('Forbidden',{status:403})
const missing=()=>new Response('Not found',{status:404})

export function gameServer(port=8138,hostname='0.0.0.0'){
 const hosts=new Set(['localhost',...Object.values(networkInterfaces()).flat().map(q=>q.address)])
 const root=resolve('dist')+sep
 // A running presentation must not occupy either seat in the playable room.
 const play=new Map(),demo=new Map()
 function join(ws,{id,nick,showcase}){
  const players=showcase===true?demo:play
  if(typeof id!=='string'||!/^\w{32}$/.test(id))return ws.close(4000,'invalid session')
  if(play.has(id)||demo.has(id))return ws.close(4001,'duplicate')
  if(players.size>=2)return ws.close(4002,'full')
  const peer=players.values().next().value
  const slot=peer?.data.slot===0?1:0
  const {x,z,heading,character,name}=slots[slot]
  const requested=typeof nick==='string'?nick.trim():''
  let nickname=/^[\p{L}\p{N}_ -]{1,12}$/u.test(requested)?requested:name
  if(nickname===peer?.data.state.nickname)nickname=name===nickname?name+'2':name
  const state={x,z,facing:heading,distance:0,moving:false,seq:0,character,nickname}
  Object.assign(ws.data,{id,slot,state,players})
  players.set(id,ws)
  send(ws,{type:'welcome',state})
  if(peer){
   send(peer,{type:'peer',state})
   send(ws,{type:'peer',state:peer.data.state})
  }
 }
 return Bun.serve({hostname,port,
  async fetch(req,server){
   const url=new URL(req.url)
   if(!hosts.has(url.hostname)||req.method!=='GET'&&req.method!=='HEAD')return deny()
   if(url.pathname==='/ws'){
    if(req.headers.get('origin')!==url.origin)return deny()
    if(server.upgrade(req,{data:{}}))return
    return new Response('WebSocket required',{status:426})
   }
   if(url.pathname==='/')url.pathname='/index.html'
   if(!/^\/[a-zA-Z0-9_./-]+$/.test(url.pathname)||url.pathname.split('/').some(p=>p.startsWith('.')||/^(private|Private)$/.test(p)))return missing()
   const file=await realpath(root+url.pathname.slice(1)).catch(()=>null)
   if(!file?.startsWith(root))return missing()
   const asset=Bun.file(file)
   if(!await asset.exists())return missing()
   return new Response(asset)
  },
  websocket:{
   maxPayloadLength:512,
   open(ws){ws.data.timeout=setTimeout(()=>ws.close(4000,'join required'),5000)},
   message(ws,raw){
    let packet
    try{packet=JSON.parse(raw)}catch{return ws.close(4000,'invalid JSON')}
    if(!packet||typeof packet!=='object')return ws.close(4000,'invalid message')
    const {state}=ws.data
    if(!state){
     clearTimeout(ws.data.timeout)
     return join(ws,packet)
    }
    const {seq,x,z,facing,distance,moving}=packet
    if(!Number.isSafeInteger(seq)||seq<=state.seq||typeof moving!=='boolean'||
       ![x,z,facing,distance].every(Number.isFinite)||distance<0||x<left||x>=right||z<north||z>=south)return
    Object.assign(state,{seq,x,z,facing,distance,moving})
    for(const other of ws.data.players.values())if(other!==ws)send(other,{type:'peer',state})
   },
   close(ws){
    clearTimeout(ws.data.timeout)
    const {players,id}=ws.data
    if(players?.delete(id))for(const other of players.values())send(other,{type:'left'})
   }
  }
 })
}

if(import.meta.main){
 const server=gameServer()
 console.log('2인 게임  http://127.0.0.1:'+server.port+'/?demo=game&multi=1')
}
