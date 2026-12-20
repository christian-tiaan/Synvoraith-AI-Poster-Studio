const $=id=>document.getElementById(id);
const canvas=$('poster'),ctx=canvas.getContext('2d');
const sizes={portrait:[768,960],square:[900,900],landscape:[1200,628],story:[640,1136]};
const defaults={aiTopic:'Intelligent automation for modern businesses',headline:'AI THAT WORKS\nFOR YOUR BUSINESS',support:'Turn repetitive work into intelligent workflows.',footer:'SYNVORAITH AI  ·  INTELLIGENT AUTOMATION',concept:'Abstract glowing neural network with geometric pathways'};
let generated=false;
let templateEdit={rect:null,selecting:false,start:null,enabled:false,cloneSource:null,cloneMode:null,regions:[],activeRegion:-1};
const templateFiles={
 cybersecurity:'AI-Powered Cybersecurity Infographic.png',
 llm:'Build Your Own LLM Guide.png',
 edge:'Edge AI_ Intelligence at the Edge.png',
 'image-pixels':'Image Processing_ From Pixels to Insights.png',
 'image-insights':'Image Processing_ Turning Visual Data into Insights.png',
 translator:'Offline Voice Translator Infographic.webp'
};
const templateImages={};
let uploadedObjectUrl=null;
let imageLayers=[];
let activeImageLayer=-1;
let imageLayerGesture=null;
let layerObjectUrls=[];
let replaceSelectedImageLayer=false;
$('imageLayerUpload').addEventListener('click',event=>{if(event.isTrusted)replaceSelectedImageLayer=false;});
$('imageLayerUpload').addEventListener('change',event=>{const file=event.target.files?.[0];if(!file)return;if(!/^image\/(png|jpeg|webp)$/.test(file.type)){ $('imageLayerStatus').textContent='Choose a PNG, JPG, or WebP image.';return;}const url=URL.createObjectURL(file);layerObjectUrls.push(url);const img=new Image();img.onload=()=>{if(replaceSelectedImageLayer&&activeImageLayer>=0&&imageLayers[activeImageLayer]){const layer=imageLayers[activeImageLayer];layer.img=img;layer.name=file.name;$('imageLayerName').value=file.name;replaceSelectedImageLayer=false;$('imageLayerStatus').textContent='Selected image replaced. Its position and size were preserved.';}else{const maxW=canvas.width*.34,maxH=canvas.height*.34,scale=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight,1);imageLayers.push({img,x:(canvas.width-img.naturalWidth*scale)/2,y:(canvas.height-img.naturalHeight*scale)/2,w:img.naturalWidth*scale,h:img.naturalHeight*scale,name:file.name,opacity:1,rotation:0,visible:true,locked:false});activeImageLayer=imageLayers.length-1;$('imageLayerName').value=file.name;$('imageLayerStatus').textContent='Image layer added. Drag it on the poster; drag its bottom-right handle to resize.';}draw();};img.onerror=()=>{replaceSelectedImageLayer=false;$('imageLayerStatus').textContent='Could not load that image.';};img.src=url;});
$('imageLayerOpacity').addEventListener('input',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.opacity=Math.max(0,Math.min(1,Number(event.target.value)/100));$('imageLayerOpacityValue').textContent=event.target.value+'%';draw();});

$('imageLayerRotation').addEventListener('input',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.rotation=Number(event.target.value)||0;$('imageLayerRotationValue').textContent=layer.rotation+'°';draw();});
$('resetImageLayerRotation').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.rotation=0;$('imageLayerRotation').value=0;$('imageLayerRotationValue').textContent='0°';draw();});
$('replaceImageLayer').addEventListener('click',()=>{if(activeImageLayer<0||!imageLayers[activeImageLayer]){$('imageLayerStatus').textContent='Select an image layer on the poster first.';return;}replaceSelectedImageLayer=true;$('imageLayerUpload').click();});
$('removeImageLayer').addEventListener('click',()=>{if(activeImageLayer<0||!imageLayers[activeImageLayer]){$('imageLayerStatus').textContent='Select an image layer on the poster first.';return;}imageLayers.splice(activeImageLayer,1);activeImageLayer=-1;$('imageLayerStatus').textContent='Selected image layer removed.';draw();});
$('imageLayerForward').addEventListener('click',()=>{if(activeImageLayer<0||activeImageLayer>=imageLayers.length-1)return;[imageLayers[activeImageLayer],imageLayers[activeImageLayer+1]]=[imageLayers[activeImageLayer+1],imageLayers[activeImageLayer]];activeImageLayer++;$('imageLayerStatus').textContent='Selected image layer moved forward.';draw();});
$('imageLayerBackward').addEventListener('click',()=>{if(activeImageLayer<=0)return;[imageLayers[activeImageLayer],imageLayers[activeImageLayer-1]]=[imageLayers[activeImageLayer-1],imageLayers[activeImageLayer]];activeImageLayer--;$('imageLayerStatus').textContent='Selected image layer moved backward.';draw();});
$('imageUpload').addEventListener('change',event=>{
 const file=event.target.files?.[0];if(!file)return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){ $('imageAnalysisStatus').textContent='Please upload a PNG, JPG, or WebP image.';return; }
 if(uploadedObjectUrl)URL.revokeObjectURL(uploadedObjectUrl);
 uploadedObjectUrl=URL.createObjectURL(file);
 const img=new Image();
 img.onload=()=>{
  templateImages.uploaded=img;templateEditedImages.uploaded=null;
  let option=$('template').querySelector('option[value="uploaded"]');
  if(!option){option=document.createElement('option');option.value='uploaded';option.textContent='Uploaded image';$('template').appendChild(option);}
  $('template').value='uploaded';templateEdit={rect:null,selecting:false,start:null,enabled:false,cloneSource:null,cloneMode:null,regions:[],activeRegion:-1};
  detectedSections=[];activeDetectedSection=-1;templateScanCompleted=false;renderDetectedSections();draw();
  const sample=document.createElement('canvas'),sampleCtx=sample.getContext('2d',{willReadFrequently:true});
  const sampleScale=Math.min(1,256/Math.max(img.naturalWidth,img.naturalHeight));
  sample.width=Math.max(1,Math.round(img.naturalWidth*sampleScale));sample.height=Math.max(1,Math.round(img.naturalHeight*sampleScale));sampleCtx.drawImage(img,0,0,sample.width,sample.height);
  const pixels=sampleCtx.getImageData(0,0,sample.width,sample.height).data,counts=new Map();
  const step=Math.max(1,Math.floor(Math.sqrt(sample.width*sample.height/18000)));
  for(let y=0;y<sample.height;y+=step)for(let x=0;x<sample.width;x+=step){const i=(y*sample.width+x)*4;if(pixels[i+3]<180)continue;const hex='#'+[pixels[i],pixels[i+1],pixels[i+2]].map(v=>(Math.round(v/24)*24).toString(16).padStart(2,'0')).join('');counts.set(hex,(counts.get(hex)||0)+1);}
  const palette=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]).join(', ');
  $('imageAnalysisStatus').textContent='Image loaded ('+img.naturalWidth+' × '+img.naturalHeight+'). Main sampled colours: '+palette+'. Scan template text to extract editable text blocks; logos and pictures remain in the original artwork.';
  $('scanStatus').textContent='Uploaded image ready. Scan to detect text, then click a detected area to replace it.';
 };
 img.onerror=()=>{$('imageAnalysisStatus').textContent='Could not open that image. Try another PNG, JPG, or WebP file.';};
 img.src=uploadedObjectUrl;
});

const templateEditedImages={};
let detectedSections=[];
let activeDetectedSection=-1;
let templateScanCompleted=false;
Object.entries(templateFiles).forEach(([key,src])=>{const img=new Image();img.onload=()=>{templateImages[key]=img;if($('template').value===key)draw()};img.onerror=()=>{if($('template').value===key)$('generationStatus').textContent='Template image is not yet present in the published assets folder. The original custom generator remains available.'};img.src=src;});

