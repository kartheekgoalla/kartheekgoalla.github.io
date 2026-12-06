/* Interactive display of a documented sample of the saved Rock reconstruction. */
"use strict";
(async function(){
const canvas=document.querySelector('#recon-cloud'),status=document.querySelector('#recon-status');
if(!canvas)return;
try{
const response=await fetch('./reconstruction/rock-viewer.json');
if(!response.ok)throw Error('The saved geometry could not be loaded.');
const data=await response.json();
const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL is unavailable. A static view is shown; the full PLY is available beside it.');
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 aPosition; attribute vec3 aColor; uniform mat4 uMatrix; uniform float uSize; varying vec3 vColor; void main(){gl_Position=uMatrix*vec4(aPosition,1.0);gl_PointSize=uSize;vColor=aColor;}'));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 vColor; void main(){if(distance(gl_PointCoord,vec2(.5))>.5) discard;gl_FragColor=vec4(vColor,1.0);}'));
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Could not initialise the 3D display.');gl.useProgram(program);
for(const [name,values] of [['aPosition',data.positions],['aColor',data.colors]]){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values.flat()),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,name);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(attr);}
const matrix=gl.getUniformLocation(program,'uMatrix'),size=gl.getUniformLocation(program,'uSize');
let yaw=.7,pitch=.25,distance=1.45,pointer=null;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/Math.hypot(...a));
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
function draw(){
const ratio=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));canvas.width=w;canvas.height=h;
const eye=[distance*Math.sin(yaw)*Math.cos(pitch),distance*Math.sin(pitch),distance*Math.cos(yaw)*Math.cos(pitch)],z=unit(eye),x=unit(cross([0,1,0],z)),y=cross(z,x);
const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
const f=1/Math.tan(Math.PI/8),near=.01,far=20,proj=new Float32Array([f/(w/h),0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.clearColor(.031,.059,.075,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(matrix,false,multiply(proj,view));gl.uniform1f(size,1.7*ratio);gl.drawArrays(gl.POINTS,0,data.displayed_count);
canvas.dataset.view=[yaw,pitch,distance].join(',');
}
function zoom(factor){distance=Math.max(.55,Math.min(4,distance*factor));draw();}
function reset(){yaw=.7;pitch=.25;distance=1.45;draw();}
document.querySelector('#recon-in').addEventListener('click',()=>zoom(.85));document.querySelector('#recon-out').addEventListener('click',()=>zoom(1/.85));document.querySelector('#recon-reset').addEventListener('click',reset);
canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});});
canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;yaw-=(e.clientX-pointer.x)*.008;pitch=Math.max(-1.4,Math.min(1.4,pitch+(e.clientY-pointer.y)*.008));pointer.x=e.clientX;pointer.y=e.clientY;draw();});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>pointer=null);
canvas.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(e.deltaY*.001));}},{passive:false});
canvas.addEventListener('keydown',e=>{let handled=true;if(e.key==='ArrowLeft')yaw+=.1;else if(e.key==='ArrowRight')yaw-=.1;else if(e.key==='ArrowUp')pitch=Math.min(1.4,pitch+.1);else if(e.key==='ArrowDown')pitch=Math.max(-1.4,pitch-.1);else if(e.key==='+'||e.key==='=')zoom(.85);else if(e.key==='-')zoom(1/.85);else if(e.key==='Home')reset();else handled=false;if(handled){e.preventDefault();draw();}});
new ResizeObserver(draw).observe(canvas);draw();canvas.style.backgroundImage='none';canvas.dataset.ready='true';
status.textContent=data.displayed_count.toLocaleString()+' points displayed';
}catch(error){status.textContent=error.message;canvas.dataset.ready='fallback';}
})();
