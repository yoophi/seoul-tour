import {size} from './game-player.js'

export function gamePanel(){
 const hud=document.createElement('section')
 hud.id='gameHud'
 hud.innerHTML=`<style>
 #gameHud{position:fixed;inset:0;pointer-events:none;z-index:2;
  --edge:clamp(12px,2.4vmin,24px);--l:max(var(--edge),env(safe-area-inset-left));--r:max(var(--edge),env(safe-area-inset-right));
  --t:max(var(--edge),env(safe-area-inset-top));--b:max(var(--edge),env(safe-area-inset-bottom));
  --stick:clamp(108px,min(35vw,36dvh),152px)}
 #gameHud .glass{pointer-events:auto;position:absolute;padding:5px;display:flex;align-items:center;gap:2px}
 #gameHud .routeNumbers{position:absolute;inset:0;overflow:hidden;pointer-events:none}
 #gameHud .routeNumbers span:not([hidden]){position:absolute;transform:translate(-50%,-50%);box-sizing:border-box;min-width:26px;height:26px;
  border:2px solid #64caff;border-radius:16px;padding:0 5px;background:#092f34;color:white;text-align:center;
  font:bold 14px/22px system-ui;font-variant-numeric:tabular-nums;box-shadow:0 2px 5px #10262270}
 #gameHud .routeNumbers span.final:not([hidden]){border-color:#053f42;background:#48ffcf;color:#053f42}
 #gameHud .roomStatus,#gameHud .peerName{position:absolute;left:50%;transform:translateX(-50%);background:#092f34df;color:white;font-size:13px;padding:5px 12px;border-radius:20px;max-width:min(94%,390px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #gameHud .roomStatus{top:calc(var(--t) + 9px)}
 #gameHud .peerName{background:#0b695e;border:1px solid #fcfffa;transform:translate(-50%,-100%);max-width:36vw}
 #gameHud .peerName.selected{--peer-top:calc(var(--t) + 112px);background:#152f33f5;border:2px solid #ffda57;text-align:center;padding:4px 12px;line-height:1.25;border-radius:14px;box-shadow:0 2px 10px #10262255}
 #gameHud .peerName.selected strong{display:block;font-variant-numeric:tabular-nums;color:#ffda57;font-size:15px}
 @media(max-width:850px) and (orientation:portrait){#gameHud .peerName.selected{--peer-top:calc(var(--t) + 143px)}}
 @media(orientation:landscape) and (max-height:480px){#gameHud .peerName.selected{--peer-top:calc(var(--t) + 90px);font-size:12px}}
 @media(max-width:850px){#gameHud .roomStatus{top:calc(var(--t) + 62px);font-size:12px}}
 @media(orientation:landscape) and (min-width:560px) and (max-width:850px){
  #gameHud header strong{display:none}
  #gameHud .roomStatus{top:calc(var(--t) + 13px);max-width:calc(100% - 380px - var(--l) - var(--r));padding:5px 8px}
 }
 #gameHud header{top:var(--t);left:var(--l)}
 #gameHud header a{gap:8px;padding:0 12px 0 8px}
 #gameHud header span{margin-right:12px;padding-left:12px;border-left:1px solid #ccdbd6;font-size:13px;color:#46635e}
 #gameHud nav{top:var(--t);right:var(--r)}
 #gameHud button,#gameHud a{touch-action:manipulation;min-height:40px}
 #gameHud footer.glass{bottom:var(--b);left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - var(--l) - var(--r));text-align:center;flex-direction:column;padding:10px 18px}
 #gameHud small{font-weight:500;color:#44645e;word-break:keep-all}
 #gameHud output{font-variant-numeric:tabular-nums;color:var(--active);word-break:keep-all;text-wrap:balance}
 #gameHud .breath{display:flex;align-items:center;gap:6px;width:min(100%,232px);color:#076550;font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}
 #gameHud .breath progress{accent-color:currentColor;flex:1;min-width:24px;width:0;height:12px}
 #gameHud .breath[data-state=exhausted]{color:#b62723}
 #gameHud .touchOnly{display:none}
 #gameHud.showcase footer>*:not(output,.endShow){display:none}
 #gameHud.showcase .endShow{background:var(--active);color:white;padding:0 18px}
 #gameHud [hidden]{display:none!important}
 #gameStick{position:absolute;left:calc(var(--l) + 6px);bottom:calc(var(--b) + 6px);width:var(--stick);height:var(--stick);
  align-items:center;justify-content:center;border:2px solid #ffffffcb;border-radius:50%;background:#0b353b85;backdrop-filter:blur(5px);
  box-shadow:0 4px 18px #09292e44,inset 0 0 0 5px #f0ffff24;touch-action:none;pointer-events:auto;cursor:grab;-webkit-touch-callout:none}
 #gameStick .knob{width:43%;aspect-ratio:1;border:3px solid white;border-radius:50%;background:radial-gradient(circle at 38% 28%,#47b49f,#087369 70%);
  box-shadow:0 3px 12px #09252bc9,inset 0 0 0 2px #ffffff2e;transition:transform .13s;pointer-events:none}
 #gameStick.held{cursor:grabbing;background:#073c42a8}
 #gameStick.held .knob{transition:none}
 #gameStick svg{position:absolute;width:100%;height:100%;pointer-events:none}
 #gameHud .touchActions{align-items:center;justify-content:center;gap:4px}
 #gameHud .touchActions button{border-radius:16px;padding:0 11px;font-size:13px;background:#e6f2ed;color:#17524a}
 #gameHud .touchActions button[aria-pressed=true]{background:var(--active);color:white}
 #gameHud .touchActions button[data-cancel]{color:#913c34;background:#fae9e4}
 #gameHud button[data-insert]{justify-content:center;white-space:nowrap;min-height:36px;margin:4px 0;
  border-radius:12px;font-size:14px;padding:0 16px;background:#e0f2ff;color:#134e76}
 #gameHud button[data-insert][aria-pressed=true]{background:#146392;color:white}
 #gameHud .travel{width:100%;gap:5px;justify-content:flex-end}
 #gameHud button[data-sprint]{flex:0 0 60px;border-radius:16px;padding:0;background:#124454;color:white;touch-action:none;user-select:none;-webkit-touch-callout:none}
 #gameHud button[data-sprint][aria-pressed=true]{background:#d5fcde;color:#154e40;box-shadow:inset 0 0 0 2px var(--active)}
 #gameHud:has(.breath[data-state=exhausted]) button[data-sprint]{background:#ffe4dd;color:#96251c;box-shadow:none}
 #gameHud button[data-destination]{flex:1;border-radius:16px;background:var(--active);color:white;gap:5px;padding:0 4px;font-size:14px}
 #gameHud button[data-destination][aria-pressed=true]{background:#cef6e8;color:#09544c;box-shadow:inset 0 0 0 2px var(--active)}
 #gameHud [data-destination][aria-pressed=false] .cancelPick,#gameHud [data-destination][aria-pressed=true] .startPick{display:none}
 @media(min-width:681px) and (min-height:481px) and (not (any-pointer:coarse)){
  #gameHud:has(.peerName.selected:not([hidden])) footer.glass{left:var(--l);transform:none;max-width:32vw;border-radius:18px}
 }
 @media (any-pointer:coarse),(max-width:680px),(max-height:480px){
  #gameHud .touchOnly{display:flex}
  #gameHud .desktopOnly{display:none}
  #gameHud footer.glass{left:auto;right:var(--r);transform:none;gap:6px;width:218px;max-width:calc(100% - var(--stick) - var(--l) - var(--r) - 20px);padding:10px;border-radius:22px}
  #gameHud output{font-size:13px}
  #gameHud .touchActions{flex-wrap:wrap;width:100%}
  #gameHud .touchActions button{flex:1;padding:0 6px}
  #gameHud button[data-insert]{width:100%;margin:0;min-height:44px;font-size:13px}
  #gameHud button,#gameHud a{min-width:44px;min-height:44px}
 }
 @media(max-width:560px){
  #gameHud .glass{padding:4px}
  #gameHud header strong{display:none}
  #gameHud header a{padding:0 6px}
  #gameHud header span{padding-left:8px;margin-right:6px}
  #gameHud nav button{font-size:13px;padding:0 clamp(7px,2.7vw,13px)}
 }
 @media(max-width:360px){
  #gameHud header span{display:none}
  #gameHud header a{min-width:44px}
  #gameHud .touchActions{gap:3px}
  #gameHud .touchActions button{padding:0 5px;font-size:12px}
  #gameHud button[data-destination] svg{display:none}
  #gameHud button[data-sprint]{flex-basis:48px;font-size:13px}
  #gameHud footer.glass{padding:8px}
 }
 @media(max-height:420px){
  #gameHud{--edge:10px}
  #gameHud small.touchOnly{display:none}
  #gameHud footer.glass{padding:7px 12px}
 }
 </style>
 <div class="routeNumbers" aria-label="경로 순서"></div>
 <header class="glass"><a href="./" aria-label="지도 복귀" title="지도 복귀">
 <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
 <strong>게임 모드</strong></a><span>괴물 · ${size} m</span></header>
 <nav class="glass" aria-label="카메라 시점"><button data-mode="first">1인칭</button><button data-mode="rear">후방</button><button data-mode="bird">버드뷰</button></nav>
 <div id="gameStick" class="touchOnly" role="group" aria-label="이동 조이스틱" aria-description="누른 채 원하는 방향으로 밀고 손을 떼면 멈춥니다">
 <svg viewBox="0 0 100 100" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" aria-hidden="true">
 <path d="M45 16l5-5 5 5M84 45l5 5-5 5M45 84l5 5 5-5M16 45l-5 5 5 5"/><circle cx="50" cy="50" r="32" opacity=".24" stroke-width="1"/></svg><div class="knob"></div></div>
 <footer class="glass"><output>거리 모형을 불러오는 중…</output>
 <div class="breath" hidden><span></span><progress aria-label="남은 숨" max="100" value="100"></progress><b></b></div>
 <button data-insert hidden aria-pressed="false" title="기존 목적지를 유지하고 그 앞에 경유지 추가">경유지 추가</button>
 <small class="desktopOnly">우클릭 경로 교체 · Shift + 클릭 경유지 삽입 · N + 클릭 다음 목적지 추가<br>Space 짧게 일시 정지·재개 / 길게 뛰기 · Esc 정지<br>방향키 / Option 드래그 시선 · 스크롤 줌 · C 시점 · R 정면</small>
 <small class="touchOnly" data-hint>두 손가락으로 확대·축소</small>
 <div class="touchOnly touchActions"><button data-reset>정면</button><button data-pause hidden>일시 정지</button><button data-cancel hidden>정지</button></div>
 <div class="touchOnly travel"><button data-destination aria-pressed="false">
 <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <g class="startPick"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></g>
 <path class="cancelPick" d="M6 6l12 12M6 18 18 6"/></svg>
 <span class="startPick">목적지</span><span class="cancelPick">선택 취소</span></button>
 <button data-sprint aria-pressed="false" aria-description="누르는 동안 뜁니다">뛰기</button></div>
 </footer>`
 document.body.append(hud)
 return hud
}

export function sprintMeter(hud){
 const meter=hud.querySelector('.breath'),bar=meter.querySelector('progress')
 const label=meter.querySelector('span'),value=meter.querySelector('b')
 const labels={running:'뛰는 중',recovering:'숨 회복',exhausted:'숨 참 · 회복 중',release:'다시 누르세요'}
 return ({state,fraction})=>{
  if(meter.dataset.state!==state){
   meter.dataset.state=state
   meter.hidden=state==='ready'
   label.textContent=labels[state]??''
  }
  const percent=Math.floor(fraction*100)
  if(bar.value!==percent||!value.textContent){
   bar.value=percent
   value.textContent=percent+'%'
  }
 }
}