function sectionColour(rect){
 const points=[[rect.x+3,rect.y+3],[rect.x+rect.w-3,rect.y+3],[rect.x+3,rect.y+rect.h-3],[rect.x+rect.w-3,rect.y+rect.h-3]];
 const sums=[0,0,0];let count=0;
 for(const [x,y] of points){const px=Math.max(0,Math.min(canvas.width-1,Math.round(x))),py=Math.max(0,Math.min(canvas.height-1,Math.round(y)));const p=ctx.getImageData(px,py,1,1).data;if(p[3]>0){sums[0]+=p[0];sums[1]+=p[1];sums[2]+=p[2];count++;}}
 return '#'+(count?sums.map(v=>Math.round(v/count)): [17,17,17]).map(v=>v.toString(16).padStart(2,'0')).join('');
}
async function waitForOpenCV(){
 if(window.cv?.then){
  try{window.cv=await window.cv;}catch(error){throw new Error('OpenCV failed to initialise: '+(error?.message||'unknown error'));}
 }
 if(window.cv?.Mat)return window.cv;
 await new Promise((resolve,reject)=>{let tries=0;const timer=setInterval(async()=>{
  if(window.cv?.then){try{window.cv=await window.cv;}catch(error){clearInterval(timer);reject(new Error('OpenCV failed to initialise'));return;}}
  if(window.cv?.Mat){clearInterval(timer);resolve();}
  else if(++tries>150){clearInterval(timer);reject(new Error('OpenCV did not finish loading'));}
 },200);});
 return window.cv;
}
async function inpaintPosterSection(templateKey,rect,wordBoxes=[]){
 const cv=await waitForOpenCV(),source=templateEditedImages[templateKey]||templateImages[templateKey];
 if(!source)throw new Error('Template image is unavailable');
 const src=cv.imread(source),gray=new cv.Mat(),mask=cv.Mat.zeros(src.rows,src.cols,cv.CV_8UC1),dst=new cv.Mat();
 try{
  cv.cvtColor(src,gray,cv.COLOR_RGBA2GRAY);
  let usable=0;
  for(const box of wordBoxes){
   const x0=Math.max(0,Math.floor(box.x-2)),y0=Math.max(0,Math.floor(box.y-2));
   const x1=Math.min(src.cols,Math.ceil(box.x+box.w+2)),y1=Math.min(src.rows,Math.ceil(box.y+box.h+2));
   if(x1-x0<3||y1-y0<3)continue;
   const roi=gray.roi(new cv.Rect(x0,y0,x1-x0,y1-y0)),binary=new cv.Mat(),inverse=new cv.Mat(),target=mask.roi(new cv.Rect(x0,y0,x1-x0,y1-y0));
   try{
    cv.threshold(roi,binary,0,255,cv.THRESH_BINARY+cv.THRESH_OTSU);
    cv.bitwise_not(binary,inverse);
    const white=cv.countNonZero(binary),black=cv.countNonZero(inverse);
    (white<black?binary:inverse).copyTo(target);
    usable++;
   }finally{roi.delete();binary.delete();inverse.delete();target.delete();}
  }
  if(!usable||cv.countNonZero(mask)===0){
   const x0=Math.max(0,Math.floor(rect.x-3)),y0=Math.max(0,Math.floor(rect.y-3));
   const x1=Math.min(src.cols-1,Math.ceil(rect.x+rect.w+3)),y1=Math.min(src.rows-1,Math.ceil(rect.y+rect.h+3));
   cv.rectangle(mask,new cv.Point(x0,y0),new cv.Point(x1,y1),new cv.Scalar(255),-1);
  }else{
   const kernel=cv.Mat.ones(3,3,cv.CV_8U);
   try{cv.dilate(mask,mask,kernel,new cv.Point(-1,-1),2);}finally{kernel.delete();}
  }
  cv.inpaint(src,mask,dst,Math.max(3,Math.min(7,Math.round(Math.min(rect.w,rect.h)*.045))),cv.INPAINT_TELEA);
  const temp=document.createElement('canvas');temp.width=src.cols;temp.height=src.rows;cv.imshow(temp,dst);
  const clean=new Image();clean.src=temp.toDataURL('image/png');
  await new Promise((resolve,reject)=>{clean.onload=resolve;clean.onerror=reject;});
  templateEditedImages[templateKey]=clean;draw();
 }finally{src.delete();gray.delete();mask.delete();dst.delete();}
}
function renderDetectedSections(){
 const host=$('detectedSections');if(!host)return;host.innerHTML='';const count=$('sectionCount');if(count)count.textContent=detectedSections.length+' found';
 if(!detectedSections.length){host.innerHTML='<p class="hint">'+(templateScanCompleted?'No readable text was found in this template. Try a clearer image or use manual selection below.':'No text sections detected yet. Scan the template to find editable text.')+'</p>';return;}
 detectedSections.forEach((section,index)=>{
  const button=document.createElement('button');button.type='button';button.className='detected-section'+(index===activeDetectedSection?' active':'');
  const number=document.createElement('span');number.className='section-number';number.textContent=String(index+1).padStart(2,'0');
  const copy=document.createElement('span');copy.className='section-copy';
  const title=document.createElement('strong');title.textContent=section.text;
  const meta=document.createElement('small');meta.textContent=Math.round(section.confidence)+'% OCR confidence · click to edit';
  copy.append(title,meta);button.append(number,copy);button.addEventListener('click',()=>activateDetectedSection(index));host.appendChild(button);
 });
}
async function activateDetectedSection(index){
 const section=detectedSections[index];if(!section)return;
 activeDetectedSection=index;
 let regionIndex=templateEdit.regions.findIndex(region=>region.detectedId===section.id);
 if(regionIndex<0){
  const rect={x:Math.max(0,section.rect.x-5),y:Math.max(0,section.rect.y-5),w:Math.min(canvas.width-section.rect.x+5,section.rect.w+10),h:Math.min(canvas.height-section.rect.y+5,section.rect.h+10)};
  $('generationStatus').textContent='Removing original lettering and rebuilding the poster background…';
  try{await inpaintPosterSection($('template').value,section.rect,section.words||[]);}catch(error){$('generationStatus').textContent='Could not reconstruct this text background: '+(error?.message||'image inpainting unavailable')+'. Try another section or use manual background cloning.';return;}
  const color=sectionColour(rect);
  templateEdit.regions.push({rect,cloneSource:null,headline:section.text,support:'',patchColor:color,textColor:'#ffffff',fontSize:String(Math.max(14,Math.round(rect.h*.62))),featherPercent:'7',textAlign:'left',offsetX:'0',offsetY:'0',detectedId:section.id,originalText:section.text,inpainted:true});
  regionIndex=templateEdit.regions.length-1;
 }else{
  const region=templateEdit.regions[regionIndex];
  $('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;$('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;$('templateFeather').value=region.featherPercent??7;$('templateTextAlign').value=region.textAlign??'left';$('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;
 }
 templateEdit.activeRegion=regionIndex;
 const region=templateEdit.regions[regionIndex];
 $('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;$('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;$('templateFeather').value=region.featherPercent??7;$('templateTextAlign').value=region.textAlign??'left';$('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;
 refreshRegionSelector();renderDetectedSections();draw();
 $('generationStatus').textContent='Editing detected section '+(index+1)+'. Replace its text, adjust styling, and preview the result.';
}
$('scanTemplate').addEventListener('click',async()=>{
 const key=$('template').value,img=templateImages[key];
 if(key==='custom'){ $('scanStatus').textContent='Upload an image or choose a supplied template before scanning.';return;}
 if(!img){$('scanStatus').textContent='Template image is still loading. Please try again in a moment.';return;}
 if(!window.Tesseract){$('scanStatus').textContent='Text scanner library did not load. Check your internet connection and reload the page.';return;}
 const button=$('scanTemplate');button.disabled=true;button.textContent='Scanning template…';templateScanCompleted=false;detectedSections=[];activeDetectedSection=-1;renderDetectedSections();
 try{
  $('scanStatus').textContent='Reading the template and locating text blocks…';
  const result=await Tesseract.recognize(img,'eng',{logger:m=>{if(m.status==='recognizing text')$('scanStatus').textContent='Scanning text: '+Math.round((m.progress||0)*100)+'%';}});
  const paragraphs=(result.data.paragraphs||[]).map((paragraph,i)=>{
   const lines=(paragraph.lines||[]).filter(line=>(line.text||'').trim());
   if(!lines.length)return null;
   const boxes=lines.map(line=>line.bbox),x0=Math.min(...boxes.map(box=>box.x0)),y0=Math.min(...boxes.map(box=>box.y0)),x1=Math.max(...boxes.map(box=>box.x1)),y1=Math.max(...boxes.map(box=>box.y1));
   const text=lines.map(line=>(line.text||'').trim()).join('\n').trim();
   const confidence=lines.reduce((sum,line)=>sum+(Number(line.confidence)||0),0)/lines.length;
   const words=lines.flatMap(line=>(line.words||[]).filter(word=>(word.text||'').trim()).map(word=>({x:word.bbox.x0,y:word.bbox.y0,w:word.bbox.x1-word.bbox.x0,h:word.bbox.y1-word.bbox.y0})));
   return {id:'ocr-'+i,text,confidence,words,rect:{x:x0,y:y0,w:x1-x0,h:y1-y0}};
  }).filter(section=>section&&section.text.length>1&&section.rect.w>8&&section.rect.h>5);
  const fallback=(result.data.lines||[]).map((line,i)=>({id:'ocr-line-'+i,text:(line.text||'').trim(),confidence:Number(line.confidence)||0,words:(line.words||[]).filter(word=>(word.text||'').trim()).map(word=>({x:word.bbox.x0,y:word.bbox.y0,w:word.bbox.x1-word.bbox.x0,h:word.bbox.y1-word.bbox.y0})),rect:{x:line.bbox.x0,y:line.bbox.y0,w:line.bbox.x1-line.bbox.x0,h:line.bbox.y1-line.bbox.y0}})).filter(line=>line.text.length>1&&line.rect.w>8&&line.rect.h>5);
  detectedSections=(fallback.length?fallback:paragraphs).sort((a,b)=>a.rect.y-b.rect.y||a.rect.x-b.rect.x);
  templateScanCompleted=true;
  renderDetectedSections();
  $('scanStatus').textContent=detectedSections.length?detectedSections.length+' editable text section(s) detected. Click a section in the poster or list to edit it.':'No readable text was detected. Try scanning again, check that the template is fully loaded, or use manual selection.';
 }catch(error){$('scanStatus').textContent='Scan failed: '+(error?.message||'OCR could not read this image')+'. You can still use manual selection.';}
 finally{button.disabled=false;button.textContent='Scan template & extract sections';}
});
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
function renderImageLayerOptions(){const select=$('imageLayerSelect'),previous=activeImageLayer;select.innerHTML='';imageLayers.forEach((layer,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=(index+1)+'. '+(layer.name||'Image layer '+(index+1))+(layer.visible===false?' · hidden':'')+(layer.locked?' · locked':'');select.appendChild(option);});select.disabled=imageLayers.length===0;if(previous>=0&&previous<imageLayers.length){activeImageLayer=previous;select.value=String(previous);}else{activeImageLayer=-1;select.value='';}}
$('duplicateImageLayer').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer before duplicating it.';return;}const copy={...layer,x:Math.min(canvas.width-layer.w,Math.max(0,layer.x+18)),y:Math.min(canvas.height-layer.h,Math.max(0,layer.y+18)),name:(layer.name||'Image layer')+' copy',visible:true,locked:false};imageLayers.splice(activeImageLayer+1,0,copy);activeImageLayer++;$('imageLayerName').value=copy.name;$('imageLayerVisible').checked=true;$('imageLayerLocked').checked=false;$('imageLayerOpacity').value=Math.round((copy.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(copy.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';$('imageLayerStatus').textContent='Image layer duplicated. Move the copy independently.';draw();});
$('renameImageLayer').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer before renaming it.';return;}const name=$('imageLayerName').value.trim();if(!name){$('imageLayerStatus').textContent='Enter a name for the selected image layer.';return;}layer.name=name;$('imageLayerStatus').textContent='Image layer renamed to '+name+'.';draw();});
$('imageLayerVisible').addEventListener('change',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.visible=event.target.checked;$('imageLayerStatus').textContent=layer.visible?'Selected layer is visible.':'Selected layer is hidden from the poster and PNG export.';draw();});
$('imageLayerLocked').addEventListener('change',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.locked=event.target.checked;$('imageLayerStatus').textContent=layer.locked?'Selected layer is locked against canvas movement and resizing.':'Selected layer is unlocked.';draw();});
$('imageLayerSelect').addEventListener('change',event=>{const index=Number(event.target.value);if(!Number.isInteger(index)||!imageLayers[index])return;activeImageLayer=index;const layer=imageLayers[index];$('imageLayerName').value=layer.name||'';$('imageLayerVisible').checked=layer.visible!==false;$('imageLayerLocked').checked=!!layer.locked;$('imageLayerVisible').checked=layer.visible!==false;$('imageLayerLocked').checked=!!layer.locked;$('imageLayerOpacity').value=Math.round((layer.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(layer.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';$('imageLayerStatus').textContent='Selected '+(layer.name||'image layer')+'. Drag it on the poster to reposition.';draw();});
function renderImageLayers(showGuides=true){
 imageLayers.forEach((layer,index)=>{if(layer.visible===false)return;const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,angle=(Number(layer.rotation)||0)*Math.PI/180;ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1;ctx.drawImage(layer.img,-layer.w/2,-layer.h/2,layer.w,layer.h);if(showGuides&&index===activeImageLayer){ctx.strokeStyle='#ff7a24';ctx.lineWidth=Math.max(2,Math.min(canvas.width,canvas.height)*.003);ctx.setLineDash([7,4]);ctx.strokeRect(-layer.w/2,-layer.h/2,layer.w,layer.h);ctx.setLineDash([]);ctx.fillStyle='#ff7a24';ctx.fillRect(layer.w/2-13,layer.h/2-13,13,13);}ctx.restore();});
}
function draw(showGuides=true){
 renderImageLayerOptions();
 let selected=$('template').value;
 let missingTemplate='';
 if(selected!=='custom'){
  const originalImg=templateImages[selected];
  const img=templateEditedImages[selected]||originalImg;
  if(!img){missingTemplate=selected;$('generationStatus').textContent='Template artwork is loading or unavailable. The editable design preview is shown for now.';}
  else{
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   $('dimensions').textContent=canvas.width+' × '+canvas.height+' · editable supplied template';
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const w=canvas.width,h=canvas.height,accent=$('accent').value||'#ff7a24';
   const renderRegion=region=>{
    const r=region.rect;if(!r)return;
    ctx.save();
    if(region.inpainted){ /* Original lettering has been removed from the poster pixels. */ }
    else if(region.cloneSource){
     const q=region.cloneSource,patch=document.createElement('canvas');
     patch.width=Math.max(1,Math.ceil(r.w));patch.height=Math.max(1,Math.ceil(r.h));
     const pctx=patch.getContext('2d');
     pctx.drawImage(img,q.x,q.y,q.w,q.h,0,0,patch.width,patch.height);
     const feather=Math.max(0,Math.min(patch.width,patch.height)*(Math.max(0,Math.min(25,Number(region.featherPercent??9)))/100));
     pctx.globalCompositeOperation='destination-in';
     const horizontal=pctx.createLinearGradient(0,0,patch.width,0);
     horizontal.addColorStop(0,0);horizontal.addColorStop(Math.min(.45,feather/patch.width),1);
     horizontal.addColorStop(Math.max(.55,1-feather/patch.width),1);horizontal.addColorStop(1,0);
     pctx.fillStyle=horizontal;pctx.fillRect(0,0,patch.width,patch.height);
     const vertical=pctx.createLinearGradient(0,0,0,patch.height);
     vertical.addColorStop(0,0);vertical.addColorStop(Math.min(.45,feather/patch.height),1);
     vertical.addColorStop(Math.max(.55,1-feather/patch.height),1);vertical.addColorStop(1,0);
     pctx.fillStyle=vertical;pctx.fillRect(0,0,patch.width,patch.height);
     pctx.globalCompositeOperation='source-over';
     ctx.drawImage(patch,r.x,r.y,r.w,r.h);
    }
    else{ctx.fillStyle=region.patchColor||'#111111';ctx.fillRect(r.x,r.y,r.w,r.h);}
    const pad=Math.max(8,Math.min(r.w,r.h)*.07),maxW=Math.max(20,r.w-pad*2);
    const align=['left','center','right'].includes(region.textAlign)?region.textAlign:'left';
    const anchorX=align==='left'?r.x+pad:align==='right'?r.x+r.w-pad:r.x+r.w/2;
    const offsetX=Math.max(-20,Math.min(20,Number(region.offsetX)||0))*r.w/100;
    const offsetY=Math.max(-20,Math.min(20,Number(region.offsetY)||0))*r.h/100;
    const textX=anchorX+offsetX;
    const head=(region.headline||'').trim().toUpperCase();
    const support=(region.support||'').trim();
    let fs=Math.max(8,Math.min(Number(region.fontSize)||36,r.h*.42));
    let ss=Math.max(7,Math.min(fs*.42,r.h*.16));
    let lines=[],supportLines=[];
    const availableH=Math.max(12,r.h-pad*2);
    const layout=()=>{
     lines=head?head.split('\n').flatMap(line=>wrap(line,maxW,'800 '+fs+'px Arial')):[];
     supportLines=support?wrap(support,maxW,'400 '+ss+'px Arial'):[];
     return lines.length*fs*1.08+(lines.length&&supportLines.length?ss*.55:0)+supportLines.length*ss*1.25;
    };
    let totalH=layout(),guard=0;
    while((totalH>availableH||lines.length>8||supportLines.length>8)&&fs>8&&guard++<120){
     fs=Math.max(8,fs-1);ss=Math.max(7,Math.min(fs*.42,r.h*.16));totalH=layout();
    }
    ctx.fillStyle=region.textColor||'#ffffff';ctx.font='800 '+fs+'px Arial';ctx.textBaseline='top';ctx.textAlign=align;
    let y=r.y+pad+offsetY;
    for(const line of lines){ctx.fillText(line,textX,y,maxW);y+=fs*1.08;}
    if(lines.length&&supportLines.length)y+=ss*.55;
    ctx.font='400 '+ss+'px Arial';
    for(const line of supportLines){ctx.fillText(line,textX,y+ss*.1,maxW);y+=ss*1.25;}
    ctx.textAlign='left';
    ctx.restore();
   };
   templateEdit.regions.forEach(renderRegion);
   renderImageLayers(showGuides);
   if(showGuides){
    templateEdit.regions.forEach((region,index)=>{
     const r=region.rect;if(!r)return;
     ctx.save();ctx.strokeStyle=index===templateEdit.activeRegion?accent:'#ffffff';ctx.lineWidth=Math.max(2,Math.min(w,h)*.003);ctx.setLineDash(index===templateEdit.activeRegion?[]:[8,6]);ctx.strokeRect(r.x,r.y,r.w,r.h);
     const tag='AREA '+(index+1);ctx.font='700 '+Math.max(11,Math.min(18,w*.018))+'px Arial';const tw=ctx.measureText(tag).width+14,th=Math.max(22,w*.028);
     ctx.setLineDash([]);ctx.fillStyle=index===templateEdit.activeRegion?accent:'#333333';ctx.fillRect(r.x,Math.max(0,r.y-th),tw,th);ctx.fillStyle='#ffffff';ctx.textBaseline='middle';ctx.fillText(tag,r.x+7,Math.max(0,r.y-th)+th/2);ctx.restore();
    });
   }
   if(templateEdit.rect&&templateEdit.selecting){const s=templateEdit.rect;ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=Math.max(2,Math.min(w,h)*.004);ctx.setLineDash([Math.max(6,w*.012),Math.max(4,w*.008)]);ctx.strokeRect(s.x,s.y,s.w,s.h);ctx.restore();}
   if(showGuides&&detectedSections.length){detectedSections.forEach((section,index)=>{const r=section.rect,active=index===activeDetectedSection,already=templateEdit.regions.some(region=>region.detectedId===section.id);if(already&&!active)return;ctx.save();ctx.fillStyle=active?'rgba(255,122,36,.14)':'rgba(255,160,90,.055)';ctx.strokeStyle=active?'#ff7a24':'rgba(255,164,105,.88)';ctx.lineWidth=active?Math.max(3,w*.004):Math.max(1.5,w*.002);ctx.setLineDash(active?[]:[Math.max(5,w*.009),Math.max(3,w*.005)]);ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeRect(r.x,r.y,r.w,r.h);ctx.setLineDash([]);const tag=String(index+1).padStart(2,'0');ctx.font='700 '+Math.max(11,Math.min(18,w*.018))+'px Arial';const tw=ctx.measureText(tag).width+12,th=Math.max(21,w*.027),ty=Math.max(0,r.y-th);ctx.fillStyle=active?'#ff7a24':'#70452e';ctx.fillRect(r.x,ty,tw,th);ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(tag,r.x+6,ty+th/2);ctx.restore();});}
  ctx.textBaseline='alphabetic';
   $('generationStatus').textContent=templateEdit.regions.length?' '+templateEdit.regions.length+' replacement area(s) saved. Select another area or edit the latest one.':'Template loaded unchanged. Click “Select text area”, then drag over the exact text you want to replace.';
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
 renderImageLayers(showGuides);
}
document.querySelectorAll('input,textarea,select').forEach(el=>el.addEventListener('input',()=>{generated=false;const i=templateEdit.activeRegion;if(i>=0&&templateEdit.regions[i]){const r=templateEdit.regions[i];r.headline=$('headline').value;r.support=$('support').value;r.patchColor=$('patchColor').value;r.textColor=$('templateTextColor').value;r.fontSize=$('templateFontSize').value;r.featherPercent=$('templateFeather').value;r.textAlign=$('templateTextAlign').value;r.offsetX=$('templateOffsetX').value;r.offsetY=$('templateOffsetY').value;}draw()}));
$('restoreOriginalPoster').addEventListener('click',()=>{const key=$('template').value;delete templateEditedImages[key];templateEdit.regions=[];templateEdit.activeRegion=-1;refreshRegionSelector();draw();$('generationStatus').textContent='Original poster restored. Scan and select sections again to edit.';});
$('template').addEventListener('change',()=>{generated=false;Object.keys(templateEditedImages).forEach(key=>delete templateEditedImages[key]);templateEdit={rect:null,selecting:false,start:null,enabled:false,pickColor:false,cloneSource:null,cloneMode:null,regions:[],activeRegion:-1};detectedSections=[];activeDetectedSection=-1;templateScanCompleted=false;renderDetectedSections();$('scanStatus').textContent='Template changed. Scan this template to detect its text sections.';refreshRegionSelector();draw();});
$('editTemplateArea').addEventListener('click',()=>{templateEdit.cloneSource=null;templateEdit.cloneMode=null;templateEdit.enabled=true;$('generationStatus').textContent='Drag across the exact text area on the poster that you want to replace. The original artwork outside the selection stays untouched.';canvas.style.cursor='crosshair';});
$('samplePatchColor').addEventListener('click',()=>{templateEdit.pickColor=true;templateEdit.enabled=false;canvas.style.cursor='crosshair';$('generationStatus').textContent='Click a clean background spot on the poster to sample its colour for the replacement cover.';});
$('cloneTemplateArea').addEventListener('click',()=>{if($('template').value==='custom'){ $('generationStatus').textContent='Choose one of the supplied templates before cloning its background.';return;}templateEdit={...templateEdit,rect:null,selecting:false,start:null,enabled:true,pickColor:false,cloneSource:null,cloneMode:'source'};canvas.style.cursor='crosshair';$('generationStatus').textContent='Step 1 of 2: drag over a clean nearby background patch to copy its texture.';draw();});
$('clearTemplateEdit').addEventListener('click',()=>{templateEdit={rect:null,selecting:false,start:null,enabled:false,pickColor:false,cloneSource:null,cloneMode:null,regions:[],activeRegion:-1};canvas.style.cursor='default';refreshRegionSelector();draw();$('generationStatus').textContent='Replacement area cleared. The original template is restored.';});
$('removeLastTemplateArea').addEventListener('click',()=>{templateEdit.regions.pop();templateEdit.activeRegion=templateEdit.regions.length-1;refreshRegionSelector();const r=templateEdit.regions[templateEdit.activeRegion];if(r){$('headline').value=r.headline;$('support').value=r.support;$('patchColor').value=r.patchColor;$('templateTextColor').value=r.textColor;$('templateFontSize').value=r.fontSize;$('templateFeather').value=r.featherPercent??9;$('templateTextAlign').value=r.textAlign??'left';$('templateOffsetX').value=r.offsetX??0;$('templateOffsetY').value=r.offsetY??0;}draw();$('generationStatus').textContent=templateEdit.regions.length?'Last replacement area removed. '+templateEdit.regions.length+' area(s) remain.':'All replacement areas removed.';});
$('removeSelectedTemplateArea').addEventListener('click',()=>{
 const index=templateEdit.activeRegion;
 if(index<0||index>=templateEdit.regions.length){$('generationStatus').textContent='Select a saved text area before removing it.';return;}
 templateEdit.regions.splice(index,1);
 templateEdit.activeRegion=Math.min(index,templateEdit.regions.length-1);
 const region=templateEdit.regions[templateEdit.activeRegion];
 if(region){
  $('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;
  $('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;
  $('templateFeather').value=region.featherPercent??9;$('templateTextAlign').value=region.textAlign??'left';
  $('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;
 }
 refreshRegionSelector();draw();
 $('generationStatus').textContent=region?'Selected text area removed. Now editing text area '+(templateEdit.activeRegion+1)+'.': 'Selected text area removed. No saved areas remain.';
});
function refreshRegionSelector(){
 const select=$('savedRegionSelect');if(!select)return;
 select.innerHTML='';
 if(!templateEdit.regions.length){const option=document.createElement('option');option.value='-1';option.textContent='No saved areas yet';select.appendChild(option);select.disabled=true;return;}
 templateEdit.regions.forEach((region,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent='Text area '+(index+1);select.appendChild(option);});
 select.disabled=false;select.value=String(templateEdit.activeRegion);
}
$('savedRegionSelect').addEventListener('change',()=>{const index=Number($('savedRegionSelect').value),region=templateEdit.regions[index];if(!region)return;templateEdit.activeRegion=index;$('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;$('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;$('templateFeather').value=region.featherPercent??9;$('templateTextAlign').value=region.textAlign??'left';$('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;draw();$('generationStatus').textContent='Editing saved text area '+(index+1)+'. Changes will apply to this area only.';});
function canvasPoint(e){const b=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(canvas.width,(e.clientX-b.left)*canvas.width/b.width)),y:Math.max(0,Math.min(canvas.height,(e.clientY-b.top)*canvas.height/b.height))};}
canvas.addEventListener('pointerdown',e=>{const p=canvasPoint(e);const layerHit=imageLayers.map((layer,index)=>{const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,a=-(Number(layer.rotation)||0)*Math.PI/180,dx=p.x-cx,dy=p.y-cy,lx=dx*Math.cos(a)-dy*Math.sin(a)+layer.w/2,ly=dx*Math.sin(a)+dy*Math.cos(a)+layer.h/2;return {layer,index,lx,ly};}).reverse().find(item=>item.layer.visible!==false&&item.lx>=0&&item.lx<=item.layer.w&&item.ly>=0&&item.ly<=item.layer.h);if(layerHit){activeImageLayer=layerHit.index;$('imageLayerName').value=layerHit.layer.name||'';$('imageLayerVisible').checked=layerHit.layer.visible!==false;$('imageLayerLocked').checked=!!layerHit.layer.locked;$('imageLayerOpacity').value=Math.round((layerHit.layer.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(layerHit.layer.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';canvas.focus({preventScroll:true});const l=layerHit.layer;if(l.locked){draw();$('imageLayerStatus').textContent='This image layer is locked. Unlock it to move or resize.';return;}const resize=layerHit.lx>=l.w-24&&layerHit.ly>=l.h-24;imageLayerGesture={index:layerHit.index,resize,start:p,original:{x:l.x,y:l.y,w:l.w,h:l.h,rotation:Number(l.rotation)||0}};canvas.setPointerCapture(e.pointerId);draw();$('imageLayerStatus').textContent=resize?'Resizing selected image layer.':'Moving selected image layer.';return;}if($('template').value==='custom')return;if(!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const hit=detectedSections.map((section,index)=>({section,index,area:section.rect.w*section.rect.h})).filter(item=>p.x>=item.section.rect.x&&p.x<=item.section.rect.x+item.section.rect.w&&p.y>=item.section.rect.y&&p.y<=item.section.rect.y+item.section.rect.h).sort((a,b)=>a.area-b.area)[0]?.index??-1;if(hit>=0){activateDetectedSection(hit);return;}}if(templateEdit.pickColor){const x=Math.max(0,Math.min(canvas.width-1,Math.round(p.x))),y=Math.max(0,Math.min(canvas.height-1,Math.round(p.y)));const pixel=ctx.getImageData(x,y,1,1).data;$('patchColor').value='#'+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,'0')).join('');templateEdit.pickColor=false;canvas.style.cursor='default';$('generationStatus').textContent='Cover colour sampled. Now select the text area you want to replace.';return;}if(!templateEdit.enabled)return;templateEdit.start=p;templateEdit.selecting=true;templateEdit.rect={x:p.x,y:p.y,w:1,h:1};canvas.setPointerCapture(e.pointerId);draw();});
canvas.addEventListener('pointermove',e=>{if(imageLayerGesture){const p=canvasPoint(e),g=imageLayerGesture,l=imageLayers[g.index];if(!l)return;const screenDx=p.x-g.start.x,screenDy=p.y-g.start.y,angle=-(g.original.rotation||0)*Math.PI/180,dx=screenDx*Math.cos(angle)-screenDy*Math.sin(angle),dy=screenDx*Math.sin(angle)+screenDy*Math.cos(angle);if(g.resize){const ratioX=(g.original.w+dx)/g.original.w,ratioY=(g.original.h+dy)/g.original.h,ratio=Math.max(.05,Math.abs(ratioX-1)>=Math.abs(ratioY-1)?ratioX:ratioY),limit=Math.min((canvas.width-g.original.x)/g.original.w,(canvas.height-g.original.y)/g.original.h);const scale=Math.min(ratio,limit);l.w=Math.max(12,g.original.w*scale);l.h=Math.max(12,g.original.h*scale);}else{l.x=Math.max(0,Math.min(canvas.width-l.w,g.original.x+dx));l.y=Math.max(0,Math.min(canvas.height-l.h,g.original.y+dy));}draw();return;}if(!templateEdit.selecting&&!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const p=canvasPoint(e);const hit=detectedSections.some(section=>p.x>=section.rect.x&&p.x<=section.rect.x+section.rect.w&&p.y>=section.rect.y&&p.y<=section.rect.y+section.rect.h);canvas.style.cursor=hit?'pointer':'default';return;}if(!templateEdit.selecting)return;const p=canvasPoint(e),a=templateEdit.start;templateEdit.rect={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.max(1,Math.abs(p.x-a.x)),h:Math.max(1,Math.abs(p.y-a.y))};draw();});
canvas.addEventListener('pointerup',()=>{if(imageLayerGesture){imageLayerGesture=null;$('imageLayerStatus').textContent='Image layer position saved. Download PNG to export the composition.';return;}if(!templateEdit.selecting)return;templateEdit.selecting=false;if(templateEdit.cloneMode==='source'){if(!templateEdit.rect||templateEdit.rect.w<8||templateEdit.rect.h<8){templateEdit.rect=null;templateEdit.enabled=true;$('generationStatus').textContent='Choose a larger clean background patch. Try again.';draw();return;}templateEdit.cloneSource={...templateEdit.rect};templateEdit.rect=null;templateEdit.cloneMode='target';templateEdit.enabled=true;$('generationStatus').textContent='Step 2 of 2: drag over the text area to replace.';}else{const region={rect:{...templateEdit.rect},cloneSource:templateEdit.cloneSource?{...templateEdit.cloneSource}:null,headline:$('headline').value,support:$('support').value,patchColor:$('patchColor').value,textColor:$('templateTextColor').value,fontSize:$('templateFontSize').value,featherPercent:$('templateFeather').value,textAlign:$('templateTextAlign').value,offsetX:$('templateOffsetX').value,offsetY:$('templateOffsetY').value};templateEdit.regions.push(region);templateEdit.activeRegion=templateEdit.regions.length-1;refreshRegionSelector();templateEdit.rect=null;templateEdit.cloneSource=null;templateEdit.cloneMode=null;templateEdit.enabled=false;canvas.style.cursor='default';$('generationStatus').textContent='Replacement area '+templateEdit.regions.length+' saved. Edit its text or add another area.';}draw();});
canvas.addEventListener('pointercancel',()=>{if(imageLayerGesture){imageLayerGesture=null;draw();return;}if(!templateEdit.selecting)return;templateEdit.selecting=false;templateEdit.rect=null;templateEdit.enabled=false;templateEdit.cloneMode=null;canvas.style.cursor='default';draw();$('generationStatus').textContent='Selection cancelled. Start the selection again.';});


canvas.addEventListener('keydown',event=>{
 if(activeImageLayer>=0&&imageLayers[activeImageLayer]){
  const layer=imageLayers[activeImageLayer],step=event.shiftKey?10:1;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace'].includes(event.key)){
   event.preventDefault();
   if(event.key==='Delete'||event.key==='Backspace'){imageLayers.splice(activeImageLayer,1);activeImageLayer=-1;$('imageLayerStatus').textContent='Selected image layer removed.';}
   else{layer.x=Math.max(0,Math.min(canvas.width-layer.w,layer.x+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0)));layer.y=Math.max(0,Math.min(canvas.height-layer.h,layer.y+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0)));$('imageLayerStatus').textContent='Image layer moved. Hold Shift for larger steps.';}
   draw();return;
  }
 }
 if($('template').value==='custom'||!detectedSections.length)return;
 if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Enter'].includes(event.key))event.preventDefault();
 if(event.key==='ArrowDown'||event.key==='ArrowRight'){
  activeDetectedSection=activeDetectedSection<0?0:(activeDetectedSection+1)%detectedSections.length;
  renderDetectedSections();draw();
 }else if(event.key==='ArrowUp'||event.key==='ArrowLeft'){
  activeDetectedSection=activeDetectedSection<0?detectedSections.length-1:(activeDetectedSection-1+detectedSections.length)%detectedSections.length;
  renderDetectedSections();draw();
 }else if(event.key==='Enter'){
  activateDetectedSection(activeDetectedSection<0?0:activeDetectedSection);
 }
});

$('generate').addEventListener('click',()=>{const topic=$('aiTopic').value.trim();if(!topic){$('generationStatus').textContent='Please enter a poster topic first.';$('aiTopic').focus();return}
 if(!generated){$('headline').value=titleFromPrompt(topic);$('support').value='A fresh visual direction for '+topic.toLowerCase()+'.';$('concept').value=/plant|farm|agri|nature|green|forest|coco|leaf|earth|climate/i.test(topic)?'Organic botanical illustration and natural forms':/event|music|concert|party|festival|launch/i.test(topic)?'Dynamic event poster with radiant stage geometry':/education|learn|school|study|book|course/i.test(topic)?'Modern editorial learning illustration':'Abstract geometric illustration inspired by '+topic;}
 generated=true;draw();$('generationStatus').textContent='Poster generated from your prompt. You can now edit the headline, supporting text, colours and layout, then export PNG.'});
$('reset').addEventListener('click',()=>{Object.entries(defaults).forEach(([id,value])=>$(id).value=value);$('format').value='portrait';$('layout').value='bold';$('theme').value='midnight';$('accent').value='#ff7a24';generated=false;$('generationStatus').textContent='Reset complete. Enter a topic and select Generate poster.';draw()});
$('export').addEventListener('click',()=>{draw(false);const a=document.createElement('a');a.download=$('template').value==='custom'?'synvoraith-poster.png':'synvoraith-'+$('template').value+'-template.png';a.href=canvas.toDataURL('image/png');a.click();$('generationStatus').textContent='PNG export started.'});
draw();{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer before renaming it.';return;}const name=$('imageLayerName').value.trim();if(!name){$('imageLayerStatus').textContent='Enter a name for the selected image layer.';return;}layer.name=name;$('imageLayerStatus').textContent='Image layer renamed to '+name+'.';draw();});
$('imageLayerVisible').addEventListener('change',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.visible=event.target.checked;$('imageLayerStatus').textContent=layer.visible?'Selected layer is visible.':'Selected layer is hidden from the poster and PNG export.';draw();});
$('imageLayerLocked').addEventListener('change',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.locked=event.target.checked;$('imageLayerStatus').textContent=layer.locked?'Selected layer is locked against canvas movement and resizing.':'Selected layer is unlocked.';draw();});
$('imageLayerSelect').addEventListener('change',event=>{const index=Number(event.target.value);if(!Number.isInteger(index)||!imageLayers[index])return;activeImageLayer=index;const layer=imageLayers[index];$('imageLayerName').value=layer.name||'';$('imageLayerVisible').checked=layer.visible!==false;$('imageLayerLocked').checked=!!layer.locked;$('imageLayerVisible').checked=layer.visible!==false;$('imageLayerLocked').checked=!!layer.locked;$('imageLayerOpacity').value=Math.round((layer.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(layer.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';$('imageLayerStatus').textContent='Selected '+(layer.name||'image layer')+'. Drag it on the poster to reposition.';draw();});
function renderImageLayers(showGuides=true){
 imageLayers.forEach((layer,index)=>{if(layer.visible===false)return;const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,angle=(Number(layer.rotation)||0)*Math.PI/180;ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1;ctx.drawImage(layer.img,-layer.w/2,-layer.h/2,layer.w,layer.h);if(showGuides&&index===activeImageLayer){ctx.strokeStyle='#ff7a24';ctx.lineWidth=Math.max(2,Math.min(canvas.width,canvas.height)*.003);ctx.setLineDash([7,4]);ctx.strokeRect(-layer.w/2,-layer.h/2,layer.w,layer.h);ctx.setLineDash([]);ctx.fillStyle='#ff7a24';ctx.fillRect(layer.w/2-13,layer.h/2-13,13,13);}ctx.restore();});
}
function draw(showGuides=true){
 renderImageLayerOptions();
 let selected=$('template').value;
 let missingTemplate='';
 if(selected!=='custom'){
  const originalImg=templateImages[selected];
  const img=templateEditedImages[selected]||originalImg;
  if(!img){missingTemplate=selected;$('generationStatus').textContent='Template artwork is loading or unavailable. The editable design preview is shown for now.';}
  else{
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   $('dimensions').textContent=canvas.width+' × '+canvas.height+' · editable supplied template';
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const w=canvas.width,h=canvas.height,accent=$('accent').value||'#ff7a24';
   const renderRegion=region=>{
    const r=region.rect;if(!r)return;
    ctx.save();
    if(region.inpainted){ /* Original lettering has been removed from the poster pixels. */ }
    else if(region.cloneSource){
     const q=region.cloneSource,patch=document.createElement('canvas');
     patch.width=Math.max(1,Math.ceil(r.w));patch.height=Math.max(1,Math.ceil(r.h));
     const pctx=patch.getContext('2d');
     pctx.drawImage(img,q.x,q.y,q.w,q.h,0,0,patch.width,patch.height);
     const feather=Math.max(0,Math.min(patch.width,patch.height)*(Math.max(0,Math.min(25,Number(region.featherPercent??9)))/100));
     pctx.globalCompositeOperation='destination-in';
     const horizontal=pctx.createLinearGradient(0,0,patch.width,0);
     horizontal.addColorStop(0,0);horizontal.addColorStop(Math.min(.45,feather/patch.width),1);
     horizontal.addColorStop(Math.max(.55,1-feather/patch.width),1);horizontal.addColorStop(1,0);
     pctx.fillStyle=horizontal;pctx.fillRect(0,0,patch.width,patch.height);
     const vertical=pctx.createLinearGradient(0,0,0,patch.height);
     vertical.addColorStop(0,0);vertical.addColorStop(Math.min(.45,feather/patch.height),1);
     vertical.addColorStop(Math.max(.55,1-feather/patch.height),1);vertical.addColorStop(1,0);
     pctx.fillStyle=vertical;pctx.fillRect(0,0,patch.width,patch.height);
     pctx.globalCompositeOperation='source-over';
     ctx.drawImage(patch,r.x,r.y,r.w,r.h);
    }
    else{ctx.fillStyle=region.patchColor||'#111111';ctx.fillRect(r.x,r.y,r.w,r.h);}
    const pad=Math.max(8,Math.min(r.w,r.h)*.07),maxW=Math.max(20,r.w-pad*2);
    const align=['left','center','right'].includes(region.textAlign)?region.textAlign:'left';
    const anchorX=align==='left'?r.x+pad:align==='right'?r.x+r.w-pad:r.x+r.w/2;
    const offsetX=Math.max(-20,Math.min(20,Number(region.offsetX)||0))*r.w/100;
    const offsetY=Math.max(-20,Math.min(20,Number(region.offsetY)||0))*r.h/100;
    const textX=anchorX+offsetX;
    const head=(region.headline||'').trim().toUpperCase();
    const support=(region.support||'').trim();
    let fs=Math.max(8,Math.min(Number(region.fontSize)||36,r.h*.42));
    let ss=Math.max(7,Math.min(fs*.42,r.h*.16));
    let lines=[],supportLines=[];
    const availableH=Math.max(12,r.h-pad*2);
    const layout=()=>{
     lines=head?head.split('\n').flatMap(line=>wrap(line,maxW,'800 '+fs+'px Arial')):[];
     supportLines=support?wrap(support,maxW,'400 '+ss+'px Arial'):[];
     return lines.length*fs*1.08+(lines.length&&supportLines.length?ss*.55:0)+supportLines.length*ss*1.25;
    };
    let totalH=layout(),guard=0;
    while((totalH>availableH||lines.length>8||supportLines.length>8)&&fs>8&&guard++<120){
     fs=Math.max(8,fs-1);ss=Math.max(7,Math.min(fs*.42,r.h*.16));totalH=layout();
    }
    ctx.fillStyle=region.textColor||'#ffffff';ctx.font='800 '+fs+'px Arial';ctx.textBaseline='top';ctx.textAlign=align;
    let y=r.y+pad+offsetY;
    for(const line of lines){ctx.fillText(line,textX,y,maxW);y+=fs*1.08;}
    if(lines.length&&supportLines.length)y+=ss*.55;
    ctx.font='400 '+ss+'px Arial';
    for(const line of supportLines){ctx.fillText(line,textX,y+ss*.1,maxW);y+=ss*1.25;}
    ctx.textAlign='left';
    ctx.restore();
   };
   templateEdit.regions.forEach(renderRegion);
   renderImageLayers(showGuides);
   if(showGuides){
    templateEdit.regions.forEach((region,index)=>{
     const r=region.rect;if(!r)return;
     ctx.save();ctx.strokeStyle=index===templateEdit.activeRegion?accent:'#ffffff';ctx.lineWidth=Math.max(2,Math.min(w,h)*.003);ctx.setLineDash(index===templateEdit.activeRegion?[]:[8,6]);ctx.strokeRect(r.x,r.y,r.w,r.h);
     const tag='AREA '+(index+1);ctx.font='700 '+Math.max(11,Math.min(18,w*.018))+'px Arial';const tw=ctx.measureText(tag).width+14,th=Math.max(22,w*.028);
     ctx.setLineDash([]);ctx.fillStyle=index===templateEdit.activeRegion?accent:'#333333';ctx.fillRect(r.x,Math.max(0,r.y-th),tw,th);ctx.fillStyle='#ffffff';ctx.textBaseline='middle';ctx.fillText(tag,r.x+7,Math.max(0,r.y-th)+th/2);ctx.restore();
    });
   }
   if(templateEdit.rect&&templateEdit.selecting){const s=templateEdit.rect;ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=Math.max(2,Math.min(w,h)*.004);ctx.setLineDash([Math.max(6,w*.012),Math.max(4,w*.008)]);ctx.strokeRect(s.x,s.y,s.w,s.h);ctx.restore();}
   if(showGuides&&detectedSections.length){detectedSections.forEach((section,index)=>{const r=section.rect,active=index===activeDetectedSection,already=templateEdit.regions.some(region=>region.detectedId===section.id);if(already&&!active)return;ctx.save();ctx.fillStyle=active?'rgba(255,122,36,.14)':'rgba(255,160,90,.055)';ctx.strokeStyle=active?'#ff7a24':'rgba(255,164,105,.88)';ctx.lineWidth=active?Math.max(3,w*.004):Math.max(1.5,w*.002);ctx.setLineDash(active?[]:[Math.max(5,w*.009),Math.max(3,w*.005)]);ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeRect(r.x,r.y,r.w,r.h);ctx.setLineDash([]);const tag=String(index+1).padStart(2,'0');ctx.font='700 '+Math.max(11,Math.min(18,w*.018))+'px Arial';const tw=ctx.measureText(tag).width+12,th=Math.max(21,w*.027),ty=Math.max(0,r.y-th);ctx.fillStyle=active?'#ff7a24':'#70452e';ctx.fillRect(r.x,ty,tw,th);ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(tag,r.x+6,ty+th/2);ctx.restore();});}
  ctx.textBaseline='alphabetic';
   $('generationStatus').textContent=templateEdit.regions.length?' '+templateEdit.regions.length+' replacement area(s) saved. Select another area or edit the latest one.':'Template loaded unchanged. Click “Select text area”, then drag over the exact text you want to replace.';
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
 renderImageLayers(showGuides);
}
document.querySelectorAll('input,textarea,select').forEach(el=>el.addEventListener('input',()=>{generated=false;const i=templateEdit.activeRegion;if(i>=0&&templateEdit.regions[i]){const r=templateEdit.regions[i];r.headline=$('headline').value;r.support=$('support').value;r.patchColor=$('patchColor').value;r.textColor=$('templateTextColor').value;r.fontSize=$('templateFontSize').value;r.featherPercent=$('templateFeather').value;r.textAlign=$('templateTextAlign').value;r.offsetX=$('templateOffsetX').value;r.offsetY=$('templateOffsetY').value;}draw()}));
$('restoreOriginalPoster').addEventListener('click',()=>{const key=$('template').value;delete templateEditedImages[key];templateEdit.regions=[];templateEdit.activeRegion=-1;refreshRegionSelector();draw();$('generationStatus').textContent='Original poster restored. Scan and select sections again to edit.';});
$('template').addEventListener('change',()=>{generated=false;Object.keys(templateEditedImages).forEach(key=>delete templateEditedImages[key]);templateEdit={rect:null,selecting:false,start:null,enabled:false,pickColor:false,cloneSource:null,cloneMode:null,regions:[],activeRegion:-1};detectedSections=[];activeDetectedSection=-1;templateScanCompleted=false;renderDetectedSections();$('scanStatus').textContent='Template changed. Scan this template to detect its text sections.';refreshRegionSelector();draw();});
$('editTemplateArea').addEventListener('click',()=>{templateEdit.cloneSource=null;templateEdit.cloneMode=null;templateEdit.enabled=true;$('generationStatus').textContent='Drag across the exact text area on the poster that you want to replace. The original artwork outside the selection stays untouched.';canvas.style.cursor='crosshair';});
$('samplePatchColor').addEventListener('click',()=>{templateEdit.pickColor=true;templateEdit.enabled=false;canvas.style.cursor='crosshair';$('generationStatus').textContent='Click a clean background spot on the poster to sample its colour for the replacement cover.';});
$('cloneTemplateArea').addEventListener('click',()=>{if($('template').value==='custom'){ $('generationStatus').textContent='Choose one of the supplied templates before cloning its background.';return;}templateEdit={...templateEdit,rect:null,selecting:false,start:null,enabled:true,pickColor:false,cloneSource:null,cloneMode:'source'};canvas.style.cursor='crosshair';$('generationStatus').textContent='Step 1 of 2: drag over a clean nearby background patch to copy its texture.';draw();});
$('clearTemplateEdit').addEventListener('click',()=>{templateEdit={rect:null,selecting:false,start:null,enabled:false,pickColor:false,cloneSource:null,cloneMode:null,regions:[],activeRegion:-1};canvas.style.cursor='default';refreshRegionSelector();draw();$('generationStatus').textContent='Replacement area cleared. The original template is restored.';});
$('removeLastTemplateArea').addEventListener('click',()=>{templateEdit.regions.pop();templateEdit.activeRegion=templateEdit.regions.length-1;refreshRegionSelector();const r=templateEdit.regions[templateEdit.activeRegion];if(r){$('headline').value=r.headline;$('support').value=r.support;$('patchColor').value=r.patchColor;$('templateTextColor').value=r.textColor;$('templateFontSize').value=r.fontSize;$('templateFeather').value=r.featherPercent??9;$('templateTextAlign').value=r.textAlign??'left';$('templateOffsetX').value=r.offsetX??0;$('templateOffsetY').value=r.offsetY??0;}draw();$('generationStatus').textContent=templateEdit.regions.length?'Last replacement area removed. '+templateEdit.regions.length+' area(s) remain.':'All replacement areas removed.';});
$('removeSelectedTemplateArea').addEventListener('click',()=>{
 const index=templateEdit.activeRegion;
 if(index<0||index>=templateEdit.regions.length){$('generationStatus').textContent='Select a saved text area before removing it.';return;}
 templateEdit.regions.splice(index,1);
 templateEdit.activeRegion=Math.min(index,templateEdit.regions.length-1);
 const region=templateEdit.regions[templateEdit.activeRegion];
 if(region){
  $('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;
  $('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;
  $('templateFeather').value=region.featherPercent??9;$('templateTextAlign').value=region.textAlign??'left';
  $('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;
 }
 refreshRegionSelector();draw();
 $('generationStatus').textContent=region?'Selected text area removed. Now editing text area '+(templateEdit.activeRegion+1)+'.': 'Selected text area removed. No saved areas remain.';
});
function refreshRegionSelector(){
 const select=$('savedRegionSelect');if(!select)return;
 select.innerHTML='';
 if(!templateEdit.regions.length){const option=document.createElement('option');option.value='-1';option.textContent='No saved areas yet';select.appendChild(option);select.disabled=true;return;}
 templateEdit.regions.forEach((region,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent='Text area '+(index+1);select.appendChild(option);});
 select.disabled=false;select.value=String(templateEdit.activeRegion);
}
$('savedRegionSelect').addEventListener('change',()=>{const index=Number($('savedRegionSelect').value),region=templateEdit.regions[index];if(!region)return;templateEdit.activeRegion=index;$('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;$('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;$('templateFeather').value=region.featherPercent??9;$('templateTextAlign').value=region.textAlign??'left';$('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;draw();$('generationStatus').textContent='Editing saved text area '+(index+1)+'. Changes will apply to this area only.';});
function canvasPoint(e){const b=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(canvas.width,(e.clientX-b.left)*canvas.width/b.width)),y:Math.max(0,Math.min(canvas.height,(e.clientY-b.top)*canvas.height/b.height))};}
canvas.addEventListener('pointerdown',e=>{const p=canvasPoint(e);const layerHit=imageLayers.map((layer,index)=>{const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,a=-(Number(layer.rotation)||0)*Math.PI/180,dx=p.x-cx,dy=p.y-cy,lx=dx*Math.cos(a)-dy*Math.sin(a)+layer.w/2,ly=dx*Math.sin(a)+dy*Math.cos(a)+layer.h/2;return {layer,index,lx,ly};}).reverse().find(item=>item.layer.visible!==false&&item.lx>=0&&item.lx<=item.layer.w&&item.ly>=0&&item.ly<=item.layer.h);if(layerHit){activeImageLayer=layerHit.index;$('imageLayerName').value=layerHit.layer.name||'';$('imageLayerVisible').checked=layerHit.layer.visible!==false;$('imageLayerLocked').checked=!!layerHit.layer.locked;$('imageLayerOpacity').value=Math.round((layerHit.layer.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(layerHit.layer.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';canvas.focus({preventScroll:true});const l=layerHit.layer;if(l.locked){draw();$('imageLayerStatus').textContent='This image layer is locked. Unlock it to move or resize.';return;}const resize=layerHit.lx>=l.w-24&&layerHit.ly>=l.h-24;imageLayerGesture={index:layerHit.index,resize,start:p,original:{x:l.x,y:l.y,w:l.w,h:l.h,rotation:Number(l.rotation)||0}};canvas.setPointerCapture(e.pointerId);draw();$('imageLayerStatus').textContent=resize?'Resizing selected image layer.':'Moving selected image layer.';return;}if($('template').value==='custom')return;if(!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const hit=detectedSections.map((section,index)=>({section,index,area:section.rect.w*section.rect.h})).filter(item=>p.x>=item.section.rect.x&&p.x<=item.section.rect.x+item.section.rect.w&&p.y>=item.section.rect.y&&p.y<=item.section.rect.y+item.section.rect.h).sort((a,b)=>a.area-b.area)[0]?.index??-1;if(hit>=0){activateDetectedSection(hit);return;}}if(templateEdit.pickColor){const x=Math.max(0,Math.min(canvas.width-1,Math.round(p.x))),y=Math.max(0,Math.min(canvas.height-1,Math.round(p.y)));const pixel=ctx.getImageData(x,y,1,1).data;$('patchColor').value='#'+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,'0')).join('');templateEdit.pickColor=false;canvas.style.cursor='default';$('generationStatus').textContent='Cover colour sampled. Now select the text area you want to replace.';return;}if(!templateEdit.enabled)return;templateEdit.start=p;templateEdit.selecting=true;templateEdit.rect={x:p.x,y:p.y,w:1,h:1};canvas.setPointerCapture(e.pointerId);draw();});
canvas.addEventListener('pointermove',e=>{if(imageLayerGesture){const p=canvasPoint(e),g=imageLayerGesture,l=imageLayers[g.index];if(!l)return;const screenDx=p.x-g.start.x,screenDy=p.y-g.start.y,angle=-(g.original.rotation||0)*Math.PI/180,dx=screenDx*Math.cos(angle)-screenDy*Math.sin(angle),dy=screenDx*Math.sin(angle)+screenDy*Math.cos(angle);if(g.resize){const ratioX=(g.original.w+dx)/g.original.w,ratioY=(g.original.h+dy)/g.original.h,ratio=Math.max(.05,Math.abs(ratioX-1)>=Math.abs(ratioY-1)?ratioX:ratioY),limit=Math.min((canvas.width-g.original.x)/g.original.w,(canvas.height-g.original.y)/g.original.h);const scale=Math.min(ratio,limit);l.w=Math.max(12,g.original.w*scale);l.h=Math.max(12,g.original.h*scale);}else{l.x=Math.max(0,Math.min(canvas.width-l.w,g.original.x+dx));l.y=Math.max(0,Math.min(canvas.height-l.h,g.original.y+dy));}draw();return;}if(!templateEdit.selecting&&!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const p=canvasPoint(e);const hit=detectedSections.some(section=>p.x>=section.rect.x&&p.x<=section.rect.x+section.rect.w&&p.y>=section.rect.y&&p.y<=section.rect.y+section.rect.h);canvas.style.cursor=hit?'pointer':'default';return;}if(!templateEdit.selecting)return;const p=canvasPoint(e),a=templateEdit.start;templateEdit.rect={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.max(1,Math.abs(p.x-a.x)),h:Math.max(1,Math.abs(p.y-a.y))};draw();});
canvas.addEventListener('pointerup',()=>{if(imageLayerGesture){imageLayerGesture=null;$('imageLayerStatus').textContent='Image layer position saved. Download PNG to export the composition.';return;}if(!templateEdit.selecting)return;templateEdit.selecting=false;if(templateEdit.cloneMode==='source'){if(!templateEdit.rect||templateEdit.rect.w<8||templateEdit.rect.h<8){templateEdit.rect=null;templateEdit.enabled=true;$('generationStatus').textContent='Choose a larger clean background patch. Try again.';draw();return;}templateEdit.cloneSource={...templateEdit.rect};templateEdit.rect=null;templateEdit.cloneMode='target';templateEdit.enabled=true;$('generationStatus').textContent='Step 2 of 2: drag over the text area to replace.';}else{const region={rect:{...templateEdit.rect},cloneSource:templateEdit.cloneSource?{...templateEdit.cloneSource}:null,headline:$('headline').value,support:$('support').value,patchColor:$('patchColor').value,textColor:$('templateTextColor').value,fontSize:$('templateFontSize').value,featherPercent:$('templateFeather').value,textAlign:$('templateTextAlign').value,offsetX:$('templateOffsetX').value,offsetY:$('templateOffsetY').value};templateEdit.regions.push(region);templateEdit.activeRegion=templateEdit.regions.length-1;refreshRegionSelector();templateEdit.rect=null;templateEdit.cloneSource=null;templateEdit.cloneMode=null;templateEdit.enabled=false;canvas.style.cursor='default';$('generationStatus').textContent='Replacement area '+templateEdit.regions.length+' saved. Edit its text or add another area.';}draw();});
canvas.addEventListener('pointercancel',()=>{if(imageLayerGesture){imageLayerGesture=null;draw();return;}if(!templateEdit.selecting)return;templateEdit.selecting=false;templateEdit.rect=null;templateEdit.enabled=false;templateEdit.cloneMode=null;canvas.style.cursor='default';draw();$('generationStatus').textContent='Selection cancelled. Start the selection again.';});


canvas.addEventListener('keydown',event=>{
 if(activeImageLayer>=0&&imageLayers[activeImageLayer]){
  const layer=imageLayers[activeImageLayer],step=event.shiftKey?10:1;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace'].includes(event.key)){
   event.preventDefault();
   if(event.key==='Delete'||event.key==='Backspace'){imageLayers.splice(activeImageLayer,1);activeImageLayer=-1;$('imageLayerStatus').textContent='Selected image layer removed.';}
   else{layer.x=Math.max(0,Math.min(canvas.width-layer.w,layer.x+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0)));layer.y=Math.max(0,Math.min(canvas.height-layer.h,layer.y+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0)));$('imageLayerStatus').textContent='Image layer moved. Hold Shift for larger steps.';}
   draw();return;
  }
 }
 if($('template').value==='custom'||!detectedSections.length)return;
 if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft','Enter'].includes(event.key))event.preventDefault();
 if(event.key==='ArrowDown'||event.key==='ArrowRight'){
  activeDetectedSection=activeDetectedSection<0?0:(activeDetectedSection+1)%detectedSections.length;
  renderDetectedSections();draw();
 }else if(event.key==='ArrowUp'||event.key==='ArrowLeft'){
  activeDetectedSection=activeDetectedSection<0?detectedSections.length-1:(activeDetectedSection-1+detectedSections.length)%detectedSections.length;
  renderDetectedSections();draw();
 }else if(event.key==='Enter'){
  activateDetectedSection(activeDetectedSection<0?0:activeDetectedSection);
 }
});

$('generate').addEventListener('click',()=>{const topic=$('aiTopic').value.trim();if(!topic){$('generationStatus').textContent='Please enter a poster topic first.';$('aiTopic').focus();return}
 if(!generated){$('headline').value=titleFromPrompt(topic);$('support').value='A fresh visual direction for '+topic.toLowerCase()+'.';$('concept').value=/plant|farm|agri|nature|green|forest|coco|leaf|earth|climate/i.test(topic)?'Organic botanical illustration and natural forms':/event|music|concert|party|festival|launch/i.test(topic)?'Dynamic event poster with radiant stage geometry':/education|learn|school|study|book|course/i.test(topic)?'Modern editorial learning illustration':'Abstract geometric illustration inspired by '+topic;}
 generated=true;draw();$('generationStatus').textContent='Poster generated from your prompt. You can now edit the headline, supporting text, colours and layout, then export PNG.'});
$('reset').addEventListener('click',()=>{Object.entries(defaults).forEach(([id,value])=>$(id).value=value);$('format').value='portrait';$('layout').value='bold';$('theme').value='midnight';$('accent').value='#ff7a24';generated=false;$('generationStatus').textContent='Reset complete. Enter a topic and select Generate poster.';draw()});
$('export').addEventListener('click',()=>{draw(false);const a=document.createElement('a');a.download=$('template').value==='custom'?'synvoraith-poster.png':'synvoraith-'+$('template').value+'-template.png';a.href=canvas.toDataURL('image/png');a.click();$('generationStatus').textContent='PNG export started.'});
draw();