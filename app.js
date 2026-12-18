const $=id=>document.getElementById(id);
const canvas=$('poster'),ctx=canvas.getContext('2d');
const sizes={portrait:[768,960],square:[900,900],landscape:[1200,628],story:[640,1136]};
const defaults={aiTopic:'Intelligent automation for modern businesses',headline:'AI THAT WORKS\nFOR YOUR BUSINESS',support:'Turn repetitive work into intelligent workflows.',footer:'SYNVORAITH AI  ·  INTELLIGENT AUTOMATION',concept:'Abstract glowing neural network with geometric pathways'};
function hashText(value){let h=2166136261;for(const ch of value)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
function wrap(text,maxWidth,font){ctx.font=font;const words=text.split(/\s+/),lines=[];let line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);return lines}
function draw(){
 const [w,h]=sizes[$('format').value];canvas.width=w;canvas.height=h;$('dimensions').textContent=w+' × '+h;
 const theme=$('theme').value,accent=$('accent').value;
 const bg=theme==='warm'?'#f2e9dc':theme==='orange'?'#8e3516':'#101316';
 const fg=theme==='warm'?'#191714':'#f8f4ee',muted=theme==='warm'?'#625b53':'#b7b7b7';
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 const topic=$('aiTopic').value.trim()||'Creative ideas';const seed=hashText(topic),rand=()=>{let x=seed;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}(); 
 const split=$('layout').value==='split',cx=(split?.70:.77)*w+(rand()-.5)*w*.07,cy=h*(.34+rand()*.09),radius=Math.min(w,h)*(.23+rand()*.06);
 ctx.save();ctx.strokeStyle=accent;ctx.globalAlpha=.36;ctx.lineWidth=Math.max(1,w/500);
 const rings=6+Math.floor(rand()*4);
 for(let i=0;i<rings;i++){const r=radius*(.34+i*.13);ctx.beginPath();ctx.arc(cx,cy,r,i*.17,Math.PI*(1.55+rand()*.35)+i*.17);ctx.stroke()}
 for(let i=0;i<20;i++){const angle=i*Math.PI*2/20,x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius;ctx.fillStyle=accent;ctx.globalAlpha=.35+rand()*.45;ctx.beginPath();ctx.arc(x,y,Math.max(2,w/260),0,Math.PI*2);ctx.fill()}
 for(let i=0;i<12;i++){const x=cx+(rand()-.5)*radius*2.4,y=cy+(rand()-.5)*radius*2.4;ctx.globalAlpha=.12;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.stroke()}
 ctx.restore();
 const left=w*.075,max=w*.82;
 ctx.fillStyle=accent;ctx.fillRect(left,h*.075,w*.12,Math.max(4,h*.006));
 ctx.fillStyle=muted;ctx.font='700 '+Math.round(w*.018)+'px Arial';ctx.fillText('SYNVORAITH  /  IDEAS INTO IMPACT',left,h*.12);
 ctx.fillStyle=accent;ctx.font='700 '+Math.round(w*.017)+'px Arial';ctx.fillText(topic.toUpperCase().slice(0,75),left,h*.19);
 let fs=Math.round(w*( $('layout').value==='minimal'?.072:.082));
 let headline=$('headline').value.toUpperCase().split('\n').flatMap(s=>wrap(s,max,'800 '+fs+'px Arial'));
 while(headline.length*fs*1.08>h*.36&&fs>20){fs-=2;headline=$('headline').value.toUpperCase().split('\n').flatMap(s=>wrap(s,max,'800 '+fs+'px Arial'))}
 ctx.fillStyle=fg;ctx.font='800 '+fs+'px Arial';ctx.textBaseline='top';
 let y=split?h*.57:h*.34;for(const line of headline){ctx.fillText(line,left,y);y+=fs*1.08}
 ctx.fillStyle=muted;const supportSize=Math.round(w*.027);ctx.font='400 '+supportSize+'px Arial';y+=h*.035;
 for(const line of wrap($('support').value,max,'400 '+supportSize+'px Arial').slice(0,4)){ctx.fillText(line,left,y);y+=Math.round(w*.04)}
 ctx.strokeStyle=accent;ctx.globalAlpha=.8;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left,h*.88);ctx.lineTo(w*.92,h*.88);ctx.stroke();ctx.globalAlpha=1;
 ctx.fillStyle=fg;ctx.font='700 '+Math.round(w*.019)+'px Arial';ctx.fillText($('footer').value.toUpperCase(),left,h*.91);
 ctx.fillStyle=muted;ctx.font='400 '+Math.round(w*.015)+'px Arial';ctx.fillText('CREATED WITH SYNVORAITH AI POSTER STUDIO',left,h*.95);
 ctx.textBaseline='alphabetic';
}
document.querySelectorAll('input,textarea,select').forEach(el=>el.addEventListener('input',draw));
$('generate').addEventListener('click',()=>{const topic=$('aiTopic').value.trim();if(!topic){$('generationStatus').textContent='Please enter a poster topic first.';$('aiTopic').focus();return}draw();$('generationStatus').textContent='Poster generated from “'+topic+'”. Edit the text or design, then select Export PNG.'});
$('reset').addEventListener('click',()=>{Object.entries(defaults).forEach(([id,value])=>$(id).value=value);$('format').value='portrait';$('layout').value='bold';$('theme').value='midnight';$('accent').value='#ff7a24';$('generationStatus').textContent='Poster reset. Enter a topic and select Generate poster.';draw()});
$('export').addEventListener('click',()=>{draw();const a=document.createElement('a');a.download='synvoraith-poster.png';a.href=canvas.toDataURL('image/png');a.click();$('generationStatus').textContent='PNG export started.'});
draw();