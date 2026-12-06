"use strict";
const bundle=JSON.parse(document.querySelector('#portfolio-content').textContent);
const content=bundle.content,evaluation=bundle.evaluation,frames=bundle.walkthrough.keyframes;
const section=id=>content.sections.find(item=>item.id===id);
const setText=(selector,value)=>{document.querySelector(selector).textContent=value;};
setText('#project-summary',content.summary);
setText('#contribution-copy',section('contribution').body);
setText('#results-copy',section('results').body);
setText('#disagreement-copy',section('disagreement').body);
setText('#limits-copy',section('limits').body);
setText('#demo-caption',content.demo.caption);
const video=document.querySelector('#demo-video');
video.src='./content/'+content.demo.src;video.poster='./content/'+content.demo.poster;
video.loop=content.demo.loop;video.muted=true;
if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(()=>{});
function appendText(parent,tag,value,className){const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;parent.append(el);return el;}
for(const item of content.workflow)appendText(document.querySelector('#workflow'),'li',item);
const decisionTitles=['Stereo matching','Depth sampling','Depth selection'];
section('decisions').items.forEach((item,i)=>{const card=document.createElement('article');card.className='decision-card';appendText(card,'span','0'+(i+1),'small-label');appendText(card,'h4',decisionTitles[i]);appendText(card,'p',item);document.querySelector('#decision-grid').append(card);});
for(const item of section('improvements').items)appendText(document.querySelector('#improvements-list'),'li',item);
let frameIndex=0,stageIndex=0;
function button(label,active,onClick){const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(active));b.textContent=label;b.addEventListener('click',onClick);return b;}
function renderStage(){
  const frame=frames[frameIndex],stage=frame.stages[stageIndex];
  const image=document.querySelector('#stage-image');image.src='./content/'+stage.src;image.alt=stage.alt;
  image.width=stage.width;image.height=stage.height;
  document.querySelector('#full-image').href='./content/'+stage.src;
  setText('#stage-caption',stage.caption);
  setText('#stage-kind',stage.kind==='measured_sensor_input'?'Measured sensor input':'Estimated / derived output');
  const frameButtons=document.querySelector('#frame-controls');frameButtons.replaceChildren();
  frames.forEach((f,i)=>frameButtons.append(button('Frame '+Number(f.frame_id),i===frameIndex,()=>{frameIndex=i;renderStage();})));
  const stages=document.querySelector('#stage-controls');stages.replaceChildren();
  frame.stages.forEach((s,i)=>{const b=button('',i===stageIndex,()=>{stageIndex=i;renderStage();});appendText(b,'span',String(i+1).padStart(2,'0'),'stage-number');appendText(b,'span',s.title);stages.append(b);});
}
renderStage();
for(const [count,label] of [[evaluation.frame_count,'evaluation frames'],[evaluation.annotated_pixel_samples,'pixel reference samples'],[evaluation.reference_bearing_detections,'reference-bearing detections']]){const p=document.createElement('p');appendText(p,'strong',count.toLocaleString());appendText(p,'span',label);document.querySelector('#evidence-context').append(p);}
for(const row of evaluation.rows){const tr=document.createElement('tr');for(const value of [row.label,row.legacy.toFixed(3)+' '+row.unit,row['v0.1'].toFixed(3)+' '+row.unit])appendText(tr,'td',value);document.querySelector('#metrics-body').append(tr);}
setText('#reference-copy',evaluation.reference+' '+evaluation.available_detections+' of '+evaluation.reference_bearing_detections+' reference-bearing detections had selected estimates per profile.');
for(const [name,value] of Object.entries(evaluation.definitions)){appendText(document.querySelector('#metric-definitions'),'dt',name.replaceAll('_',' '));appendText(document.querySelector('#metric-definitions'),'dd',value);}
for(const item of ['Box regions can include background or occluders; lower depth error does not establish correct object membership.','Only 10 person detections were included, so the results do not support a separate pedestrian-performance claim.'])appendText(document.querySelector('#evaluation-limits'),'li',item);
const menu=document.querySelector('.menu-toggle'),links=document.querySelector('#main-links');
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));links.classList.toggle('is-open',open);});
links.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');links.classList.remove('is-open');}));
document.addEventListener('keydown',event=>{if(event.key==='Escape'){menu.setAttribute('aria-expanded','false');links.classList.remove('is-open');}});
const dockLinks=[...document.querySelectorAll('.floating-nav a')];
const projectDock=document.querySelector('.floating-nav');
if('IntersectionObserver' in window){
  const projectObserver=new IntersectionObserver(entries=>{projectDock.hidden=!entries[0].isIntersecting;},{threshold:0,rootMargin:'-200px 0px -100px 0px'});
  projectObserver.observe(document.getElementById('perception-project'));
}else{projectDock.hidden=false;}
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){dockLinks.forEach(a=>{if(a.getAttribute('href')==='#'+entry.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}}},{rootMargin:'-15% 0px -55% 0px'});for(const id of ['pipeline','walkthrough','geometry','results'])observer.observe(document.getElementById(id));}

