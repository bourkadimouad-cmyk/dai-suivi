/* ---------- PDF compression (pdf.js + pdf-lib, fully local) ---------- */
const sz=b=>b>=1048576?(b/1048576).toFixed(2)+" ميغابايت":Math.max(1,Math.round(b/1024))+" كيلوبايت";
async function compressPdf(file,onp,dpi=150,q=0.62){if(!window.pdfjsLib||!window.PDFLib)return null;
 const src=await pdfjsLib.getDocument({verbosity:0,isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer())}).promise;
 const out=await PDFLib.PDFDocument.create();const scale=dpi/72;
 for(let i=1;i<=src.numPages;i++){onp&&onp({i,n:src.numPages});const pg=await src.getPage(i);const v1=pg.getViewport({scale:1}),vp=pg.getViewport({scale});
  const c=document.createElement("canvas");c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:g,viewport:vp}).promise;
  const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let k=0;k<a.length;k+=4){const y=a[k]*.299+a[k+1]*.587+a[k+2]*.114;a[k]=a[k+1]=a[k+2]=y}g.putImageData(d,0,0);
  const blob=await new Promise(r=>c.toBlob(r,"image/jpeg",q));const img=await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
  const p=out.addPage([v1.width,v1.height]);p.drawImage(img,{x:0,y:0,width:v1.width,height:v1.height});c.width=c.height=0}
 const bytes=await out.save({useObjectStreams:true});return new File([bytes],file.name,{type:"application/pdf"})}
async function renderPdfInto(el,blob,max){el.innerHTML='<div class="pdfv"><div class="empty">جارٍ التحميل…</div></div>';
 try{const doc=await pdfjsLib.getDocument({verbosity:0,isEvalSupported:false,data:new Uint8Array(await blob.arrayBuffer())}).promise;const box=el.firstChild;box.innerHTML="";
  for(let i=1;i<=Math.min(doc.numPages,max||10);i++){const p=await doc.getPage(i),vp=p.getViewport({scale:1.4}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;box.appendChild(c);await p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise}
 }catch(e){el.innerHTML='<div class="pdfv empty">تعذر عرض الملف</div>'}}
