(()=>{
 const $=id=>document.getElementById(id),field=$('content');
 if(!field)return;
 const bar=document.createElement('div');bar.className='editor-bar';
 const title=document.createElement('strong');title.textContent='글과 사진 편집';
 const toggle=document.createElement('button');toggle.type='button';toggle.className='editor-switch';toggle.textContent='원문 보기';toggle.setAttribute('aria-pressed','false');bar.append(title,toggle);
 const canvas=document.createElement('div');canvas.className='visual-editor';canvas.setAttribute('aria-label','글과 사진 편집');
 const status=document.createElement('div');status.className='editor-status';status.setAttribute('role','status');
 field.before(bar,canvas,status);field.hidden=true;
 let blocks=[],active=null,raw=false,dirty=false;const urls=new Map();let generation=0;
 function sync(){if(raw)return;field.value=blocks.map(b=>b.type==='image'?'[[image:'+b.id+']]':b.text).join('');}
 function mark(){dirty=true;status.textContent='편집 중 · 저장 버튼을 눌러 반영하세요.';}
 function textBlock(text=''){return {type:'text',text};}
 function render(){generation++;const current=generation;canvas.replaceChildren();active=null;
 blocks=field.value.split(/(\[\[image:\d+\]\])/g).map(s=>{const m=/^\[\[image:(\d+)\]\]$/.exec(s);return m?{type:'image',id:m[1]}:textBlock(s)});
 draw(current);
 }
 async function loadImage(img,id,message,current){
  if(urls.has(id)){img.src=urls.get(id);return;}
  try{const token=sessionStorage.getItem('chunhyang_admin_token')||'';
   const r=await fetch('/api/admin/files/'+id,{headers:{authorization:'Bearer '+token}});if(!r.ok)throw Error();
   const blob=await r.blob();if(!blob.type.startsWith('image/'))throw Error();
   if(current!==generation)return;const url=URL.createObjectURL(blob);urls.set(id,url);img.src=url;
  }catch{if(current===generation){img.src='/api/files/'+id;message.textContent='사진을 불러오지 못하면 저장 상태와 파일을 확인하세요.';}}
 }
 function draw(current=generation){if(blocks.length&&blocks[0].type==='image')blocks.unshift(textBlock());if(blocks.length&&blocks[blocks.length-1].type==='image')blocks.push(textBlock());canvas.replaceChildren();blocks.forEach((b,index)=>{
  if(b.type==='text'){
   const input=document.createElement('textarea');b.input=input;input.className='text-block';input.value=b.text;input.placeholder='내용을 입력하세요. 여기에 커서를 두고 사진을 넣으면 글 사이에 삽입됩니다.';input.setAttribute('aria-label','본문 문단 '+(index+1));input.oninput=()=>{b.text=input.value;sync();mark()};input.onfocus=()=>{active={block:b,input}};input.onselect=()=>{active={block:b,input}};canvas.append(input);
  }else{
   const figure=document.createElement('figure');figure.className='image-block';const img=document.createElement('img');img.alt='본문 사진';
   const message=document.createElement('div');message.className='image-message';message.textContent='사진 불러오는 중…';
   img.onload=()=>{message.hidden=true};img.onerror=()=>{message.hidden=false;message.textContent='사진 미리보기를 불러오지 못했습니다. 첨부파일과 저장 상태를 확인하세요.'};
   const controls=document.createElement('div');controls.className='image-controls';const label=document.createElement('span');label.textContent='본문 사진';controls.append(label);
   for(const [name,delta] of [['위로 이동',-1],['아래로 이동',1]]){const btn=document.createElement('button');btn.type='button';btn.textContent=name;btn.disabled=index+delta<0||index+delta>=blocks.length;btn.onclick=()=>{const target=index+delta;[blocks[index],blocks[target]]=[blocks[target],blocks[index]];sync();generation++;draw();mark()};controls.append(btn)}
   const remove=document.createElement('button');remove.type='button';remove.className='danger';remove.textContent='본문에서 빼기';remove.onclick=()=>{blocks.splice(index,1);sync();generation++;draw();mark()};controls.append(remove);figure.append(img,message,controls);canvas.append(figure);loadImage(img,b.id,message,current);
  }
 });}
 function insert(id,file){
  if(raw){raw=false;field.hidden=true;canvas.hidden=false;toggle.textContent='원문 보기';toggle.setAttribute('aria-pressed','false');render();}
  const key=String(id);urls.set(key,URL.createObjectURL(file));
  let index=active?blocks.indexOf(active.block):-1;let tail;
  if(index>=0){const b=blocks[index],pos=active.input.selectionStart;tail=textBlock(b.text.slice(pos));blocks.splice(index,1,textBlock(b.text.slice(0,pos)),{type:'image',id:key},tail);}
  else {tail=textBlock('\n');blocks.push(textBlock('\n'),{type:'image',id:key},tail);}
  sync();generation++;draw();active={block:tail,input:tail.input};mark();
 }
 toggle.onclick=()=>{if(raw){raw=false;render();}else{sync();raw=true;}field.hidden=!raw;canvas.hidden=raw;toggle.textContent=raw?'사진 보며 편집':'원문 보기';toggle.setAttribute('aria-pressed',String(raw));};
 field.addEventListener('input',mark);
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 new MutationObserver(()=>{if($('status').textContent==='게시글 및 첨부파일 저장 완료'){dirty=false;status.textContent='저장 완료 · 등록한 글 보기에서 확인할 수 있습니다.';}}).observe($('status'),{childList:true});
 window.chunhyangEditor={render(){raw=false;field.hidden=true;canvas.hidden=false;toggle.textContent='원문 보기';toggle.setAttribute('aria-pressed','false');dirty=false;status.textContent='';render()},sync,insert,remove(id){if(raw){field.value=field.value.replaceAll('[[image:'+id+']]','');raw=false;field.hidden=true;canvas.hidden=false;toggle.textContent='원문 보기';render();mark();return;}blocks=blocks.filter(b=>b.type!=='image'||b.id!==String(id));sync();generation++;draw();mark()},clear(){generation++;for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();blocks=[];canvas.replaceChildren();dirty=false;}};
 render();
})();