// The same-origin viewer keeps its standalone implementation. Adapt only its
// embedding: fit all content and let unmodified wheel scrolling reach the page.
const cloudFrame=document.querySelector('.cloud-panel iframe');
let cloudDocument=null,cloudResizeObserver=null;
function fitCloudEmbed(){
  let doc;
  try{doc=cloudFrame.contentDocument;}catch{return;}
  const canvas=doc?.querySelector('#cloud');
  if(!doc?.body||!canvas||doc===cloudDocument)return;
  cloudDocument=doc;
  cloudResizeObserver?.disconnect();
  const fitHeight=()=>{
    if(doc!==cloudDocument)return;
    // Body height is intrinsic here; documentElement.scrollHeight includes the
    // iframe viewport and would prevent shrinking after a responsive reflow.
    const height=Math.ceil(doc.body.getBoundingClientRect().height)+2;
    if(height>2&&cloudFrame.style.height!==height+'px')cloudFrame.style.height=height+'px';
  };
  if(window.ResizeObserver){
    cloudResizeObserver=new window.ResizeObserver(()=>window.requestAnimationFrame(fitHeight));
    cloudResizeObserver.observe(doc.body);
  }else{window.addEventListener('resize',fitHeight);}
  canvas.addEventListener('wheel',event=>{
    // Stop the standalone canvas's unconditional zoom handler, while retaining
    // native scrolling. Ctrl/Command-wheel continues to its original zoom code.
    if(!event.ctrlKey&&!event.metaKey)event.stopImmediatePropagation();
  },{capture:true,passive:true});
  canvas.setAttribute('aria-label','Interactive 3D point clouds. Drag to orbit, shift-drag to pan, Ctrl or Command plus scroll to zoom. Arrow keys rotate; plus and minus zoom; Home resets the view. Ordinary scrolling moves the page.');
  const help=doc.querySelector('aside small');
  if(help){
    help.replaceChildren();
    ['Drag: orbit','Shift + drag: pan','Ctrl/⌘ + scroll: zoom','Scroll: move the page','Keyboard: arrows, +/−, Home'].forEach((line,i)=>{
      if(i)help.append(doc.createElement('br'));
      help.append(doc.createTextNode(line));
    });
  }
  const cloudHeading=doc.querySelector('h1');
  if(cloudHeading)cloudHeading.textContent='Aligned point clouds';
  const cloudCaption=doc.querySelector('footer p');
  if(cloudCaption)cloudCaption.textContent='Stereo sampled every fourth row and column; LiDAR restricted to the camera field of view.';
  const cloudAxes=doc.querySelector('footer small');
  if(cloudAxes?.firstChild?.nodeType===3)cloudAxes.firstChild.nodeValue='Axes: X right, Y down, Z forward. Units: metres. ';
  fitHeight();
}
cloudFrame.addEventListener('load',fitCloudEmbed);
fitCloudEmbed();
