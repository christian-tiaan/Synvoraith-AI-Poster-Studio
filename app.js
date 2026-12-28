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
let extractImageMode=false;
let lassoExtractMode=false;
let lassoPoints=[];
let sampleBackgroundMode=false;
let foregroundAssistMode='';
let foregroundAssistDrawing=false;
let foregroundAssistLastPoint=null;
let foregroundAssistMarks=[];
let foregroundSampleCanvas=null;
let edgeRepairMode='';let edgeRepairDrawing=false;let edgeRepairLast=null;
function edgeRepairLocalPoint(p,layer){const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,angle=-(Number(layer.rotation)||0)*Math.PI/180,dx=p.x-cx,dy=p.y-cy;let x=dx*Math.cos(angle)-dy*Math.sin(angle)+layer.w/2,y=dx*Math.sin(angle)+dy*Math.cos(angle)+layer.h/2;if(layer.flipX)x=layer.w-x;if(layer.flipY)y=layer.h-y;return{x:x/layer.w*(layer.img.naturalWidth||layer.img.width),y:y/layer.h*(layer.img.naturalHeight||layer.img.height)};}
function paintEdgeRepair(layer,from,to){if(!layer||layer.locked)return false;const source=layer.edgeRepairOriginal||layer.img;if(!layer.edgeRepairOriginal){const backup=document.createElement('canvas');backup.width=source.naturalWidth||source.width;backup.height=source.naturalHeight||source.height;backup.getContext('2d').drawImage(source,0,0);layer.edgeRepairOriginal=backup;}
 let target=layer.img;if(!(target instanceof HTMLCanvasElement)){const copy=document.createElement('canvas');copy.width=target.naturalWidth||target.width;copy.height=target.naturalHeight||target.height;copy.getContext('2d').drawImage(target,0,0);target=copy;layer.img=target;}const c=target.getContext('2d'),radius=Math.max(1,Number($('edgeRepairBrushSize').value)||18)/2,scale=Math.min(target.width/layer.w,target.height/layer.h),r=radius*scale;c.save();c.lineCap='round';c.lineJoin='round';c.lineWidth=r*2;c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.strokeStyle='#fff';if(edgeRepairMode==='erase'){c.globalCompositeOperation='destination-out';c.stroke();}else{const mask=document.createElement('canvas');mask.width=target.width;mask.height=target.height;const mc=mask.getContext('2d');mc.lineCap='round';mc.lineJoin='round';mc.lineWidth=r*2;mc.strokeStyle='#fff';mc.beginPath();mc.moveTo(from.x,from.y);mc.lineTo(to.x,to.y);mc.stroke();const patch=document.createElement('canvas');patch.width=target.width;patch.height=target.height;const pc=patch.getContext('2d');pc.drawImage(layer.edgeRepairOriginal,0,0);pc.globalCompositeOperation='destination-in';pc.drawImage(mask,0,0);c.globalCompositeOperation='source-over';c.drawImage(patch,0,0);}c.restore();return true;}
$('edgeRepairRestore').addEventListener('click',()=>{edgeRepairMode='restore';edgeRepairDrawing=false;canvas.style.cursor='crosshair';$('imageLayerStatus').textContent='Restore brush active: paint over the selected cutout to recover original pixels.';});
$('edgeRepairErase').addEventListener('click',()=>{edgeRepairMode='erase';edgeRepairDrawing=false;canvas.style.cursor='crosshair';$('imageLayerStatus').textContent='Erase brush active: paint over the selected layer to make pixels transparent.';});
$('edgeRepairStop').addEventListener('click',()=>{edgeRepairMode='';edgeRepairDrawing=false;edgeRepairLast=null;canvas.style.cursor='default';$('imageLayerStatus').textContent='Edge repair brush stopped.';draw();});
$('undoEdgeRepair').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer?.edgeRepairOriginal){$('imageLayerStatus').textContent='No edge-repair changes to undo.';return;}layer.img=layer.edgeRepairOriginal;delete layer.edgeRepairOriginal;edgeRepairMode='';edgeRepairDrawing=false;canvas.style.cursor='default';$('imageLayerStatus').textContent='Edge repair undone; the original layer pixels are restored.';draw();});
$('edgeRepairBrushSize').addEventListener('input',e=>{$('edgeRepairBrushSizeValue').textContent=e.target.value+' px';});

function detectVisualRegionCandidates(source){
 const sample=document.createElement('canvas'),maxSide=240,scale=Math.min(1,maxSide/Math.max(source.naturalWidth,source.naturalHeight));
 sample.width=Math.max(24,Math.round(source.naturalWidth*scale));sample.height=Math.max(24,Math.round(source.naturalHeight*scale));
 const sampleCtx=sample.getContext('2d',{willReadFrequently:true});sampleCtx.drawImage(source,0,0,sample.width,sample.height);
 const pixels=sampleCtx.getImageData(0,0,sample.width,sample.height).data,w=sample.width,h=sample.height,gray=new Float32Array(w*h);
 for(let i=0;i<w*h;i++){const p=i*4;gray[i]=.299*pixels[p]+.587*pixels[p+1]+.114*pixels[p+2];}
 const cols=16,rows=20,cellW=w/cols,cellH=h/rows,scores=new Float32Array(cols*rows);
 for(let gy=0;gy<rows;gy++)for(let gx=0;gx<cols;gx++){let sum=0,count=0;const x0=Math.floor(gx*cellW),x1=Math.min(w-1,Math.ceil((gx+1)*cellW)),y0=Math.floor(gy*cellH),y1=Math.min(h-1,Math.ceil((gy+1)*cellH));for(let y=y0;y<y1;y+=2)for(let x=x0;x<x1;x+=2){const i=y*w+x;if(x+1<w)sum+=Math.abs(gray[i]-gray[i+1]);if(y+1<h)sum+=Math.abs(gray[i]-gray[i+w]);count+=2;}scores[gy*cols+gx]=count?sum/count:0;}
 const sorted=[...scores].sort((x,y)=>x-y),threshold=Math.max(9,sorted[Math.floor(sorted.length*.68)]),active=new Uint8Array(scores.length);
 scores.forEach((score,i)=>{if(score>=threshold)active[i]=1;});
 const visited=new Uint8Array(active.length),regions=[];
 for(let start=0;start<active.length;start++){if(!active[start]||visited[start])continue;const queue=[start];visited[start]=1;let minX=cols,minY=rows,maxX=0,maxY=0,total=0,n=0;while(queue.length){const i=queue.pop(),x=i%cols,y=Math.floor(i/cols);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);total+=scores[i];n++;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy,ni=ny*cols+nx;if(nx<0||nx>=cols||ny<0||ny>=rows||!active[ni]||visited[ni])continue;visited[ni]=1;queue.push(ni);}}
  const bx=Math.max(0,minX-1),by=Math.max(0,minY-1),ex=Math.min(cols,maxX+2),ey=Math.min(rows,maxY+2),rw=(ex-bx)/cols,rh=(ey-by)/rows,area=rw*rh;if(area<.018||area>.48||rw/rh<.18||rw/rh>5)continue;regions.push({x:bx/cols*canvas.width,y:by/rows*canvas.height,w:rw*canvas.width,h:rh*canvas.height,score:total/n});}
 return regions.sort((x,y)=>y.score-x.score).slice(0,8);
}
function addVisualRegionLayer(source,rect,label){
 const crop=document.createElement('canvas');crop.width=Math.max(1,Math.round(rect.w));crop.height=Math.max(1,Math.round(rect.h));crop.getContext('2d').drawImage(source,rect.x,rect.y,rect.w,rect.h,0,0,crop.width,crop.height);
 const extracted=new Image();extracted.onload=()=>{const name='Suggested visual '+(imageLayers.length+1);imageLayers.push({img:extracted,x:rect.x,y:rect.y,w:rect.w,h:rect.h,name,opacity:1,rotation:0,flipX:false,flipY:false,visible:true,locked:false});activeImageLayer=imageLayers.length-1;$('imageLayerName').value=name;$('imageLayerStatus').textContent=label+' added as an independent image layer. Inspect its edges and adjust the crop if needed.';draw();};extracted.onerror=()=>{$('imageLayerStatus').textContent='Could not create that suggested visual layer.';};extracted.src=crop.toDataURL('image/png');
}
$('suggestVisualRegions').addEventListener('click',()=>{
 const source=templateEditedImages[$('template').value]||templateImages[$('template').value],host=$('visualRegionSuggestions');
 host.innerHTML='';
 if(!source){$('imageLayerStatus').textContent='Upload or choose a poster image before finding visual regions.';return;}
 $('suggestVisualRegions').disabled=true;$('imageLayerStatus').textContent='Analysing edges and local contrast to suggest visual regions…';
 try{const regions=detectVisualRegionCandidates(source);if(!regions.length){host.textContent='No clear visual regions found. Use manual rectangular extraction instead.';$('imageLayerStatus').textContent='No strong visual regions found in this image.';return;}
  regions.forEach((region,index)=>{const button=document.createElement('button');button.type='button';button.className='secondary';button.style.cssText='display:flex;align-items:center;gap:10px;width:100%;margin:7px 0;padding:8px;text-align:left';const preview=document.createElement('canvas');preview.width=96;preview.height=72;const ratio=Math.min(96/region.w,72/region.h);const pw=Math.max(1,Math.round(region.w*ratio)),ph=Math.max(1,Math.round(region.h*ratio));preview.getContext('2d').drawImage(source,region.x,region.y,region.w,region.h,(96-pw)/2,(72-ph)/2,pw,ph);const thumbnail=document.createElement('img');thumbnail.src=preview.toDataURL('image/jpeg',.78);thumbnail.alt='Preview of suggested visual region '+(index+1);thumbnail.width=96;thumbnail.height=72;thumbnail.style.cssText='width:96px;height:72px;object-fit:contain;background:#100e0c;border:1px solid rgba(255,255,255,.2);border-radius:5px';const caption=document.createElement('span');caption.textContent='Suggested region '+(index+1)+' · '+Math.round(region.w)+' × '+Math.round(region.h)+' px';button.append(thumbnail,caption);button.addEventListener('click',()=>addVisualRegionLayer(source,region,'Suggested region '+(index+1)));host.appendChild(button);});
  $('imageLayerStatus').textContent=regions.length+' candidate visual regions found using edge and contrast analysis. Choose a suggestion to add it as a layer; inspect the crop before exporting.';
 }catch(error){host.textContent='Region analysis failed. Use manual extraction instead.';$('imageLayerStatus').textContent='Visual-region analysis failed: '+(error?.message||'unknown error');}
 finally{$('suggestVisualRegions').disabled=false;}
});
$('undoLassoPoint').addEventListener('click',()=>{if(!lassoExtractMode||lassoPoints.length<=1)return;lassoPoints.pop();draw();$('imageLayerStatus').textContent='Last lasso point removed. '+lassoPoints.length+' outline points remain.';});
$('lassoExtractArea').addEventListener('click',()=>{const source=templateEditedImages[$('template').value]||templateImages[$('template').value];if(!source||$('template').value==='custom'){$('imageLayerStatus').textContent='Choose a supplied or uploaded poster image before freeform extraction.';return;}extractImageMode=false;templateEdit.enabled=false;templateEdit.rect=null;lassoPoints=[];lassoExtractMode=true;$('undoLassoPoint').disabled=false;canvas.style.cursor='crosshair';$('imageLayerStatus').textContent='Trace around the object. Use Undo last point or Backspace to correct the outline; release to extract, Escape to cancel.';});
$('extractImageArea').addEventListener('click',()=>{if($('template').value==='custom'||!templateImages[$('template').value]){$('imageLayerStatus').textContent='Choose a supplied or uploaded poster image before extracting a component.';return;}extractImageMode=true;templateEdit.enabled=false;templateEdit.rect=null;$('imageLayerStatus').textContent='Drag a rectangle around the picture, logo, or visual component to extract it as a separate image layer.';canvas.style.cursor='crosshair';});
$('imageLayerUpload').addEventListener('click',event=>{if(event.isTrusted)replaceSelectedImageLayer=false;});
$('imageLayerUpload').addEventListener('change',event=>{const file=event.target.files?.[0];if(!file)return;if(!/^image\/(png|jpeg|webp)$/.test(file.type)){ $('imageLayerStatus').textContent='Choose a PNG, JPG, or WebP image.';return;}const url=URL.createObjectURL(file);layerObjectUrls.push(url);const img=new Image();img.onload=()=>{if(replaceSelectedImageLayer&&activeImageLayer>=0&&imageLayers[activeImageLayer]){const layer=imageLayers[activeImageLayer];layer.img=img;layer.name=file.name;$('imageLayerName').value=file.name;replaceSelectedImageLayer=false;$('imageLayerStatus').textContent='Selected image replaced. Its position and size were preserved.';}else{const maxW=canvas.width*.34,maxH=canvas.height*.34,scale=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight,1);imageLayers.push({img,x:(canvas.width-img.naturalWidth*scale)/2,y:(canvas.height-img.naturalHeight*scale)/2,w:img.naturalWidth*scale,h:img.naturalHeight*scale,name:file.name,opacity:1,rotation:0,flipX:false,flipY:false,visible:true,locked:false});activeImageLayer=imageLayers.length-1;$('imageLayerName').value=file.name;$('imageLayerStatus').textContent='Image layer added. Drag it on the poster; drag its bottom-right handle to resize.';}draw();};img.onerror=()=>{replaceSelectedImageLayer=false;$('imageLayerStatus').textContent='Could not load that image.';};img.src=url;});
$('imageLayerOpacity').addEventListener('input',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.opacity=Math.max(0,Math.min(1,Number(event.target.value)/100));$('imageLayerOpacityValue').textContent=event.target.value+'%';draw();});

