const $=id=>document.getElementById(id);
const canvas=$('poster'),ctx=canvas.getContext('2d');
const sizes={portrait:[768,960],square:[900,900],landscape:[1200,628],story:[640,1136]};
const defaults={aiTopic:'Intelligent automation for modern businesses',headline:'AI THAT WORKS\nFOR YOUR BUSINESS',support:'Turn repetitive work into intelligent workflows.',footer:'SYNVORAITH AI  ·  INTELLIGENT AUTOMATION',concept:'Abstract glowing neural network with geometric pathways'};
let generated=false;
const templateFiles={
 cybersecurity:'AI-Powered Cybersecurity Infographic.png',
 llm:'Build Your Own LLM Guide.png',
 edge:'Edge AI_ Intelligence at the Edge.png',
 'image-pixels':'Image Processing_ From Pixels to Insights.png',
 'image-insights':'Image Processing_ Turning Visual Data into Insights.png',
 translator:'Offline Voice Translator Infographic.webp'
};
const templateImages={};
Object.entries(templateFiles).forEach(([key,src])=>{const img=new Image();img.onload=()=>{templateImages[key]=img;if($('template').value===key)draw()};img.onerror=()=>{if($('template').value===key)$('generationStatus').textContent='Template image is not yet present in the published assets folder. The original custom generator remains available.'};img.src=src;});
function hashText(value){let h=2166136261;for(const ch of value)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
function makeRng(seed){let x=seed;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
function wrap(text,maxWidth,font){ctx.font=font;const words=text.split(/\s+/),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);return lines}
function titleFromPrompt(topic){let clean=topic.replace(/[.!?]+$/,'').replace(/\s+/g,' ').trim();if(clean.length>48){const words=clean.split(' '),lines=[];let line='';for(const word of words){if((line+' '+word).trim().length>22&&line){lines.push(line);line=word}else line=(line+' '+word).trim()}if(line)lines.push(line);return lines.slice(0,3).join('\n').toUpperCase()}return clean.toUpperCase()}
function drawMotif(topic,w,h,accent,rand){
 const t=topic.toLowerCase(),cx=w*.76,cy=h*.34,r=Math.min(w,h)*.24;
 ctx.save();ctx.strokeStyle=accent;ctx.fillStyle=accent;ctx.lineWidth=Math.max(2,w*.003);ctx.globalAlpha=.5;
 if(/plant|farm|agri|nature|green|forest|coco|leaf|earth|climate/.test(t)){
  for(let i=0;i<5;i++){ctx.save();ctx.translate(cx,cy);ctx.rotate((i-2)*.38);ctx.beginPath();ctx.ellipse(0,-r*.5,r*.19,r*.48,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-r*.92);ctx.lineTo(0,-r*.1);ctx.stroke();ctx.restore()}
  ctx.beginPath();ctx.arc(cx,cy+r*.55,r*.5,Math.PI,Math.PI*2);ctx.stroke();
 }else if(/event|music|concert|party|festival|launch/.test(t)){
  for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(cx,cy,r*(.3+i*.2),0,Math.PI*2);ctx.stroke()}
  for(let i=0;i<24;i++){const a=i*Math.PI/12,rr=r*(.5+rand()*.65);ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*.25,cy+Math.sin(a)*r*.25);ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);ctx.stroke()}
 }else if(/education|learn|school|study|book|course/.test(t)){
  ctx.strokeRect(cx-r*.58,cy-r*.42,r*1.16,r*.84);ctx.beginPath();ctx.moveTo(cx,cy-r*.4);ctx.lineTo(cx,cy+r*.4);ctx.moveTo(cx-r*.42,cy-r*.18);ctx.lineTo(cx-r*.12,cy-r*.18);ctx.moveTo(cx+r*.12,cy-r*.18);ctx.lineTo(cx+r*.42,cy-r*.18);ctx.stroke();
 }else if(/health|medical|care|hospital|fitness|wellness/.test(t)){
  ctx.beginPath();ctx.arc(cx,cy,r*.72,0,Math.PI*2);ctx.stroke();ctx.fillRect(cx-r*.12,cy-r*.48,r*.24,r*.96);ctx.fillRect(cx-r*.48,cy-r*.12,r*.96,r*.24);
 }else if(/food|coffee|restaurant|cook|coco|product/.test(t)){
  ctx.beginPath();ctx.arc(cx,cy,r*.62,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,r*.42,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(cx-r*.8,cy-r*.8);ctx.lineTo(cx+r*.8,cy+r*.8);ctx.stroke();
 }else{
  const rings=6+Math.floor(rand()*4);for(let i=0;i<rings;i++){const rr=r*(.3+i*.13);ctx.beginPath();ctx.arc(cx,cy,rr,i*.17,Math.PI*(1.55+rand()*.35)+i*.17);ctx.stroke()}
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;ctx.globalAlpha=.25+rand()*.5;ctx.beginPath();ctx.arc(x,y,Math.max(2,w*.006),0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=.2;for(let i=0;i<12;i++){ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+(rand()-.5)*r*2.4,cy+(rand()-.5)*r*2.4);ctx.stroke()}
 }
 ctx.restore();
}
function draw(){
 let selected=$('template').value;
 let missingTemplate='';
 if(selected!=='custom'){
  const img=templateImages[selected];
  if(!img){missingTemplate=selected;$('generationStatus').textContent='Template artwork is loading or unavailable. The editable design preview is shown for now.';}
  else{
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   $('dimensions').textContent=canvas.width+' × '+canvas.height+' · editable supplied template';
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const w=canvas.width,h=canvas.height,left=w*.065,panelTop=h*.70,panelHeight=h-panelTop;
   const accent=$('accent').value||'#ff7a24';
   ctx.fillStyle='rgba(8,10,12,0.88)';ctx.fillRect(0,panelTop,w,panelHeight);
   ctx.fillStyle=accent;ctx.fillRect(left,panelTop+h*.018,w*.13,Math.max(5,h*.006));
   const head=$('headline').value.trim().toUpperCase();
   let fs=Math.round(w*.052);
   ctx.font='800 '+fs+'px Arial';
   let lines=head.split('\\n').flatMap(line=>wrap(line,w*.87,'800 '+fs+'px Arial'));
   while(lines.length*fs*1.08>panelHeight*.48&&fs>18){fs-=2;lines=head.split('\\n').flatMap(line=>wrap(line,w*.87,'800 '+fs+'px Arial'));}
   ctx.fillStyle='#fff';ctx.font='800 '+fs+'px Arial';ctx.textBaseline='top';
   let y=panelTop+panelHeight*.12;
   for(const line of lines.slice(0,3)){ctx.fillText(line,left,y);y+=fs*1.08;}
   const support=$('support').value.trim(),ss=Math.round(w*.022);
   ctx.font='400 '+ss+'px Arial';ctx.fillStyle='#dedede';
   for(const line of wrap(support,w*.86,'400 '+ss+'px Arial').slice(0,2)){ctx.fillText(line,left,y+ss*.45);y+=ss*1.3;}
   ctx.fillStyle=accent;ctx.font='700 '+Math.round(w*.017)+'px Arial';
   ctx.fillText($('footer').value.toUpperCase(),left,h*.96);
   ctx.textBaseline='alphabetic';
   $('generationStatus').textContent='Template selected. Edit the headline, supporting message, brand footer, and accent colour; changes appear in the preview.';
   return;
  }
 }
 const [w,h]=sizes[$('format').value];canvas.width=w;canvas.height=h;$('dimensions').textContent=w+' × '+h;
 const fallbackStyles={
  cybersecurity:{bg:'#111315',accent:'#ff6b24',layout:'split',tag:'CYBERSECURITY / DEFEND THE DIGITAL FRONTIER'},
  llm:{bg:'#17120f',accent:'#ff9a36',layout:'bold',tag:'BUILD YOUR OWN / LANGUAGE MODEL'},
  edge:{bg:'#101416',accent:'#f3a12b',layout:'minimal',tag:'EDGE AI / INTELLIGENCE AT THE EDGE'},
  'image-pixels':{bg:'#17120f',accent:'#ffc04d',layout:'split',tag:'IMAGE PROCESSING / FROM PIXELS TO INSIGHTS'},
  'image-insights':{bg:'#1b1410',accent:'#ff7a24',layout:'bold',tag:'IMAGE PROCESSING / TURNING VISUAL DATA INTO INSIGHTS'},
  translator:{bg:'#101416',accent:'#e8a23a',layout:'minimal',tag:'OFFLINE VOICE TRANSLATOR / SPEAK WITHOUT BORDERS'}
 };
 const fallback=fallbackStyles[missingTemplate];
 const theme=fallback?'midnight':$('theme').value,accent=fallback?fallback.accent:$('accent').value,bg=fallback?fallback.bg:theme==='warm'?'#f2e9dc':theme==='orange'?'#8e3516':'#101316';
 const fg=theme==='warm'?'#191714':'#f8f4ee',muted=theme==='warm'?'#625b53':'#b7b7b7';
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const topic=(missingTemplate?missingTemplate+' ':'')+($('aiTopic').value.trim()||'Creative ideas'),activeLayout=fallback?fallback.layout:$('layout').value,rand=makeRng(hashText(topic+'|'+activeLayout+'|'+$('format').value));
 drawMotif(topic,w,h,accent,rand);
 const left=w*.075,max=w*.82,split=activeLayout==='split';
 ctx.fillStyle=accent;ctx.fillRect(left,h*.075,w*.12,Math.max(4,h*.006));
 ctx.fillStyle=muted;ctx.font='700 '+Math.round(w*.018)+'px Arial';ctx.fillText('SYNVORAITH  /  IDEAS INTO IMPACT',left,h*.12);
 const concept=fallback?fallback.tag:$('concept').value.trim();ctx.fillStyle=accent;ctx.font='700 '+Math.round(w*.015)+'px Arial';ctx.fillText(concept.toUpperCase().slice(0,72),left,h*.19);
 let fs=Math.round(w*(activeLayout==='minimal'?.07:.08));
 let headline=$('headline').value.toUpperCase().split('\n').flatMap(s=>wrap(s,max,'800 '+fs+'px Arial'));
 while(headline.length*fs*1.08>h*.36&&fs>20){fs-=2;headline=$('headline').value.toUpperCase().split('\n').flatMap(s=>wrap(s,max,'800 '+fs+'px Arial'))}
 ctx.fillStyle=fg;ctx.font='800 '+fs+'px Arial';ctx.textBaseline='top';
 let y=split?h*.56:h*.35;for(const line of headline){ctx.fillText(line,left,y);y+=fs*1.08}
 ctx.fillStyle=muted;const supportSize=Math.round(w*.027);ctx.font='400 '+supportSize+'px Arial';y+=h*.035;
 for(const line of wrap($('support').value,max,'400 '+supportSize+'px Arial').slice(0,4)){ctx.fillText(line,left,y);y+=Math.round(w*.04)}
 ctx.strokeStyle=accent;ctx.globalAlpha=.85;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left,h*.88);ctx.lineTo(w*.92,h*.88);ctx.stroke();ctx.globalAlpha=1;
 ctx.fillStyle=fg;ctx.font='700 '+Math.round(w*.019)+'px Arial';ctx.fillText($('footer').value.toUpperCase(),left,h*.91);
 ctx.fillStyle=muted;ctx.font='400 '+Math.round(w*.015)+'px Arial';ctx.fillText('CREATED WITH SYNVORAITH AI POSTER STUDIO',left,h*.95);ctx.textBaseline='alphabetic';
}
document.querySelectorAll('input,textarea,select').forEach(el=>el.addEventListener('input',()=>{generated=false;draw()}));
$('template').addEventListener('change',()=>{generated=false;draw();});
$('generate').addEventListener('click',()=>{const topic=$('aiTopic').value.trim();if(!topic){$('generationStatus').textContent='Please enter a poster topic first.';$('aiTopic').focus();return}
 if(!generated){$('headline').value=titleFromPrompt(topic);$('support').value='A fresh visual direction for '+topic.toLowerCase()+'.';$('concept').value=/plant|farm|agri|nature|green|forest|coco|leaf|earth|climate/i.test(topic)?'Organic botanical illustration and natural forms':/event|music|concert|party|festival|launch/i.test(topic)?'Dynamic event poster with radiant stage geometry':/education|learn|school|study|book|course/i.test(topic)?'Modern editorial learning illustration':'Abstract geometric illustration inspired by '+topic;}
 generated=true;draw();$('generationStatus').textContent='Poster generated from your prompt. You can now edit the headline, supporting text, colours and layout, then export PNG.'});
$('reset').addEventListener('click',()=>{Object.entries(defaults).forEach(([id,value])=>$(id).value=value);$('format').value='portrait';$('layout').value='bold';$('theme').value='midnight';$('accent').value='#ff7a24';generated=false;$('generationStatus').textContent='Reset complete. Enter a topic and select Generate poster.';draw()});
$('export').addEventListener('click',()=>{draw();const a=document.createElement('a');a.download=$('template').value==='custom'?'synvoraith-poster.png':'synvoraith-'+$('template').value+'-template.png';a.href=canvas.toDataURL('image/png');a.click();$('generationStatus').textContent='PNG export started.'});
draw();