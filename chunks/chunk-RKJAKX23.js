import{L as j,c as D,i as T,n as F}from"./chunk-23GLI46T.js";import{b as I,c as k}from"./chunk-P63TBM5A.js";var z=([,t,,e,,,o])=>e??o?.height??(t||2)*3.18+.5;function Z(t){return t[7]?t[1]+"\uCE35 \xB7 "+{register:"\uB300\uC7A5",osm:"OSM",estimate:"\uCD94\uC815"}[t[7].source]+" "+t[3]+" m":t[6]?.assumed?"\uCE35\uC218 \uBBF8\uC0C1 \xB7 \uCD94\uC815 "+z(t).toFixed(1)+" m":t[6]?.note?t[6].note:(t[1]?t[1]+"\uCE35":"\uCE35\uC218 \uBBF8\uC0C1")+" \xB7 "+(t[3]?"\uB300\uC7A5 "+t[3]:"\uCD94\uC815 "+z(t).toFixed(1))+" m"}var K=[{id:"hongik-hongmun",kind:"gate",site:"w216908773",tile:"e",anchor:[-107,296],area:3577,name:"\uD64D\uBB38\uAD00",floors:16,height:45,note:"\uC900\uACF5 \uBCF4\uB3C4 \uB192\uC774 45 m \xB7 \uD1B5\uB85C \uB192\uC774\uB294 \uCD94\uC815",url:"https://news.sbs.co.kr/news/endPage.do?news_id=N1000196309"},{id:"yonsei-underwood",kind:"underwood",site:"r18619603",tile:"x2z-1",anchor:[-887,757],area:750,name:"\uC5B8\uB354\uC6B0\uB4DC\uAD00",floors:3,height:10.5,note:"\uC9C0\uC0C1 3\uCE35 \xB7 \uC911\uC559\uD0D1 5\uCE35 \xB7 \uAD6D\uAC00\uC720\uC0B0\uCCAD A1009 \uBE44\uB840 \uCD94\uC815",url:"https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13897468805333909157&bizId=BIZ201300002321&pageSe=bizDetail"},{id:"korea-main",kind:"korea",site:"w26253960",tile:"x6z-2",anchor:[-617,190],area:1021,name:"\uACE0\uB824\uB300\uD559\uAD50 \uBCF8\uAD00",floors:3,height:13.3,note:"\uC9C0\uC0C1 3\uCE35 \xB7 \uC911\uC559\uD0D1 6\uCE35 \xB7 \uAD6D\uAC00\uC720\uC0B0\uCCAD A-108 \uBE44\uB840 \uCD94\uC815",url:"https://digital.khs.go.kr/record/recordDetailDwg.do?ichDataUid=13897468811756909662&bizId=BIZ201100002089&pageSe=bizDetail"},{id:"khu-main",kind:"portico",site:"w326871536",tile:"x7z-2",anchor:[-905,-660],area:1588,name:"\uACBD\uD76C\uB300\uD559\uAD50 \uBCF8\uAD00",floors:4,height:18.2,note:"\uACBD\uD76C\uB300 \uB3D9\uBB38\uD68C\uBCF4 \uAE30\uB85D 4\uCE35 \xB7 18.2 m \xB7 \uBC15\uACF5 \uC138\uBD80\uB294 \uCD94\uC815",url:"https://www.khua.or.kr/data/file/magazine/3534908345_w9PBT1m6_1aed15b975d1888b808b0612be0cab134ed363c1.pdf#page=17"},{id:"sogang-main",kind:"hall",site:"w224132976",tile:"x2z0",anchor:[-778,458],area:1468,name:"\uC11C\uAC15\uB300\uD559\uAD50 \uBCF8\uAD00",floors:4,note:"\uAC1C\uAD50 \uB2F9\uC2DC 4\uCE35 \uAE30\uB85D \uAE30\uC900 \xB7 \uD604\uC7AC \uB192\uC774\uC640 \uC678\uAD00\uC740 \uCD94\uC815",url:"https://pr.sogang.ac.kr/front/boardview.do?bbsConfigFK=262&pkid=854262"},{id:"ewha-ecc",kind:"ecc",tile:"x2z0",name:"\uC774\uD654\uCEA0\uD37C\uC2A4\uBCF5\uD569\uB2E8\uC9C0 ECC",note:"\uC911\uC559 \uACC4\uACE1 \uD3ED 20 m \xB7 \uC9C0\uC0C1\uBD80 \uACBD\uC0AC\uB294 \uCD94\uC815",url:"https://cms.ewha.ac.kr/user/ewhaalum/ebook/pdf/137.pdf#page=28"}];function Y(t,e,o){return K.find(n=>n.site===t&&n.tile===e&&k(n.anchor,o)&&Math.abs(Math.abs(o.reduce((a,[s,i],c)=>{let[f,l]=o[(c+1)%o.length];return a+s*l-i*f},0))/2-n.area)<2)}function A(t,e){let o=[];for(let n=0;n<t.length;n++){let a=t[n],s=t[(n+1)%t.length],i=e(a),c=e(s);i>=0&&o.push(a),i*c<0&&o.push(a.map((f,l)=>f+(s[l]-f)*i/(i-c)))}return o}function O(t){let e=t.map(n=>n[0]),o=t.map(n=>n[1]);return[Math.min(...e),Math.min(...o),Math.max(...e),Math.max(...o)]}function R(t,e,o){let[n,a,s,i]=O(t),c=([r,d])=>I(e,r,d),f=t.map(c),l=[...f],h=2e3/(e.length-1);for(let r=Math.ceil(n/h)*h;r<=s;r+=h)for(let d=Math.ceil(a/h)*h;d<=i;d+=h)k([r,d],t)&&l.push(c([r,d]));for(let r=0;r<t.length;r++){let[d,m]=t[r],[p,M]=t[(r+1)%t.length],u=Math.ceil(Math.hypot(p-d,M-m)/4);for(let x=1;x<u;x++)l.push(c([d+(p-d)*x/u,m+(M-m)*x/u]))}let b=f.reduce((r,d)=>r+d)/f.length,y=Math.max(...l);return{y:Math.max(b,y+1.8-o),base:Math.min(...l)-1,high:y,mean:b}}function $(t,e){let o=t[0],n=t[6],a=z(t),{y:s,base:i,mean:c,high:f}=R(o,e,a);if(Object.assign(n,{y:n.kind==="ecc"?c:s,base:i,height:a}),n.kind||f<c+a-1.8)return;let[l,h,b,y]=O(o),r=0;for(let[d,m,p]of[[0,l,b],[1,h,y]])for(let M of[.33,.5,.67]){if(p-m<22)continue;let u=v=>v[d]-m-M*(p-m);if(o.some(v=>Math.abs(u(v))<.1)||o.filter((v,C)=>u(v)*u(o[(C+1)%o.length])<0).length!==2)continue;let x=[1,-1].map(v=>{let C=A(o,N=>v*u(N)),{y:L,base:G}=R(C,e,a);return{p:C,y:L,base:G}}),S=s-(x[0].y+x[1].y)/2;S>Math.max(r,.8)&&Math.abs(x[0].y-x[1].y)>1.5&&(n.wings=x,r=S)}}var _={wall:15593458,band:10005951,skirt:8624298,glass:8956848,roof:10123632};function et(t,e,o,n,a,s){let i=e/2,c=e*.42,f=n-o;if(a(i,o,c,f,.045,_.band),a(i,o,e-.12,f*.24,.07,_.skirt),!s)return;let l=["abcdef","bc","abdeg","abcdg","bcfg"],h={a:[0,2,1,.16],b:[.5,1.5,.16,1],c:[.5,.5,.16,1],d:[0,0,1,.16],e:[-.5,.5,.16,1],f:[-.5,1.5,.16,1],g:[0,1,1,.16]};for(let b of[.32,.78])for(let[y,r]of[...String(t)].entries())for(let d of l[r]){let[m,p,M,u]=h[d],x=Math.min(.65,c/5.1);a(i+((y-1)*1.54+m)*x,o+f*b+p*x,M*x,u*x,.11,16777215)}}function ft(t,e=!1){for(let[o,n]of Object.entries(t.apartments||{})){let a=t.buildings[o];if(a[6])throw Error("Campus overlap "+n.id);let s=e&&n.outline?n.outline:a[0];t.buildings[o]=[s,n.f,a[2],n.h,"\uACF5\uB3D9\uC8FC\uD0DD",n.label,null,n]}}var U=["CU","7-ELEVEN","GS25","emart24","STARBUCKS","McDonald's","LOTTERIA","BURGER KING","KFC"],P=144,V=U.length*P;var w;function B(){if(w)return w;let t=document.createElement("canvas");t.width=640,t.height=V;let e=t.getContext("2d");e.textAlign="center",e.textBaseline="middle";function o(s,i,c,f,l){e.fillStyle=l,e.fillRect(s,i,c,f)}function n(s,i,c,f,l){e.fillStyle=l,e.font="900 "+f+"px Arial, sans-serif",e.fillText(s,i,c,450)}o(0,0,640,144,"#62229a"),o(0,8,640,14,"#a6d638"),o(0,111,640,25,"#a6d638"),e.fillStyle="#fff",e.beginPath(),e.roundRect(216,11,208,122,60),e.fill(),n("C",286,79,94,"#76b829"),n("U",354,79,94,"#692799"),e.translate(0,144),o(0,0,640,144,"#fffdf4");for(let[s,i]of[[21,"#f77b20"],[58,"#129361"],[95,"#d82a2e"]])o(0,s,640,28,i);o(234,8,172,128,"#007453"),e.fillStyle="#fff",e.beginPath(),e.roundRect(266,14,108,116,10),e.fill(),n("7",320,82,121,"#e63423"),o(290,28,59,14,"#ff8420"),o(270,70,100,24,"#fff"),n("ELEVEN",320,84,23,"#007453"),e.translate(0,144),o(0,0,640,144,"#11416e"),o(0,12,640,9,"#1acbe3"),o(0,124,640,8,"#1acbe3"),n("GS",267,80,96,"#fff"),n("25",390,80,96,"#4fe0f6");function a(s){e.translate(0,P),o(0,0,640,P,s)}a("#292a2d"),o(0,118,640,15,"#ffb900"),n("emart",264,70,94,"#ffbd12"),n("24",448,70,94,"#ffffff"),a("#123c31"),o(0,120,640,10,"#007c54"),n("STARBUCKS",320,77,73,"#fffdf2"),a("#ba1719"),e.beginPath(),e.moveTo(105,114),e.bezierCurveTo(105,0,150,-4,150,106),e.bezierCurveTo(150,-4,195,0,195,114),e.lineWidth=15,e.strokeStyle="#ffca08",e.stroke(),n("McDonald's",380,80,60,"#fff"),a("#ed1b26"),o(0,117,640,11,"#ffad20"),n("LOTTERIA",320,76,86,"#fff"),a("#fff0d4"),o(0,8,640,16,"#f6891e"),o(0,120,640,16,"#f6891e"),n("BURGER KING",320,78,64,"#bd2512"),a("#be162b");for(let s of[124,175,438,489])o(s,9,27,126,"#fffaf3");return e.save(),e.transform(1,0,-.14,1,11,0),n("KFC",320,82,104,"#fff"),e.restore(),w=new j(t),w.colorSpace=T,w.anisotropy=4,w}var wt=Math.cos(.07),kt=Math.sin(.07);function zt(t,e){if(e.id==="x4z0"){t.save(),t.translate(0,-450),t.rotate(-.07),t.fillStyle="#d2bb97";for(let[o,n,a,s]of[[14,-46,29,21],[47,-43,23,30],[46,-3,26,25],[58,25,19,43],[26,24,19,16],[-28,-13,23,14]])t.fillRect(o,n,a,s);t.restore()}}var{round:oe,hypot:ne,sin:ae,cos:ie,min:se}=Math;function ce(t,e,o,n,a={value:0}){let s=t({vertexColors:!0,side:D});return s.onBeforeCompile=i=>{Object.assign(i.uniforms,{night:e,snow:o,parapetLight:a,lightClock:e.clock}),i.uniforms.storeAtlas={value:B()},i.uniforms.roofRim={value:n},i.uniforms.roofFrame={value:new F(...n?.userData?.frame||[-1e3,-1e3,2e3])},i.fragmentShader=`uniform sampler2D storeAtlas,roofRim;uniform vec3 roofFrame;
`+i.fragmentShader,i.vertexShader=`attribute float finish; attribute vec3 lightPlan; uniform vec3 lightClock; flat varying vec4 vPlan; varying vec2 tile; varying vec3 wp; varying float wallID;
`+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 tile=uv;wp=position;wallID=finish;
 // All vertices of a building share its schedule. Interpolate neither
 // identifiers nor the store's on/off level across a face.
 vPlan=vec4(lightPlan.xy/255.,lightPlan.z,0.);
 if(finish<-.5 || (finish>=4. && finish<5.)){
  float start=vPlan.x*46.-21.-vPlan.y*10.;
  float closing=1270.+vPlan.x*122.+vPlan.y*100.;
  vPlan.w=smoothstep(start-18.,start-4.,lightClock.y)*smoothstep(-30.,5.,lightClock.z);
  if(lightPlan.z!=1.)vPlan.w*=1.-smoothstep(closing-12.,closing+12.,lightClock.x);
 }`),i.fragmentShader=`varying vec2 tile; varying vec3 wp; varying float wallID; flat varying vec4 vPlan; uniform vec3 lightClock; uniform float night,snow,parapetLight;
`+i.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
 vec2 f=fract(tile);
 float windowPane=0.,lightOn=0.,spill=0.;
 vec3 lamp=vec3(1.,.56,.24);
 float seed=vPlan.x,busy=vPlan.y,storeOn=vPlan.w;
 if(wallID<-.5){
   // The outer columns contain only the brand stripes. Never repeat the lettering.
   diffuseColor.rgb=texture2D(storeAtlas,vec2(clamp(tile.x,.125,.875),tile.y)).rgb;
 }else if(tile.x>=0.){
   float style=fract(wallID);
   float aa=clamp(max(fwidth(tile.x),fwidth(tile.y)),.002,.48);
   float nearFade=1.-smoothstep(.018,.115,aa);
   vec2 grid=tile*(wallID<2.?vec2(11.,38.):vec2(4.,5.));
   if(wallID<2.)grid.x+=mod(floor(grid.y),2.)*.5;
   vec2 joint=abs(fract(grid)-.5);
   float grout=smoothstep(.44,.5,max(joint.x,joint.y));
   float tone=fract(sin(dot(floor(grid),vec2(12.9,78.2)))*5432.);
   float detail=wallID<2.?1.-smoothstep(.006,.026,aa):nearFade;
   diffuseColor.rgb*=1.+detail*((tone-.5)*.21+grout*(wallID<2.?.42:-.21));
   vec2 d=abs(f-vec2(.5,.54));
   bool shop=wallID>=4.&&wallID<5.&&tile.y<1.;
   bool apartment=wallID>=5.&&wallID<6.;
   bool office=wallID>=6.&&wallID<7.;
   vec2 edge=(shop?vec2(.43,.38):apartment?vec2(.38,.29):vec2(.23+.15*style,.225+.08*style))-d;
   if(apartment&&mod(floor(tile.x),3.)<1.)edge.x-=.15;
   if(office)edge=vec2(.465,.345)-d;
   if(wallID>=8.&&wallID<9.){
    // Stone bays, paired lights, horizontal string courses.
    edge=vec2(.31,.336)-d;
    edge.x=min(edge.x,d.x-.021);
    diffuseColor.rgb*=1.-.15*(1.-smoothstep(.018,.06+aa,f.y));
   }
   if(wallID>=9.)edge=vec2(.39,.16)-abs(f-vec2(.5,.72));
   if(wallID<3.&&mod(floor(tile.x)+floor(style*3.),3.)<1.)edge.x-=.095;
   if(shop){
    bool door=floor(tile.x)==0.;
    edge=vec2(door?.34:.445,door?.392:.327)-abs(f-vec2(.5,door?.475:.53));
    diffuseColor.rgb*=.63+.37*smoothstep(.03,.13,min(f.x,1.-f.x));
    if(f.y>.86)diffuseColor.rgb*=mix(vec3(.45,.58,.59),vec3(.61,.37,.24),style);
   }
   float rim=min(edge.x,edge.y);
   float frame=smoothstep(-.038-aa,-.038+aa,rim);
   windowPane=smoothstep(-aa,aa,rim);
   // Keep the light switch constant across both triangles of a window.
   float variation=fract(sin(dot(floor(tile)+style,vec2(44.1,38.3)))*253.2);
   // Whole offices, homes and individual storefronts keep stable occupants
   // as the camera moves. Stagger closing times to avoid a citywide switch.
   if(shop){
    lightOn=storeOn*(.52+.38*busy)*(.78+.22*variation);
    lamp=mix(vec3(1.,.53,.21),vec3(.75,.91,1.),vPlan.z==1.?.89:seed*.56);
    spill=lightOn*(1.-smoothstep(.0,.75,tile.y));
   }else if(lightClock.y>-65. && lightClock.z>-60.){
    float bays=office?3.+floor(style*3.):apartment?3.:2.;
    float groupID=fract(sin(dot(vec2(floor((tile.x+style)/bays),floor(tile.y))+style,vec2(37.,52.)))*225.9);
    bool school=vPlan.z==2.,hotel=vPlan.z==3.;
    float evening=lightClock.x,switchTime=seed*46.-21.-busy*10.;
    float unit=fract(groupID+seed*.73);
    float start=switchTime+(unit-.5)*24.+(office||school?-14.:5.);
    float on=smoothstep(start-6.,start+7.,lightClock.y)*smoothstep(-38.,8.,lightClock.z);
    float cutoff=school?1110.+unit*108.:office?1130.+unit*198.:1320.+unit*205.;
    float wake=school?1860.:office?1830.+seed*95.:1740.+seed*105.;
    float occupied=max(1.-smoothstep(cutoff-10.,cutoff+12.,evening),smoothstep(wake,wake+25.,evening));
    float rare=step(hotel?.75:(office||school)?.965:.92,fract(variation+unit*.73));
    float lit=step(office?.32:school?.62:.43,groupID)*step(.14,variation);
    lightOn=on*max(.68*rare,occupied*lit)*(.36+.44*variation)*(.78+.35*busy);
    float cool=office||school?.73+.26*unit:.07+.33*unit+.43*step(.85,variation);
    lamp=mix(vec3(1.,.45,.14),vec3(.55,.78,1.),cool);
   }
   vec3 glass=mix(vec3(.026,.067,.09),vec3(.26,.42,.51),.25*style+.45*f.y+.24*variation);
   // Darken the glazing in daylight without tinting sills, blinds or lamps.
   vec3 filterRGB=office?vec3(.39,.53,.67):shop?vec3(.48,.59,.70):
     apartment?vec3(.58,.68,.79):vec3(.48,.59,.73);
   glass*=mix(filterRGB,vec3(1.),night);
   glass*=1.-.52*nearFade*smoothstep(.65,.8,f.y);
   if(variation>.69 && f.y>.49+.25*style)glass=mix(glass,vec3(.57,.56,.46),.58*nearFade);
   float mullion=1.-smoothstep(.009,.012+aa,min(d.x,abs(f.y-.68)));
   glass=mix(glass,vec3(.61,.65,.65),mullion*nearFade);
   lightOn*=1.-.82*mullion*nearFade;
   if(apartment&&f.y<.39)glass=mix(glass,vec3(.78,.76,.72),.46);
   if(shop){
    glass*=vec3(.71,.85,.83)*(.66+.34*(1.-smoothstep(.32,.72,f.y)));
    if(floor(tile.x)==0.&&abs(d.x-.065)<.012&&abs(f.y-.42)<.09)glass=vec3(.76,.61,.36);
   }
   if(office){
    float reflection=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normalize(vNormal)))),2.);
    glass=mix(glass,vec3(.061,.131,.183),.32)+vec3(.095,.125,.15)*reflection;
    diffuseColor.rgb*=1.-.22*nearFade*step(.89,f.y);
   }
   if(shop){
    float canopy=smoothstep(.48,.86,f.y)*(1.-step(.86,f.y));
    glass*=1.-.34*canopy*nearFade;
    diffuseColor.rgb*=1.-.3*canopy*nearFade;
   }
   if(wallID<3.){
    float sill=(1.-smoothstep(.012,.04+aa,abs(edge.y+.048)))*step(0.,edge.x+.04)*step(f.y,.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.69,.6),.64*sill*nearFade);
   }
   if(apartment){
    float rail=1.-smoothstep(.012,.017+aa,abs(f.y-.36));
    float bars=(1.-smoothstep(.02,.06+aa*4.,abs(fract(f.x*10.)-.5)))*step(f.y,.36);
    glass=mix(glass,vec3(.105,.122,.14),max(rail,bars)*nearFade);
   }
   if(shop||office||apartment)glass*=1.-.45*mullion*nearFade;
   float recess=(1.-smoothstep(0.,.085,max(rim,0.)))*nearFade;
   glass*=1.-.42*recess;
   vec3 trim=mix(vec3(.075,.08,.08),vec3(.74,.71,.65),step(.5,style));
   diffuseColor.rgb=mix(diffuseColor.rgb,trim,nearFade*frame);
   diffuseColor.rgb=mix(diffuseColor.rgb,glass,windowPane*mix(.974,.94,night));
   diffuseColor.rgb*=.84+.16*smoothstep(.0,.095,f.y);
   if(edge.x>-.05&&edge.y<0.&&f.y<.5)diffuseColor.rgb*=1.+.33*nearFade*(1.-smoothstep(.02,.07,-edge.y));
 }else if(tile.x < -1.5){
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.98,1.),snow);
   bool campus=tile.x < -4.5;
   vec2 axis=tile+vec2(campus?6.:3.,0.);
   vec2 sheet=vec2(dot(wp.xz,axis),dot(wp.xz,vec2(-axis.y,axis.x)))/vec2(4.,1.25);
   vec2 seam=abs(fract(sheet)-.5);
   vec2 aa=fwidth(sheet);
   vec2 line=smoothstep(vec2(.488)-aa*.5,vec2(.5)+aa*.5,seam);
   float ao=texture2D(roofRim,vec2(0.,1.)+(wp.xz-roofFrame.xy)*vec2(1.,-1.)/roofFrame.z).r;
   float fade=1.-smoothstep(.08,.32,max(aa.x,aa.y));
   diffuseColor.rgb*=(campus?mix(.82,1.,ao):mix(.19,1.,ao*ao))*(1.-fade*.17*max(line.x,line.y)*(1.-snow));
 }`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   // The sun is the only direct light. Its Lambert term already includes shadow visibility.
   if(tile.x < -1.125 && tile.x > -1.5){
     vec2 edge=abs(vDirectionalShadowCoord[0].xy-.5);
     float coverage=1.-smoothstep(.45,.5,max(edge.x,edge.y));
     reflectedLight.directDiffuse*=1.+vec3(.25,.16,.07)*parapetLight*coverage;
   }
 #endif
 `).replace("#include <opaque_fragment>",`outgoingLight+=lamp*(windowPane*lightOn+.13*spill*(1.-windowPane));
 if(wallID<-.5)outgoingLight=mix(outgoingLight,diffuseColor.rgb,mix(.55*(1.-night),.86+.14*busy,storeOn));
 #include <opaque_fragment>`)},s}export{_ as a,et as b,z as c,Z as d,K as e,Y as f,$ as g,zt as h,ft as i,ce as j};