$('imageLayerRotation').addEventListener('input',event=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.rotation=Number(event.target.value)||0;$('imageLayerRotationValue').textContent=layer.rotation+'°';draw();});
$('resetImageLayerRotation').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer)return;layer.rotation=0;$('imageLayerRotation').value=0;$('imageLayerRotationValue').textContent='0°';draw();});
$('centerImageLayer').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before changing its position.';return;}layer.x=(canvas.width-layer.w)/2;layer.y=(canvas.height-layer.h)/2;$('imageLayerStatus').textContent='Selected image layer centered on the poster.';draw();});
$('fitImageLayer').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before changing its size.';return;}const angle=(Number(layer.rotation)||0)*Math.PI/180,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle)),boundW=canvas.width/(cos+(layer.h/layer.w)*sin),boundH=canvas.height/(sin+(layer.w/layer.h)*cos),scale=Math.min(boundW/layer.w,boundH/layer.h);layer.w*=scale;layer.h*=scale;layer.x=(canvas.width-layer.w)/2;layer.y=(canvas.height-layer.h)/2;$('imageLayerStatus').textContent='Selected image fitted inside the poster while preserving its proportions.';draw();});
$('flipImageLayerHorizontal').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer)return;if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before flipping it.';return;}layer.flipX=!layer.flipX;$('imageLayerStatus').textContent='Horizontal flip '+(layer.flipX?'enabled':'disabled')+'.';draw();});
$('flipImageLayerVertical').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer)return;if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before flipping it.';return;}layer.flipY=!layer.flipY;$('imageLayerStatus').textContent='Vertical flip '+(layer.flipY?'enabled':'disabled')+'.';draw();});
function removeFlatLayerBackground(layer,tolerance,seedPoint=null){
 if(!layer||layer.locked)return false;
 const source=layer.backgroundRemovalOriginal||layer.img,w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
 if(!w||!h)return false;
 const work=document.createElement('canvas');work.width=w;work.height=h;const workCtx=work.getContext('2d',{willReadFrequently:true});workCtx.drawImage(source,0,0,w,h);
 const frame=workCtx.getImageData(0,0,w,h),data=frame.data,seen=new Uint8Array(w*h),queue=new Uint32Array(w*h),limit=tolerance*tolerance;
 const seeds=seedPoint?[Math.max(0,Math.min(h-1,Math.round(seedPoint.y)))*w+Math.max(0,Math.min(w-1,Math.round(seedPoint.x)))]:[0,w-1,(h-1)*w,h*w-1];const featherColors=[];let removed=0;
 for(const seed of seeds){const si=seed*4;if(seen[seed]||data[si+3]===0)continue;const r=data[si],g=data[si+1],b=data[si+2];featherColors.push([r,g,b]);let head=0,tail=0;queue[tail++]=seed;seen[seed]=1;
  while(head<tail){const pos=queue[head++],p=pos*4,dr=data[p]-r,dg=data[p+1]-g,db=data[p+2]-b;if(dr*dr+dg*dg+db*db>limit)continue;
   if(data[p+3]){data[p+3]=0;removed++;}
   const x=pos%w,y=Math.floor(pos/w),neighbors=[];if(x>0)neighbors.push(pos-1);if(x+1<w)neighbors.push(pos+1);if(y>0)neighbors.push(pos-w);if(y+1<h)neighbors.push(pos+w);
   for(const next of neighbors){if(!seen[next]){seen[next]=1;queue[tail++]=next;}}
  }
 }
 if(!removed)return false;
 // Feather only the cut boundary to soften jagged edges without blurring the whole subject.
 const featherLimit=limit*2.25;
 for(let pos=0;pos<seen.length;pos++){
  if(!seen[pos])continue;
  const p=pos*4;if(data[p+3]===0)continue;
  const x=pos%w,y=Math.floor(pos/w);
  const edge=(x>0&&data[p-4+3]===0)||(x+1<w&&data[p+4+3]===0)||(y>0&&data[p-w*4+3]===0)||(y+1<h&&data[p+w*4+3]===0);
  if(!edge)continue;
  let dist=Infinity;for(const color of featherColors){const dr=data[p]-color[0],dg=data[p+1]-color[1],db=data[p+2]-color[2];dist=Math.min(dist,dr*dr+dg*dg+db*db);}
  if(dist>limit&&dist<featherLimit)data[p+3]=Math.round(data[p+3]*(dist-limit)/(featherLimit-limit));
 }
 workCtx.putImageData(frame,0,0);const result=new Image();result.onload=()=>{layer.backgroundRemovalOriginal=source;layer.img=result;$('imageLayerStatus').textContent='Removed '+removed.toLocaleString()+' background pixels connected to the image edges. Inspect fine details; restore the original layer if needed.';draw();};result.onerror=()=>{$('imageLayerStatus').textContent='Could not apply background removal to this layer.';};result.src=work.toDataURL('image/png');return true;
}
$('backgroundTolerance').addEventListener('input',event=>{$('backgroundToleranceValue').textContent=event.target.value;});
$('foregroundSpatialWeight').addEventListener('input',event=>{$('foregroundSpatialWeightValue').textContent=event.target.value;});
$('foregroundEdgeSoftness').addEventListener('input',event=>{$('foregroundEdgeSoftnessValue').textContent=event.target.value;});
$('foregroundFragmentThreshold').addEventListener('input',event=>{$('foregroundFragmentThresholdValue').textContent=event.target.value;});
function addForegroundAssistMark(point){
 const layer=imageLayers[activeImageLayer];
 if(!layer||layer.locked){$('imageLayerStatus').textContent='Select an unlocked image layer before marking subject or background.';return;}
 const source=layer.img,sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
 if(!sw||!sh)return;
 const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,angle=-(Number(layer.rotation)||0)*Math.PI/180,dx=point.x-cx,dy=point.y-cy;
 let lx=dx*Math.cos(angle)-dy*Math.sin(angle)+layer.w/2,ly=dx*Math.sin(angle)+dy*Math.cos(angle)+layer.h/2;
 if(lx<0||ly<0||lx>layer.w||ly>layer.h)return;
 if(layer.flipX)lx=layer.w-lx;if(layer.flipY)ly=layer.h-ly;
 const sx=Math.max(0,Math.min(sw-1,Math.floor(lx/layer.w*sw))),sy=Math.max(0,Math.min(sh-1,Math.floor(ly/layer.h*sh)));
 if(!foregroundSampleCanvas){foregroundSampleCanvas=document.createElement('canvas');foregroundSampleCanvas.width=1;foregroundSampleCanvas.height=1;}
 const sampleCtx=foregroundSampleCanvas.getContext('2d',{willReadFrequently:true});sampleCtx.drawImage(source,sx,sy,1,1,0,0,1,1);
 const rgba=sampleCtx.getImageData(0,0,1,1).data;
 foregroundAssistMarks.push({kind:foregroundAssistMode,layerIndex:activeImageLayer,x:point.x,y:point.y,sx:sx/sw,sy:sy/sh,r:rgba[0],g:rgba[1],b:rgba[2]});
 if(foregroundAssistMarks.length>320)foregroundAssistMarks.splice(0,foregroundAssistMarks.length-320);
 draw();
}
function removeSmallAlphaFragments(data,width,height,minPixels){
 if(minPixels<=1)return {removed:0,components:0};
 const pixelCount=width*height,visited=new Uint8Array(pixelCount),queue=new Uint32Array(pixelCount);
 let removed=0,components=0;
 for(let start=0;start<pixelCount;start++){
  const alphaIndex=start*4+3;
  if(visited[start]||data[alphaIndex]<=16)continue;
  components++;
  let head=0,tail=0;
  queue[tail++]=start;visited[start]=1;
  while(head<tail){
   const pos=queue[head++],x=pos%width,y=Math.floor(pos/width);
   const y0=Math.max(0,y-1),y1=Math.min(height-1,y+1),x0=Math.max(0,x-1),x1=Math.min(width-1,x+1);
   for(let ny=y0;ny<=y1;ny++)for(let nx=x0;nx<=x1;nx++){
    const next=ny*width+nx;
    if(visited[next]||data[next*4+3]<=16)continue;
    visited[next]=1;queue[tail++]=next;
   }
  }
  if(tail<minPixels){
   for(let i=0;i<tail;i++)data[queue[i]*4+3]=0;
   removed+=tail;
  }
 }
 return {removed,components};
}
async function applyGrabCutAssist(){
 const layer=imageLayers[activeImageLayer];
 if(!layer||layer.locked){$('imageLayerStatus').textContent='Select an unlocked image layer before running GrabCut.';return;}
 const marks=foregroundAssistMarks.filter(mark=>mark.layerIndex===activeImageLayer);
 const foreground=marks.filter(mark=>mark.kind==='foreground'),background=marks.filter(mark=>mark.kind==='background');
 if(!foreground.length||!background.length){$('imageLayerStatus').textContent='Mark both the subject and background first, then run GrabCut.';return;}
 $('applyGrabCutAssist').disabled=true;$('imageLayerStatus').textContent='Loading local OpenCV and refining the guided cutout…';
 let src=null,rgb=null,mask=null,bgdModel=null,fgdModel=null;
 try{
  const cv=await waitForOpenCV();
  if(typeof cv.grabCut!=='function')throw new Error('This OpenCV build does not include GrabCut.');
  const source=layer.img,sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
  if(sw<3||sh<3)throw new Error('The selected image is too small for GrabCut.');
  src=cv.imread(source);rgb=new cv.Mat();mask=cv.Mat.zeros(src.rows,src.cols,cv.CV_8UC1);bgdModel=new cv.Mat();fgdModel=new cv.Mat();
  cv.cvtColor(src,rgb,cv.COLOR_RGBA2RGB);
  const rect=new cv.Rect(1,1,Math.max(1,src.cols-2),Math.max(1,src.rows-2));
  cv.grabCut(rgb,mask,rect,bgdModel,fgdModel,2,cv.GC_INIT_WITH_RECT);
  const radius=Math.max(3,Math.min(24,Math.round(12*sw/layer.w)));
  for(const mark of foreground){const x=Math.max(0,Math.min(sw-1,Math.round(mark.sx*(sw-1)))),y=Math.max(0,Math.min(sh-1,Math.round(mark.sy*(sh-1))));cv.circle(mask,new cv.Point(x,y),radius,new cv.Scalar(cv.GC_FGD),-1);}
  for(const mark of background){const x=Math.max(0,Math.min(sw-1,Math.round(mark.sx*(sw-1)))),y=Math.max(0,Math.min(sh-1,Math.round(mark.sy*(sh-1))));cv.circle(mask,new cv.Point(x,y),radius,new cv.Scalar(cv.GC_BGD),-1);}
  cv.grabCut(rgb,mask,new cv.Rect(),bgdModel,fgdModel,3,cv.GC_INIT_WITH_MASK);
  const output=document.createElement('canvas');output.width=sw;output.height=sh;
  const out=output.getContext('2d',{willReadFrequently:true});out.drawImage(source,0,0,sw,sh);
  const frame=out.getImageData(0,0,sw,sh),alpha=mask.data;
  const binary=cv.Mat.zeros(mask.rows,mask.cols,cv.CV_8UC1),softMask=new cv.Mat();
  let kept=0;
  try{
   for(let i=0;i<alpha.length;i++){const keep=alpha[i]===cv.GC_FGD||alpha[i]===cv.GC_PR_FGD;if(keep){binary.data[i]=255;kept++;}}
   if(!kept)throw new Error('GrabCut did not identify a foreground region. Add more subject/background marks and retry.');
   const softness=Math.max(0,Math.min(100,Number($('foregroundEdgeSoftness').value)||0));
   const kernel=softness===0?1:Math.min(15,3+2*Math.round(softness/100*6));
   if(kernel>1)cv.GaussianBlur(binary,softMask,new cv.Size(kernel,kernel),0,0,cv.BORDER_DEFAULT);else binary.copyTo(softMask);
   for(let i=0;i<alpha.length;i++)frame.data[i*4+3]=Math.round(frame.data[i*4+3]*softMask.data[i]/255);
  }finally{binary.delete();softMask.delete();}
  out.putImageData(frame,0,0);
  const result=new Image();
  result.onload=()=>{const sourceIndex=activeImageLayer,keepOriginal=$('grabCutAsNewLayer')?.checked!==false;if(keepOriginal){const cutout={...layer,img:result,name:(layer.name||'Image layer')+' — GrabCut cutout',visible:true,locked:false,generatedGrabCut:true,grabCutSourceLayer:layer,foregroundAssistOriginal:null,edgeRepairOriginal:null,trimOriginal:null};layer.visible=false;imageLayers.splice(sourceIndex+1,0,cutout);activeImageLayer=sourceIndex+1;$('imageLayerName').value=cutout.name;$('imageLayerVisible').checked=true;$('imageLayerLocked').checked=false;$('imageLayerOpacity').value=Math.round((cutout.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(cutout.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';}else{if(!layer.foregroundAssistOriginal)layer.foregroundAssistOriginal=source;layer.img=result;}foregroundAssistMarks=foregroundAssistMarks.filter(mark=>mark.layerIndex!==sourceIndex);foregroundAssistMode='';foregroundAssistDrawing=false;$('markForeground').classList.remove('active');$('markBackground').classList.remove('active');$('imageLayerStatus').textContent=keepOriginal?'GrabCut cutout added as a new independent layer. The original image remains unchanged beneath it.':'GrabCut cutout applied to the selected layer. Undo assisted cutout restores the original.';draw();};
  result.onerror=()=>{$('imageLayerStatus').textContent='Could not create the GrabCut transparent image.';};
  result.src=output.toDataURL('image/png');
 }catch(error){$('imageLayerStatus').textContent='GrabCut could not run: '+(error?.message||'unknown error')+'. The existing colour-assisted tool is still available.';}
 finally{[src,rgb,mask,bgdModel,fgdModel].forEach(mat=>{if(mat)mat.delete();});$('applyGrabCutAssist').disabled=false;}
}
$('applyGrabCutAssist').addEventListener('click',applyGrabCutAssist);
function applyForegroundAssist(){
 const layer=imageLayers[activeImageLayer];
 if(!layer||layer.locked){$('imageLayerStatus').textContent='Select an unlocked image layer before applying assisted separation.';return;}
 const foreground=foregroundAssistMarks.filter(mark=>mark.layerIndex===activeImageLayer&&mark.kind==='foreground'),background=foregroundAssistMarks.filter(mark=>mark.layerIndex===activeImageLayer&&mark.kind==='background');
 if(!foreground.length||!background.length){$('imageLayerStatus').textContent='Mark at least one subject point and one background point before applying.';return;}
 const source=layer.img,sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;
 const work=document.createElement('canvas');work.width=sw;work.height=sh;const workCtx=work.getContext('2d',{willReadFrequently:true});workCtx.drawImage(source,0,0,sw,sh);
 const frame=workCtx.getImageData(0,0,sw,sh),data=frame.data;
 const compact=marks=>marks.filter((mark,index)=>index%Math.max(1,Math.ceil(marks.length/18))===0).slice(0,18);
 const fg=compact(foreground),bg=compact(background),colourRange=Math.max(1,Number($('backgroundTolerance').value)||24),edgeSoftness=Math.max(0,Math.min(100,Number($('foregroundEdgeSoftness').value)||0)),feather=colourRange*(.25+edgeSoftness/100*1.75),spatialWeight=Math.max(0,Number($('foregroundSpatialWeight').value)||0),spatialScale=spatialWeight*spatialWeight,fragmentRate=Math.max(0,Number($('foregroundFragmentThreshold').value)||0),minFragmentPixels=Math.round(sw*sh*fragmentRate/1000000);
 for(let p=0;p<data.length;p+=4){
  if(data[p+3]===0)continue;
  const pixelIndex=p/4,px=(pixelIndex%sw)/Math.max(1,sw-1),py=Math.floor(pixelIndex/sw)/Math.max(1,sh-1);
  let fd=Infinity,bd=Infinity;
  for(const mark of fg){const dr=data[p]-mark.r,dg=data[p+1]-mark.g,db=data[p+2]-mark.b,dx=px-mark.sx,dy=py-mark.sy,d=dr*dr+dg*dg+db*db+(dx*dx+dy*dy)*spatialScale;if(d<fd)fd=d;}
  for(const mark of bg){const dr=data[p]-mark.r,dg=data[p+1]-mark.g,db=data[p+2]-mark.b,dx=px-mark.sx,dy=py-mark.sy,d=dr*dr+dg*dg+db*db+(dx*dx+dy*dy)*spatialScale;if(d<bd)bd=d;}
  const confidence=Math.sqrt(bd)-Math.sqrt(fd),t=Math.max(0,Math.min(1,(confidence+feather)/(2*feather))),smooth=t*t*(3-2*t);
  data[p+3]=Math.round(data[p+3]*smooth);
 }
 const cleanup=removeSmallAlphaFragments(data,sw,sh,minFragmentPixels);
 workCtx.putImageData(frame,0,0);
 const result=new Image();
 result.onload=()=>{layer.foregroundAssistOriginal=source;layer.img=result;foregroundAssistMarks=foregroundAssistMarks.filter(mark=>mark.layerIndex!==activeImageLayer);foregroundAssistMode='';foregroundAssistDrawing=false;$('markForeground').classList.remove('active');$('markBackground').classList.remove('active');canvas.style.cursor='default';$('imageLayerStatus').textContent='Applied colour-sample-assisted separation. Removed '+cleanup.removed.toLocaleString()+' pixels from '+cleanup.components.toLocaleString()+' connected regions below the fragment threshold. Review the cutout: similar colours may be grouped together; add more representative marks and retry after undo if needed.';draw();};
 result.onerror=()=>{$('imageLayerStatus').textContent='Could not create the assisted cutout.';};
 result.src=work.toDataURL('image/png');
}
$('markForeground').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}if(layer.locked){$('imageLayerStatus').textContent='Unlock the image layer before marking it.';return;}foregroundAssistMode=foregroundAssistMode==='foreground'?'':'foreground';$('markForeground').classList.toggle('active',foregroundAssistMode==='foreground');$('markBackground').classList.toggle('active',foregroundAssistMode==='background');canvas.style.cursor=foregroundAssistMode?'crosshair':'default';$('imageLayerStatus').textContent=foregroundAssistMode==='foreground'?'Paint short strokes over the subject. Mark several different subject colours, then mark the background.':'Subject marking paused.';});
$('markBackground').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}if(layer.locked){$('imageLayerStatus').textContent='Unlock the image layer before marking it.';return;}foregroundAssistMode=foregroundAssistMode==='background'?'':'background';$('markBackground').classList.toggle('active',foregroundAssistMode==='background');$('markForeground').classList.toggle('active',foregroundAssistMode==='foreground');canvas.style.cursor=foregroundAssistMode?'crosshair':'default';$('imageLayerStatus').textContent=foregroundAssistMode==='background'?'Paint short strokes over the background. Mark several different background colours, then apply separation.':'Background marking paused.';});
$('applyForegroundAssist').addEventListener('click',applyForegroundAssist);
$('undoForegroundMark').addEventListener('click',()=>{const index=foregroundAssistMarks.map((mark,i)=>({mark,i})).filter(item=>item.mark.layerIndex===activeImageLayer).at(-1)?.i;if(index===undefined){$('imageLayerStatus').textContent='There are no subject or background marks to undo on this layer.';return;}const removed=foregroundAssistMarks.splice(index,1)[0];$('imageLayerStatus').textContent='Last '+removed.kind+' sample mark removed.';draw();});
$('clearForegroundAssist').addEventListener('click',()=>{foregroundAssistMarks=foregroundAssistMarks.filter(mark=>mark.layerIndex!==activeImageLayer);foregroundAssistMode='';foregroundAssistDrawing=false;$('markForeground').classList.remove('active');$('markBackground').classList.remove('active');canvas.style.cursor='default';$('imageLayerStatus').textContent='Assisted-separation marks cleared.';draw();});
$('undoForegroundAssist').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(layer?.generatedGrabCut){const sourceIndex=imageLayers.indexOf(layer.grabCutSourceLayer);imageLayers.splice(activeImageLayer,1);activeImageLayer=sourceIndex>=0?sourceIndex:Math.min(activeImageLayer,imageLayers.length-1);if(sourceIndex>=0){imageLayers[sourceIndex].visible=true;$('imageLayerVisible').checked=true;$('imageLayerName').value=imageLayers[sourceIndex].name||'Image layer';$('imageLayerLocked').checked=!!imageLayers[sourceIndex].locked;$('imageLayerOpacity').value=Math.round((imageLayers[sourceIndex].opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(imageLayers[sourceIndex].rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';}$('imageLayerStatus').textContent='Generated GrabCut cutout removed; the original image is visible and selected again.';draw();return;}if(!layer||!layer.foregroundAssistOriginal){$('imageLayerStatus').textContent='There is no assisted cutout to undo on this layer.';return;}layer.img=layer.foregroundAssistOriginal;delete layer.foregroundAssistOriginal;$('imageLayerStatus').textContent='Assisted cutout undone; the previous image pixels are restored.';draw();});

$('sampleBackground').addEventListener('click',()=>{const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before sampling its background.';return;}sampleBackgroundMode=true;canvas.style.cursor='crosshair';$('imageLayerStatus').textContent='Click the background area inside the selected image on the poster. Only connected similar pixels will be removed.';});
$('removeFlatBackground').addEventListener('click',()=>{
 const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}
 if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before removing its background.';return;}
 const tolerance=Number($('backgroundTolerance').value)||42;
 if(!removeFlatLayerBackground(layer,tolerance))$('imageLayerStatus').textContent='No connected flat-colour background was removed. Try increasing tolerance or choose a layer with a plain background.';
});
$('restoreLayerOriginal').addEventListener('click',()=>{
 const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}
 if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before restoring it.';return;}
 if(!layer.backgroundRemovalOriginal){$('imageLayerStatus').textContent='This layer has no saved pre-removal original.';return;}
 layer.img=layer.backgroundRemovalOriginal;delete layer.backgroundRemovalOriginal;$('imageLayerStatus').textContent='Original image layer restored.';draw();
});
$('replaceImageLayer').addEventListener('click',()=>{if(activeImageLayer<0||!imageLayers[activeImageLayer]){$('imageLayerStatus').textContent='Select an image layer on the poster first.';return;}replaceSelectedImageLayer=true;$('imageLayerUpload').click();});
$('removeImageLayer').addEventListener('click',()=>{if(activeImageLayer<0||!imageLayers[activeImageLayer]){$('imageLayerStatus').textContent='Select an image layer on the poster first.';return;}imageLayers.splice(activeImageLayer,1);activeImageLayer=-1;$('imageLayerStatus').textContent='Selected image layer removed.';draw();});
$('imageLayerForward').addEventListener('click',()=>{if(activeImageLayer<0||activeImageLayer>=imageLayers.length-1)return;if(imageLayers[activeImageLayer].locked){$('imageLayerStatus').textContent='Unlock this image layer before changing its stacking order.';return;}[imageLayers[activeImageLayer],imageLayers[activeImageLayer+1]]=[imageLayers[activeImageLayer+1],imageLayers[activeImageLayer]];activeImageLayer++;$('imageLayerStatus').textContent='Selected image layer moved forward.';draw();});
$('imageLayerBackward').addEventListener('click',()=>{if(activeImageLayer<=0)return;if(imageLayers[activeImageLayer].locked){$('imageLayerStatus').textContent='Unlock this image layer before changing its stacking order.';return;}[imageLayers[activeImageLayer],imageLayers[activeImageLayer-1]]=[imageLayers[activeImageLayer-1],imageLayers[activeImageLayer]];activeImageLayer--;$('imageLayerStatus').textContent='Selected image layer moved backward.';draw();});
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
  const palette=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0]);
  const paletteHost=$('extractedPalette');paletteHost.innerHTML='';
  palette.forEach(hex=>{const chip=document.createElement('button');chip.type='button';chip.className='palette-chip';chip.title='Apply '+hex;chip.setAttribute('aria-label','Apply extracted colour '+hex);chip.style.cssText='display:inline-flex;align-items:center;gap:7px;padding:5px 8px;border:1px solid rgba(255,255,255,.22);border-radius:7px;background:#171411;color:#f8f4ee;font:600 12px Arial;cursor:pointer';
   const swatch=document.createElement('span');swatch.style.cssText='display:inline-block;width:18px;height:18px;border-radius:4px;background:'+hex+';border:1px solid rgba(255,255,255,.35)';
   const label=document.createElement('span');label.textContent=hex;chip.append(swatch,label);
   chip.addEventListener('click',()=>{$('accent').value=hex;$('patchColor').value=hex;$('imageAnalysisStatus').textContent='Applied '+hex+' to the poster accent and text-cover colour controls.';draw();});
   paletteHost.appendChild(chip);
  });
  $('imageAnalysisStatus').textContent='Image loaded ('+img.naturalWidth+' × '+img.naturalHeight+'). '+palette.length+' dominant colours extracted. Select a swatch to apply it, then scan for editable text blocks; logos and pictures remain in the original artwork.';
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
  else if(++tries>75){clearInterval(timer);reject(new Error('OpenCV did not finish loading within 15 seconds'));}
 },200);});
 return window.cv;
}
async function inpaintPosterSection(templateKey,rect,wordBoxes=[]){
 const cv=await waitForOpenCV(),source=templateEditedImages[templateKey]||templateImages[templateKey];
 if(!source)throw new Error('Template image is unavailable');
 const imageW=source.naturalWidth||source.width,imageH=source.naturalHeight||source.height;
 const padding=Math.max(12,Math.round(Math.min(rect.w,rect.h)*.45));
 const cropX=Math.max(0,Math.floor(rect.x-padding)),cropY=Math.max(0,Math.floor(rect.y-padding));
 const cropRight=Math.min(imageW,Math.ceil(rect.x+rect.w+padding)),cropBottom=Math.min(imageH,Math.ceil(rect.y+rect.h+padding));
 const cropW=Math.max(1,cropRight-cropX),cropH=Math.max(1,cropBottom-cropY);
 const cropCanvas=document.createElement('canvas');cropCanvas.width=cropW;cropCanvas.height=cropH;
 cropCanvas.getContext('2d',{willReadFrequently:true}).drawImage(source,cropX,cropY,cropW,cropH,0,0,cropW,cropH);
 const src=cv.imread(cropCanvas),rgb=new cv.Mat(),gray=new cv.Mat(),mask=cv.Mat.zeros(src.rows,src.cols,cv.CV_8UC1),dst=new cv.Mat();
 try{
  cv.cvtColor(src,rgb,cv.COLOR_RGBA2RGB);
  cv.cvtColor(rgb,gray,cv.COLOR_RGB2GRAY);
  let usable=0;
  for(const box of wordBoxes){
   const x0=Math.max(0,Math.floor(box.x-cropX-2)),y0=Math.max(0,Math.floor(box.y-cropY-2));
   const x1=Math.min(src.cols,Math.ceil(box.x+box.w-cropX+2)),y1=Math.min(src.rows,Math.ceil(box.y+box.h-cropY+2));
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
   const x0=Math.max(0,Math.floor(rect.x-cropX-3)),y0=Math.max(0,Math.floor(rect.y-cropY-3));
   const x1=Math.min(src.cols-1,Math.ceil(rect.x+rect.w-cropX+3)),y1=Math.min(src.rows-1,Math.ceil(rect.y+rect.h-cropY+3));
   cv.rectangle(mask,new cv.Point(x0,y0),new cv.Point(x1,y1),new cv.Scalar(255),-1);
  }else{
   const kernel=cv.Mat.ones(3,3,cv.CV_8U);
   try{cv.dilate(mask,mask,kernel,new cv.Point(-1,-1),2);}finally{kernel.delete();}
  }
  cv.inpaint(rgb,mask,dst,Math.max(3,Math.min(7,Math.round(Math.min(rect.w,rect.h)*.045))),cv.INPAINT_TELEA);
  const patch=document.createElement('canvas');patch.width=src.cols;patch.height=src.rows;cv.imshow(patch,dst);
  const composed=document.createElement('canvas');composed.width=imageW;composed.height=imageH;
  const composedCtx=composed.getContext('2d');composedCtx.drawImage(source,0,0,imageW,imageH);composedCtx.drawImage(patch,cropX,cropY);
  const clean=new Image();clean.src=composed.toDataURL('image/png');
  await new Promise((resolve,reject)=>{clean.onload=resolve;clean.onerror=reject;});
  templateEditedImages[templateKey]=clean;draw();
 }finally{src.delete();rgb.delete();gray.delete();mask.delete();dst.delete();}
}
function renderDetectedSections(){
 const host=$('detectedSections');if(!host)return;host.innerHTML='';const count=$('sectionCount');if(count)count.textContent=detectedSections.length+' found';
 if(!detectedSections.length){host.innerHTML='<p class="hint">'+(templateScanCompleted?'No readable text was found in this template. Try a clearer image or use manual selection below.':'No text sections detected yet. Scan the template to find editable text.')+'</p>';return;}
 detectedSections.forEach((section,index)=>{
  const button=document.createElement('button');button.type='button';button.className='detected-section'+(index===activeDetectedSection?' active':'');
  button.dataset.x=String(section.rect.x);button.dataset.y=String(section.rect.y);button.dataset.width=String(section.rect.w);button.dataset.height=String(section.rect.h);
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
 let regionIndex=templateEdit.regions.findIndex(region=>region.detectedId===section.id),regionToRebuild=null;
 if(regionIndex<0){
  const rect={x:Math.max(0,section.rect.x-5),y:Math.max(0,section.rect.y-5),w:Math.min(canvas.width-section.rect.x+5,section.rect.w+10),h:Math.min(canvas.height-section.rect.y+5,section.rect.h+10)};
  const color=sectionColour(rect);
  regionToRebuild={rect,cloneSource:null,headline:section.text,support:'',patchColor:color,textColor:'#ffffff',fontSize:String(Math.max(14,Math.round(rect.h*.62))),featherPercent:'7',textAlign:'left',offsetX:'0',offsetY:'0',detectedId:section.id,originalText:section.text,inpainted:false};
  templateEdit.regions.push(regionToRebuild);
  regionIndex=templateEdit.regions.length-1;
 }
 templateEdit.activeRegion=regionIndex;
 const region=templateEdit.regions[regionIndex];
 $('headline').value=region.headline;$('support').value=region.support;$('patchColor').value=region.patchColor;$('templateTextColor').value=region.textColor;$('templateFontSize').value=region.fontSize;$('templateFeather').value=region.featherPercent??7;$('templateTextAlign').value=region.textAlign??'left';$('templateOffsetX').value=region.offsetX??0;$('templateOffsetY').value=region.offsetY??0;
 refreshRegionSelector();renderDetectedSections();draw();
 $('generationStatus').textContent='Editing detected section '+(index+1)+'. Replace its text, adjust styling, and preview the result.';
 if(regionToRebuild){
  $('generationStatus').textContent='Editing detected section '+(index+1)+'. Rebuilding only its text background…';
  setTimeout(async()=>{
   try{
    await inpaintPosterSection($('template').value,section.rect,section.words||[]);
    if(templateEdit.regions.includes(regionToRebuild)){regionToRebuild.inpainted=true;draw();$('generationStatus').textContent='Background rebuilt for detected section '+(index+1)+'. Your replacement text is ready to edit.';}
   }catch(error){
    if(templateEdit.regions.includes(regionToRebuild)){regionToRebuild.inpainted=false;draw();}
    $('generationStatus').textContent='Text remains editable using a sampled background cover. Detailed reconstruction was unavailable: '+(error?.message||'OpenCV inpainting failed')+'.';
   }
  },250);
 }
}
$('scanTemplate').addEventListener('click',async()=>{
 const key=$('template').value,img=templateImages[key];
 if(key==='custom'){ $('scanStatus').textContent='Upload an image or choose a supplied template before scanning.';return;}
 if(!img){$('scanStatus').textContent='Template image is still loading. Please try again in a moment.';return;}
 if(!window.Tesseract){$('scanStatus').textContent='Text scanner library did not load. Check your internet connection and reload the page.';return;}
 const button=$('scanTemplate');button.disabled=true;button.textContent='Scanning poster…';templateScanCompleted=false;detectedSections=[];activeDetectedSection=-1;renderDetectedSections();
 try{
  $('scanStatus').textContent='Preparing poster image and locating text blocks…';
  const ocrScale=Math.min(2,2400/Math.max(img.naturalWidth,img.naturalHeight));
  const ocrCanvas=document.createElement('canvas');
  ocrCanvas.width=Math.max(1,Math.round(img.naturalWidth*ocrScale));
  ocrCanvas.height=Math.max(1,Math.round(img.naturalHeight*ocrScale));
  ocrCanvas.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,ocrCanvas.width,ocrCanvas.height);
  const result=await Tesseract.recognize(ocrCanvas,'eng',{logger:m=>{if(m.status==='recognizing text')$('scanStatus').textContent='Scanning poster text: '+Math.round((m.progress||0)*100)+'%';}});
  const paragraphs=(result.data.paragraphs||[]).map((paragraph,i)=>{
   const lines=(paragraph.lines||[]).filter(line=>(line.text||'').trim());
   if(!lines.length)return null;
   const boxes=lines.map(line=>line.bbox),x0=Math.min(...boxes.map(box=>box.x0))/ocrScale,y0=Math.min(...boxes.map(box=>box.y0))/ocrScale,x1=Math.max(...boxes.map(box=>box.x1))/ocrScale,y1=Math.max(...boxes.map(box=>box.y1))/ocrScale;
   const text=lines.map(line=>(line.text||'').trim()).join('\n').trim();
   const confidence=lines.reduce((sum,line)=>sum+(Number(line.confidence)||0),0)/lines.length;
   const words=lines.flatMap(line=>(line.words||[]).filter(word=>(word.text||'').trim()).map(word=>({x:word.bbox.x0/ocrScale,y:word.bbox.y0/ocrScale,w:(word.bbox.x1-word.bbox.x0)/ocrScale,h:(word.bbox.y1-word.bbox.y0)/ocrScale})));
   return {id:'ocr-'+i,text,confidence,words,rect:{x:x0,y:y0,w:x1-x0,h:y1-y0}};
  }).filter(section=>section&&section.text.length>1&&section.rect.w>8&&section.rect.h>5);
  const fallback=(result.data.lines||[]).map((line,i)=>({id:'ocr-line-'+i,text:(line.text||'').trim(),confidence:Number(line.confidence)||0,words:(line.words||[]).filter(word=>(word.text||'').trim()).map(word=>({x:word.bbox.x0/ocrScale,y:word.bbox.y0/ocrScale,w:(word.bbox.x1-word.bbox.x0)/ocrScale,h:(word.bbox.y1-word.bbox.y0)/ocrScale})),rect:{x:line.bbox.x0/ocrScale,y:line.bbox.y0/ocrScale,w:(line.bbox.x1-line.bbox.x0)/ocrScale,h:(line.bbox.y1-line.bbox.y0)/ocrScale}})).filter(line=>line.text.length>1&&line.rect.w>8&&line.rect.h>5);
  detectedSections=(fallback.length?fallback:paragraphs).sort((a,b)=>a.rect.y-b.rect.y||a.rect.x-b.rect.x);
  templateScanCompleted=true;
  renderDetectedSections();
  draw();
  $('scanStatus').textContent=detectedSections.length?detectedSections.length+' editable text section(s) detected. Highlighted areas are now visible on the poster. Click a highlighted area or its entry to edit it.':'No readable text was detected. Try scanning again, or use manual text-area selection: open Text styling & advanced tools, choose Draw text area on poster, and drag over the lettering you want to replace.';
 }catch(error){$('scanStatus').textContent='Scan failed: '+(error?.message||'OCR could not read this image')+'. You can still use manual selection.';}
 finally{button.disabled=false;button.textContent='Scan poster & detect text';}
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
 imageLayers.forEach((layer,index)=>{if(layer.visible===false)return;const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,angle=(Number(layer.rotation)||0)*Math.PI/180;ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.scale(layer.flipX?-1:1,layer.flipY?-1:1);ctx.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1;ctx.drawImage(layer.img,-layer.w/2,-layer.h/2,layer.w,layer.h);if(showGuides&&index===activeImageLayer){ctx.strokeStyle='#ff7a24';ctx.lineWidth=Math.max(2,Math.min(canvas.width,canvas.height)*.003);ctx.setLineDash([7,4]);ctx.strokeRect(-layer.w/2,-layer.h/2,layer.w,layer.h);ctx.setLineDash([]);ctx.fillStyle='#ff7a24';ctx.fillRect(layer.w/2-13,layer.h/2-13,13,13);}ctx.restore();});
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
    let ss=Math.max(6,Math.min(fs*.42,r.h*.16));
    let lines=[],supportLines=[];
    const availableH=Math.max(12,r.h-pad*2-Math.abs(offsetY));
    const layout=()=>{
     lines=head?head.split('\n').flatMap(line=>wrap(line,maxW,'800 '+fs+'px Arial')):[];
     supportLines=support?wrap(support,maxW,'400 '+ss+'px Arial'):[];
     return lines.length*fs*1.08+(lines.length&&supportLines.length?ss*.55:0)+supportLines.length*ss*1.25;
    };
    let totalH=layout(),guard=0;
    while(totalH>availableH&&fs>8&&guard++<120){
     fs=Math.max(8,fs-1);ss=Math.max(6,Math.min(fs*.42,r.h*.16));totalH=layout();
    }
    region.textOverflow=totalH>availableH+0.5;
    // Keep replacement copy inside its own editable area so unusually long text
    // cannot overwrite neighbouring artwork or other detected text sections.
    ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();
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
   const fitStatus=$('textFitStatus'),activeTextRegion=templateEdit.regions[templateEdit.activeRegion];
   if(fitStatus){fitStatus.textContent=!activeTextRegion?'Select a text area to check its fit.':activeTextRegion.textOverflow?'Text is too long for this area. Shorten it, enlarge the area, or reduce supporting copy.':'Text fits inside the selected area.';fitStatus.classList.toggle('fit-warning',!!activeTextRegion?.textOverflow);}
   renderImageLayers(showGuides);
   if(showGuides&&foregroundAssistMarks.length){ctx.save();foregroundAssistMarks.filter(mark=>mark.layerIndex===activeImageLayer).forEach(mark=>{ctx.beginPath();ctx.fillStyle=mark.kind==='foreground'?'#ff9a36':'#ff4d4d';ctx.strokeStyle='#17120f';ctx.lineWidth=Math.max(1,w*.002);ctx.arc(mark.x,mark.y,Math.max(4,Math.min(w,h)*.009),0,Math.PI*2);ctx.fill();ctx.stroke();});ctx.restore();}
   if(showGuides&&lassoExtractMode&&lassoPoints.length){ctx.save();ctx.strokeStyle='#ffb04a';ctx.lineWidth=Math.max(2,Math.min(w,h)*.003);ctx.setLineDash([7,5]);ctx.beginPath();const first=lassoPoints[0],last=lassoPoints[lassoPoints.length-1];ctx.moveTo((first.x+last.x)/2,(first.y+last.y)/2);lassoPoints.forEach((point,index)=>{const next=lassoPoints[(index+1)%lassoPoints.length];ctx.quadraticCurveTo(point.x,point.y,(point.x+next.x)/2,(point.y+next.y)/2);});ctx.stroke();ctx.restore();}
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
$('format').addEventListener('change',()=>{generated=false;draw();});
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
canvas.addEventListener('pointerdown',e=>{const p=canvasPoint(e);if(edgeRepairMode){const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer before using the repair brush.';return;}if(layer.locked){$('imageLayerStatus').textContent='Unlock the selected layer before repairing it.';return;}edgeRepairDrawing=true;edgeRepairLast=edgeRepairLocalPoint(p,layer);canvas.setPointerCapture(e.pointerId);paintEdgeRepair(layer,edgeRepairLast,edgeRepairLast);draw();return;}if(foregroundAssistMode){foregroundAssistDrawing=true;foregroundAssistLastPoint=p;canvas.setPointerCapture(e.pointerId);addForegroundAssistMark(p);return;}if(lassoExtractMode){lassoPoints=[p];templateEdit.selecting=true;canvas.setPointerCapture(e.pointerId);draw();return;}if(extractImageMode){templateEdit.start=p;templateEdit.selecting=true;templateEdit.rect={x:p.x,y:p.y,w:1,h:1};canvas.setPointerCapture(e.pointerId);draw();return;}if(templateEdit.pickColor){const x=Math.max(0,Math.min(canvas.width-1,Math.round(p.x))),y=Math.max(0,Math.min(canvas.height-1,Math.round(p.y)));const pixel=ctx.getImageData(x,y,1,1).data;$('patchColor').value='#'+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,'0')).join('');templateEdit.pickColor=false;canvas.style.cursor='default';$('generationStatus').textContent='Cover colour sampled. Now select the text area you want to replace.';return;}if(templateEdit.enabled){templateEdit.start=p;templateEdit.selecting=true;templateEdit.rect={x:p.x,y:p.y,w:1,h:1};canvas.setPointerCapture(e.pointerId);draw();return;}if(!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const hit=detectedSections.map((section,index)=>({section,index,area:section.rect.w*section.rect.h})).filter(item=>p.x>=item.section.rect.x&&p.x<=item.section.rect.x+item.section.rect.w&&p.y>=item.section.rect.y&&p.y<=item.section.rect.y+item.section.rect.h).sort((a,b)=>a.area-b.area)[0]?.index??-1;if(hit>=0){activateDetectedSection(hit);return;}}const layerHit=imageLayers.map((layer,index)=>{const cx=layer.x+layer.w/2,cy=layer.y+layer.h/2,a=-(Number(layer.rotation)||0)*Math.PI/180,dx=p.x-cx,dy=p.y-cy,lx=dx*Math.cos(a)-dy*Math.sin(a)+layer.w/2,ly=dx*Math.sin(a)+dy*Math.cos(a)+layer.h/2;return {layer,index,lx,ly};}).reverse().find(item=>item.layer.visible!==false&&item.lx>=0&&item.lx<=item.layer.w&&item.ly>=0&&item.ly<=item.layer.h);if(layerHit){activeImageLayer=layerHit.index;$('imageLayerName').value=layerHit.layer.name||'';$('imageLayerVisible').checked=layerHit.layer.visible!==false;$('imageLayerLocked').checked=!!layerHit.layer.locked;$('imageLayerOpacity').value=Math.round((layerHit.layer.opacity??1)*100);$('imageLayerOpacityValue').textContent=$('imageLayerOpacity').value+'%';$('imageLayerRotation').value=Number(layerHit.layer.rotation)||0;$('imageLayerRotationValue').textContent=$('imageLayerRotation').value+'°';canvas.focus({preventScroll:true});const l=layerHit.layer;if(sampleBackgroundMode){sampleBackgroundMode=false;canvas.style.cursor='default';if(l.locked){$('imageLayerStatus').textContent='Unlock this image layer before sampling its background.';return;}const source=l.backgroundRemovalOriginal||l.img,sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;const sx=Math.max(0,Math.min(sw-1,Math.round((l.flipX?1-layerHit.lx/l.w:layerHit.lx/l.w)*sw))),sy=Math.max(0,Math.min(sh-1,Math.round((l.flipY?1-layerHit.ly/l.h:layerHit.ly/l.h)*sh)));const tolerance=Number($('backgroundTolerance').value)||42;if(!removeFlatLayerBackground(l,tolerance,{x:sx,y:sy}))$('imageLayerStatus').textContent='No connected background pixels matched that sample. Try a higher tolerance or sample a larger plain area.';return;}if(l.locked){draw();$('imageLayerStatus').textContent='This image layer is locked. Unlock it to move or resize.';return;}const resize=layerHit.lx>=l.w-24&&layerHit.ly>=l.h-24;imageLayerGesture={index:layerHit.index,resize,start:p,original:{x:l.x,y:l.y,w:l.w,h:l.h,rotation:Number(l.rotation)||0}};canvas.setPointerCapture(e.pointerId);draw();$('imageLayerStatus').textContent=resize?'Resizing selected image layer.':'Moving selected image layer.';return;}if(sampleBackgroundMode){sampleBackgroundMode=false;canvas.style.cursor='default';$('imageLayerStatus').textContent='No image layer was under that point. Click directly on the background of the selected image layer.';return;}if($('template').value==='custom')return;if(templateEdit.pickColor){const x=Math.max(0,Math.min(canvas.width-1,Math.round(p.x))),y=Math.max(0,Math.min(canvas.height-1,Math.round(p.y)));const pixel=ctx.getImageData(x,y,1,1).data;$('patchColor').value='#'+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,'0')).join('');templateEdit.pickColor=false;canvas.style.cursor='default';$('generationStatus').textContent='Cover colour sampled. Now select the text area you want to replace.';return;}if(!templateEdit.enabled)return;templateEdit.start=p;templateEdit.selecting=true;templateEdit.rect={x:p.x,y:p.y,w:1,h:1};canvas.setPointerCapture(e.pointerId);draw();});
canvas.addEventListener('pointermove',e=>{if(edgeRepairMode&&edgeRepairDrawing){const layer=imageLayers[activeImageLayer];if(!layer)return;const next=edgeRepairLocalPoint(canvasPoint(e),layer);paintEdgeRepair(layer,edgeRepairLast||next,next);edgeRepairLast=next;draw();return;}if(foregroundAssistMode&&foregroundAssistDrawing){const p=canvasPoint(e);if(!foregroundAssistLastPoint||Math.hypot(p.x-foregroundAssistLastPoint.x,p.y-foregroundAssistLastPoint.y)>7){foregroundAssistLastPoint=p;addForegroundAssistMark(p);}return;}if(lassoExtractMode&&templateEdit.selecting){const p=canvasPoint(e),last=lassoPoints[lassoPoints.length-1];if(!last||Math.hypot(p.x-last.x,p.y-last.y)>3)lassoPoints.push(p);draw();return;}if(imageLayerGesture){const p=canvasPoint(e),g=imageLayerGesture,l=imageLayers[g.index];if(!l)return;const screenDx=p.x-g.start.x,screenDy=p.y-g.start.y,angle=-(g.original.rotation||0)*Math.PI/180,dx=screenDx*Math.cos(angle)-screenDy*Math.sin(angle),dy=screenDx*Math.sin(angle)+screenDy*Math.cos(angle);if(g.resize){const ratioX=(g.original.w+dx)/g.original.w,ratioY=(g.original.h+dy)/g.original.h,ratio=Math.max(.05,Math.abs(ratioX-1)>=Math.abs(ratioY-1)?ratioX:ratioY),limit=Math.min((canvas.width-g.original.x)/g.original.w,(canvas.height-g.original.y)/g.original.h);const scale=Math.min(ratio,limit);l.w=Math.max(12,g.original.w*scale);l.h=Math.max(12,g.original.h*scale);}else{l.x=Math.max(0,Math.min(canvas.width-l.w,g.original.x+dx));l.y=Math.max(0,Math.min(canvas.height-l.h,g.original.y+dy));}draw();return;}if(!templateEdit.selecting&&!templateEdit.enabled&&!templateEdit.pickColor&&detectedSections.length){const p=canvasPoint(e);const hit=detectedSections.some(section=>p.x>=section.rect.x&&p.x<=section.rect.x+section.rect.w&&p.y>=section.rect.y&&p.y<=section.rect.y+section.rect.h);canvas.style.cursor=hit?'pointer':'default';return;}if(!templateEdit.selecting)return;const p=canvasPoint(e),a=templateEdit.start;templateEdit.rect={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.max(1,Math.abs(p.x-a.x)),h:Math.max(1,Math.abs(p.y-a.y))};draw();});
canvas.addEventListener('pointercancel',()=>{if(edgeRepairDrawing){edgeRepairDrawing=false;edgeRepairLast=null;draw();}if(foregroundAssistDrawing){foregroundAssistDrawing=false;foregroundAssistLastPoint=null;}});canvas.addEventListener('pointerup',()=>{if(edgeRepairDrawing){edgeRepairDrawing=false;edgeRepairLast=null;draw();return;}if(foregroundAssistDrawing){foregroundAssistDrawing=false;foregroundAssistLastPoint=null;return;}if(lassoExtractMode&&templateEdit.selecting){templateEdit.selecting=false;lassoExtractMode=false;$('undoLassoPoint').disabled=true;canvas.style.cursor='default';const points=lassoPoints;lassoPoints=[];const source=templateEditedImages[$('template').value]||templateImages[$('template').value];if(!source||points.length<8){$('imageLayerStatus').textContent='Trace a larger closed outline around the component and try again.';draw();return;}const left=Math.max(0,Math.floor(Math.min(...points.map(p=>p.x)))),top=Math.max(0,Math.floor(Math.min(...points.map(p=>p.y)))),right=Math.min(canvas.width,Math.ceil(Math.max(...points.map(p=>p.x)))),bottom=Math.min(canvas.height,Math.ceil(Math.max(...points.map(p=>p.y))));if(right-left<8||bottom-top<8){$('imageLayerStatus').textContent='Lasso selection is too small. Try a larger outline.';draw();return;}const crop=document.createElement('canvas');crop.width=right-left;crop.height=bottom-top;const cropCtx=crop.getContext('2d');cropCtx.save();cropCtx.beginPath();const first=points[0],last=points[points.length-1];cropCtx.moveTo((last.x+first.x)/2-left,(last.y+first.y)/2-top);points.forEach((p,index)=>{const next=points[(index+1)%points.length];cropCtx.quadraticCurveTo(p.x-left,p.y-top,(p.x+next.x)/2-left,(p.y+next.y)/2-top);});cropCtx.closePath();cropCtx.clip();cropCtx.drawImage(source,-left,-top);cropCtx.restore();const extracted=new Image();extracted.onload=()=>{const name='Lasso extracted '+(imageLayers.length+1);imageLayers.push({img:extracted,x:left,y:top,w:right-left,h:bottom-top,name,opacity:1,rotation:0,flipX:false,flipY:false,visible:true,locked:false});activeImageLayer=imageLayers.length-1;$('imageLayerName').value=name;$('imageLayerStatus').textContent='Freeform lasso extracted as a transparent image layer. Refine its edges with background removal if needed.';draw();};extracted.onerror=()=>{$('imageLayerStatus').textContent='Could not create the freeform extracted layer.';};extracted.src=crop.toDataURL('image/png');draw();return;}if(imageLayerGesture){imageLayerGesture=null;$('imageLayerStatus').textContent='Image layer position saved. Download PNG to export the composition.';return;}if(!templateEdit.selecting)return;templateEdit.selecting=false;if(extractImageMode){extractImageMode=false;const r=templateEdit.rect;templateEdit.rect=null;canvas.style.cursor='default';if(!r||r.w<8||r.h<8){$('imageLayerStatus').textContent='Selection too small. Choose a larger image component and try again.';draw();return;}const source=templateEditedImages[$('template').value]||templateImages[$('template').value];if(!source){$('imageLayerStatus').textContent='The source image is not available for extraction.';draw();return;}const crop=document.createElement('canvas');crop.width=Math.max(1,Math.round(r.w));crop.height=Math.max(1,Math.round(r.h));crop.getContext('2d').drawImage(source,r.x,r.y,r.w,r.h,0,0,crop.width,crop.height);const extracted=new Image();extracted.onload=()=>{imageLayers.push({img:extracted,x:r.x,y:r.y,w:r.w,h:r.h,name:'Extracted component '+(imageLayers.length+1),opacity:1,rotation:0,flipX:false,flipY:false,visible:true,locked:false});activeImageLayer=imageLayers.length-1;$('imageLayerName').value=imageLayers[activeImageLayer].name;$('imageLayerStatus').textContent='Selected area extracted as an independent image layer. You can move, resize, rotate, flip, or replace it.';draw();};extracted.onerror=()=>{$('imageLayerStatus').textContent='Could not create the extracted image layer.';draw();};extracted.src=crop.toDataURL('image/png');draw();return;}if(templateEdit.cloneMode==='source'){if(!templateEdit.rect||templateEdit.rect.w<8||templateEdit.rect.h<8){templateEdit.rect=null;templateEdit.enabled=true;$('generationStatus').textContent='Choose a larger clean background patch. Try again.';draw();return;}templateEdit.cloneSource={...templateEdit.rect};templateEdit.rect=null;templateEdit.cloneMode='target';templateEdit.enabled=true;$('generationStatus').textContent='Step 2 of 2: drag over the text area to replace.';}else{const region={rect:{...templateEdit.rect},cloneSource:templateEdit.cloneSource?{...templateEdit.cloneSource}:null,headline:$('headline').value,support:$('support').value,patchColor:$('patchColor').value,textColor:$('templateTextColor').value,fontSize:$('templateFontSize').value,featherPercent:$('templateFeather').value,textAlign:$('templateTextAlign').value,offsetX:$('templateOffsetX').value,offsetY:$('templateOffsetY').value};templateEdit.regions.push(region);templateEdit.activeRegion=templateEdit.regions.length-1;refreshRegionSelector();templateEdit.rect=null;templateEdit.cloneSource=null;templateEdit.cloneMode=null;templateEdit.enabled=false;canvas.style.cursor='default';$('generationStatus').textContent='Replacement area '+templateEdit.regions.length+' saved. Edit its text or add another area.';}draw();});
canvas.addEventListener('pointercancel',()=>{if(foregroundAssistDrawing){foregroundAssistDrawing=false;foregroundAssistLastPoint=null;return;}if(lassoExtractMode){lassoExtractMode=false;lassoPoints=[];templateEdit.selecting=false;$('undoLassoPoint').disabled=true;canvas.style.cursor='default';draw();$('imageLayerStatus').textContent='Freeform extraction cancelled.';return;}if(extractImageMode){extractImageMode=false;templateEdit.selecting=false;templateEdit.rect=null;canvas.style.cursor='default';draw();$('imageLayerStatus').textContent='Component extraction cancelled.';return;}if(imageLayerGesture){imageLayerGesture=null;draw();return;}if(!templateEdit.selecting)return;templateEdit.selecting=false;templateEdit.rect=null;templateEdit.enabled=false;templateEdit.cloneMode=null;canvas.style.cursor='default';draw();$('generationStatus').textContent='Selection cancelled. Start the selection again.';});


document.addEventListener('keydown',event=>{if(event.key==='Escape'&&edgeRepairMode){edgeRepairMode='';edgeRepairDrawing=false;edgeRepairLast=null;canvas.style.cursor='default';$('imageLayerStatus').textContent='Edge repair brush cancelled.';draw();return;}if(lassoExtractMode&&(event.key==='Backspace'||event.key==='Delete')){event.preventDefault();if(lassoPoints.length>1){lassoPoints.pop();draw();$('imageLayerStatus').textContent='Last lasso point removed. '+lassoPoints.length+' outline points remain.';}return;}if(event.key==='Escape'&&lassoExtractMode){lassoExtractMode=false;lassoPoints=[];templateEdit.selecting=false;$('undoLassoPoint').disabled=true;canvas.style.cursor='default';draw();$('imageLayerStatus').textContent='Freeform extraction cancelled.';}if(event.key==='Escape'&&sampleBackgroundMode){sampleBackgroundMode=false;canvas.style.cursor='default';$('imageLayerStatus').textContent='Background sampling cancelled.';}});
canvas.addEventListener('keydown',event=>{
 if(lassoExtractMode&&(event.key==='Backspace'||event.key==='Delete')){event.preventDefault();return;}
 if(activeImageLayer>=0&&imageLayers[activeImageLayer]){
  const layer=imageLayers[activeImageLayer],step=event.shiftKey?10:1;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Delete','Backspace'].includes(event.key)){
   event.preventDefault();
   if(layer.locked){$('imageLayerStatus').textContent='This image layer is locked. Unlock it before moving or deleting it.';return;}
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
 const style=$('designStyle')?.value||'dark-brush-impact';const minimalStyles=['quiet-window-luxury','ink-wash-editorial','narrative-scroll-paint','botanical-stamp-pun','envelope-card-suite','luxury-editorial','japanese-ma-minimal','watercolor-field-notes'];const splitStyles=['editorial-hero-photo','magazine-type-layer','cinematic-contrast','surreal-macro-scale','liquid-mineral-tech','object-map-route','cutout-layer-reveal','masked-letter-window','torn-horizon-travel','glassmorphism-ui','retro-futurism'];$('layout').value=minimalStyles.includes(style)?'minimal':splitStyles.includes(style)?'split':'bold';generated=true;draw();$('generationStatus').textContent='Poster composition generated using '+style+' visual direction. For the full designer-grade image prompt, use Build designer-grade image prompt; then edit and export this local composition.'});
$('reset').addEventListener('click',()=>{Object.entries(defaults).forEach(([id,value])=>$(id).value=value);$('format').value='portrait';$('layout').value='bold';$('theme').value='midnight';$('accent').value='#ff7a24';generated=false;$('generationStatus').textContent='Reset complete. Enter a topic and select Generate poster.';draw()});
function trimTransparentImageLayer(layer){
 if(!layer||layer.locked)return false;
 const source=layer.img,w=source.naturalWidth||source.width,h=source.naturalHeight||source.height;
 if(!w||!h)return false;
 const sample=document.createElement('canvas');sample.width=w;sample.height=h;
 const sampleCtx=sample.getContext('2d',{willReadFrequently:true});sampleCtx.drawImage(source,0,0,w,h);
 const pixels=sampleCtx.getImageData(0,0,w,h).data;let left=w,top=h,right=-1,bottom=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]>8){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
 if(right<left||bottom<top||left===0&&top===0&&right===w-1&&bottom===h-1)return false;
 const cropW=right-left+1,cropH=bottom-top+1,crop=document.createElement('canvas');crop.width=cropW;crop.height=cropH;
 crop.getContext('2d').drawImage(source,left,top,cropW,cropH,0,0,cropW,cropH);
 const trimmed=new Image();
 trimmed.onload=()=>{
  if(!layer.trimOriginal)layer.trimOriginal={img:layer.img,x:layer.x,y:layer.y,w:layer.w,h:layer.h};
  const dx=(layer.flipX?(w-right-1):left)/w*layer.w,dy=(layer.flipY?(h-bottom-1):top)/h*layer.h,angle=(Number(layer.rotation)||0)*Math.PI/180;
  layer.x+=dx*Math.cos(angle)-dy*Math.sin(angle);layer.y+=dx*Math.sin(angle)+dy*Math.cos(angle);
  layer.w*=cropW/w;layer.h*=cropH/h;layer.img=trimmed;
  $('imageLayerStatus').textContent='Trimmed transparent margins. The visible artwork keeps its position, rotation and scale. Use Restore trim to undo.';draw();
 };
 trimmed.onerror=()=>{$('imageLayerStatus').textContent='Could not trim transparent margins from this image.';};
 trimmed.src=crop.toDataURL('image/png');return true;
}
$('trimTransparentLayer').addEventListener('click',()=>{
 const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}
 if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before trimming it.';return;}
 if(!trimTransparentImageLayer(layer))$('imageLayerStatus').textContent='No transparent outer margins were found. Remove the background first, then trim.';
});
$('restoreLayerTrim').addEventListener('click',()=>{
 const layer=imageLayers[activeImageLayer];if(!layer){$('imageLayerStatus').textContent='Select an image layer first.';return;}
 if(layer.locked){$('imageLayerStatus').textContent='Unlock this image layer before restoring its trim.';return;}
 if(!layer.trimOriginal){$('imageLayerStatus').textContent='This layer has no saved pre-trim version.';return;}
 const original=layer.trimOriginal;layer.img=original.img;layer.x=original.x;layer.y=original.y;layer.w=original.w;layer.h=original.h;delete layer.trimOriginal;
 $('imageLayerStatus').textContent='Original image bounds restored.';draw();
});
$('exportImageLayer').addEventListener('click',()=>{
 const layer=imageLayers[activeImageLayer];
 if(!layer){$('imageLayerStatus').textContent='Select an image layer before exporting it.';return;}
 const source=layer.img,nw=source.naturalWidth||source.width,nh=source.naturalHeight||source.height;
 if(!nw||!nh||!layer.w||!layer.h){$('imageLayerStatus').textContent='This image layer has no exportable image data.';return;}
 const angle=(Number(layer.rotation)||0)*Math.PI/180,scale=Math.max(nw/layer.w,nh/layer.h),cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
 const outW=Math.max(1,Math.ceil((layer.w*cos+layer.h*sin)*scale)),outH=Math.max(1,Math.ceil((layer.w*sin+layer.h*cos)*scale));
 const output=document.createElement('canvas');output.width=outW;output.height=outH;const out=output.getContext('2d');
 out.translate(outW/2,outH/2);out.scale(scale,scale);out.rotate(angle);out.scale(layer.flipX?-1:1,layer.flipY?-1:1);out.globalAlpha=Number.isFinite(layer.opacity)?layer.opacity:1;out.drawImage(source,-layer.w/2,-layer.h/2,layer.w,layer.h);
 const safeName=(layer.name||'image-layer').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'image-layer';
 const link=document.createElement('a');link.download='synvoraith-'+safeName+'.png';link.href=output.toDataURL('image/png');link.click();
 $('imageLayerStatus').textContent='Selected image layer exported as a transparent PNG with its current rotation, flips and opacity.';
});
$('export').addEventListener('click',()=>{draw(false);const a=document.createElement('a');a.download=$('template').value==='custom'?'synvoraith-poster.png':'synvoraith-'+$('template').value+'-template.png';a.href=canvas.toDataURL('image/png');a.click();$('generationStatus').textContent='PNG export started.'});

const designStyleGenes={"dark-brush-impact":"Dark brush impact — hard side-lit hero photography, dry-brush marks, oversized condensed type","doodle-sticker-board":"Doodle sticker board — paper noticeboard, hand-drawn stickers, playful handwritten type","screenprint-silhouette":"Screenprint silhouette — layered flat inks, symbolic silhouette, textured print grain","pop-burst-commercial":"Pop burst commercial — saturated colour field, comic halftones, bold outlined type","retro-kraft-collage":"Retro kraft collage — kraft paper, torn edges, tape, stamps and tactile layers","editorial-hero-photo":"Editorial hero photo — large realistic product photography with restrained editorial typography","quiet-window-luxury":"Quiet window luxury — soft natural light, matte surfaces, refined serif type and generous space","magazine-type-layer":"Magazine type layer — oversized typography interwoven with a strong photographic subject","ink-wash-editorial":"Ink wash editorial — paper fibres, expressive ink wash and calligraphic hierarchy","narrative-scroll-paint":"Narrative scroll paint — flowing landscape illustration, gold accents and open upper space","tactile-clay-diorama":"Tactile clay diorama — rounded miniature clay scene, paper craft and soft shadows","gouache-storybook":"Gouache storybook — lively painted scene, crayon edges and warm narrative energy","cinematic-contrast":"Cinematic contrast — dual emotional lighting zones and dramatic subject silhouette","surreal-macro-scale":"Surreal macro scale — monumental everyday object, tiny human-scale action, coherent lighting","liquid-mineral-tech":"Liquid mineral tech — dark stage, refractive metallic forms and precise minimal geometry","object-map-route":"Object map route — bright illustrated object as information canvas with hand-drawn paths","botanical-stamp-pun":"Botanical stamp pun — minimal stamp-like shapes forming a meaningful symbol","cutout-layer-reveal":"Cutout layer reveal — dimensional cut-paper typography revealing a second world","envelope-card-suite":"Envelope card suite — premium paper invitation, framed information card and formal hierarchy","masked-letter-window":"Masked letter window — giant letterforms used as windows into thematic photography","torn-horizon-travel":"Torn horizon travel — torn-paper panorama connecting landscape scenes","graphic-brutalism":"Graphic brutalism — oversized compressed typography, monochrome collage and marker accents","risograph-zine":"Risograph zine — limited-ink overprint, halftone texture and deliberate registration shifts","retro-futurism":"Retro futurism — atomic-age illustration, aged ink grain and optimistic geometric forms","glassmorphism-ui":"Glassmorphism UI — translucent frosted-glass panels, diffused glow and clean sans serif","luxury-editorial":"Luxury editorial — refined paper, high-contrast serif type and disciplined numbered details","japanese-ma-minimal":"Japanese ma minimal — quiet paper, restrained ink subject and intentional negative space","watercolor-field-notes":"Watercolor field notes — transparent washes, fine ink silhouettes and catalog-like labels","inflatable-transparent-pop":"Inflatable transparent pop — saturated ground, floating translucent sculptural forms","kinetic-action-type":"Kinetic action type — high-speed subject photography with giant receding display type"};
$('buildDesignPrompt').addEventListener('click',()=>{
 const topic=$('aiTopic').value.trim(),headline=$('headline').value.trim(),support=$('support').value.trim(),footer=$('footer').value.trim(),concept=$('concept').value.trim(),style=$('designStyle').value,format=$('format').value;
 if(!topic){$('designPromptStatus').textContent='Enter a topic before building the design prompt.';$('aiTopic').focus();return;}
 const aspect={portrait:'4:5 portrait',square:'1:1 square',landscape:'1.91:1 landscape',story:'9:16 vertical story'}[format]||'4:5 portrait';
 const palette=$('theme').value==='warm'?'warm ivory, charcoal and restrained burnt orange':$('theme').value==='orange'?'burnt orange, deep charcoal and warm cream':'deep charcoal, warm orange and soft ivory';
 const copy=[headline&&'Headline: “'+headline+'”',support&&'Supporting copy: “'+support+'”',footer&&'Brand/footer: “'+footer+'”'].filter(Boolean).join('\n');
 const prompt='Create a production-ready '+aspect+' poster for: '+topic+'.\n\nVISUAL GRAMMAR (locked style genes): '+designStyleGenes[style]+'.\n\nFRESH THEME VARIABLES:\nDesign device: '+(concept||'Create one memorable visual metaphor specific to the topic')+'.\nTheme palette: '+palette+'.\nComposition: establish one unmistakable focal point, create a clear reading path, balance image and copy density, and use deliberate foreground/background layering.\nInformation plan: prioritize the headline, support it with concise secondary copy, and place brand details in a quiet footer. Do not add decorative badges or claims that are not supplied.\n\nVERBATIM VISIBLE COPY — reproduce exactly, with no spelling changes:\n'+(copy||'Use only the supplied topic as visible text; do not invent claims or dates.')+'\n\nCRAFT AND QUALITY: high-end art direction, intentional typography hierarchy, excellent kerning and line breaks, coherent lighting/materials, crisp details, strong contrast, clean edges, print-ready finish. Keep all text legible and inside safe margins. No random filler text, watermarks, fake logos, fake QR codes, extra dates, prices, or UI buttons. Preserve the brand/footer wording exactly.\n\nOutput one finished poster image only.';
 $('designPrompt').value=prompt;$('copyDesignPrompt').disabled=false;$('sendVisualToImage').disabled=false;$('designPromptStatus').textContent='Designer-grade prompt built with '+style+' visual grammar. Copy it into an image-generation tool to render the artwork.';
});
$('sendVisualToImage').addEventListener('click',()=>{
 const topic=$('aiTopic').value.trim(),concept=$('concept').value.trim(),style=$('designStyle').value,format=$('format').value;
 if(!topic){$('designPromptStatus').textContent='Enter a poster topic before sending its visual concept to AI image generation.';$('aiTopic').focus();return;}
 const aspect={portrait:'vertical 4:5 composition',square:'square 1:1 composition',landscape:'wide 16:9 composition',story:'vertical 9:16 composition'}[format]||'vertical 4:5 composition';
 const palette=$('theme').value==='warm'?'warm ivory, charcoal and restrained burnt orange':$('theme').value==='orange'?'burnt orange, deep charcoal and warm cream':'deep charcoal, warm orange and soft ivory';
 const visualPrompt='Create a premium poster artwork background about '+topic+'.\nVisual concept: '+(concept||'Create one distinctive visual metaphor directly related to the topic')+'.\nArt direction: '+designStyleGenes[style]+'.\nPalette: '+palette+'.\nComposition: '+aspect+', one clear focal subject, strong depth, balanced negative space reserved for separately editable headline and supporting text, polished professional finish, crisp detail and coherent lighting.\nDo not render any text, letters, numbers, logos, watermarks, labels, UI, badges or typography. Artwork background only.';
 const promptField=document.getElementById('imagePrompt');
 if(!promptField){$('designPromptStatus').textContent='AI image generation is not available on this page.';return;}
 promptField.value=visualPrompt;
 const aspectField=document.getElementById('imageAspect');
 if(aspectField)aspectField.value=({portrait:'portrait',square:'square',landscape:'landscape',story:'story'})[format]||'portrait';
 $('designPromptStatus').textContent='Visual-only prompt sent to AI image generation. Text is intentionally excluded so you can add editable typography in Poster Studio.';
 const panel=document.getElementById('image-engine');
 panel?.scrollIntoView({behavior:'smooth',block:'start'});
 promptField.focus({preventScroll:true});
});
$('copyDesignPrompt').addEventListener('click',async()=>{const prompt=$('designPrompt').value;if(!prompt){$('designPromptStatus').textContent='Build the prompt before copying it.';return;}try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(prompt);}else{const fallback=document.createElement('textarea');fallback.value=prompt;fallback.setAttribute('readonly','');fallback.style.position='fixed';fallback.style.opacity='0';document.body.appendChild(fallback);fallback.select();const copied=document.execCommand('copy');fallback.remove();if(!copied)throw new Error('Clipboard copy was blocked');}$('designPromptStatus').textContent='Full image-generation prompt copied. Paste it into your image-generation tool.';}catch(error){$('designPrompt').focus();$('designPrompt').select();$('designPromptStatus').textContent='Automatic copy was blocked. The prompt is selected; press Ctrl+C to copy it.';}});
draw();