// Hosted workspace navigation and local draft tools.
const studioKey='quizflow_studio_tools_v1';
let studioData={trash:[]},studioSearch='';
try{
 const saved=JSON.parse(localStorage.getItem(studioKey)||'{}');
 if(Array.isArray(saved.trash))studioData.trash=saved.trash;
}catch(e){}
function saveStudio(){
 try{
  const saved=JSON.parse(localStorage.getItem(studioKey)||'{}');
  localStorage.setItem(studioKey,JSON.stringify({...saved,trash:studioData.trash}));
  return true;
 }catch(e){toast('Không lưu được trong trình duyệt.');return false;}
}
const foldText=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
function toolCard(label,desc,ic,screen){
 return '<button class="studio-card" data-action="nav" data-id="'+screen+'"><span class="studio-card-icon">'+icon(ic)+'</span><strong>'+label+'</strong><small>'+desc+'</small></button>';
}
function studioDashboard(){
 $('main').innerHTML=head('Không gian giáo viên','Màn hình chính','Quản lý đề và giao bài cho học sinh.',button('Tạo đề thủ công','manual','plus','primary'))+
  (!hostedStudio?quotaBanner():'')+
  (getRecovery()?'<div class="notice recovery-banner"><span><strong>Có đề đang soạn chưa lưu</strong> · '+esc(getRecovery().title)+'</span><div>'+button('Tiếp tục sửa','recover-draft','edit','secondary')+button('Bỏ','discard-recovery','close','ghost')+'</div></div>':'')+
  '<div class="studio-search"><form id="studio-search-form"><label class="field">Tìm đề<input id="studio-search-input" placeholder="Nhập tên đề…"></label><button class="btn primary" type="submit">Tìm kiếm</button></form></div>'+
  '<div class="studio-cards">'+[
   ['Bài tập','Giao bài ôn tập','file','practice-assignments'],
   ['Đề thi','Tạo và chia sẻ bài thi','layers','exam-assignments'],
   ['Giao bài','Tạo mã cho học sinh','layers','assignments'],
   ['Kho nội dung','Quản lý đề gốc','book','library']
  ].map(x=>toolCard(...x)).join('')+'</div>'+
  '<div class="section-title"><h2>Công cụ</h2></div><div class="studio-cards">'+[
   ['Nhập đề','Từ Word, PDF, TXT','upload','import'],
   ['Ôn tập','Làm thử và xem đáp án','bulb','study'],
   ['Thùng rác','Khôi phục đề gốc','trash','trash']
  ].map(x=>toolCard(...x)).join('')+'</div>';
}
function moveToolToTrash(kind,id){
 if(kind!=='decks'||id==='sample')return;
 const item=storage.decks.find(x=>x.id===id);if(!item)return;
 openDialog('Chuyển vào thùng rác','<p>Chuyển <strong>'+esc(item.title)+'</strong> vào thùng rác trên trình duyệt? Bài đã giao vẫn hoạt động.</p>','Chuyển vào thùng rác',()=>{
  storage.decks=storage.decks.filter(x=>x.id!==id);
  studioData.trash.unshift({id:uid(),kind,item,deletedAt:new Date().toISOString()});
  saveStudio();persist();closeDialog();nav();render();toast('Đã chuyển đề gốc vào thùng rác.');
 });
}
function restoreTool(id){
 const t=studioData.trash.find(x=>x.id===id&&x.kind==='decks');if(!t)return;
 if(storage.decks.some(x=>x.id===t.item.id)){toast('Đề đã có trong kho.');return;}
 storage.decks.unshift(t.item);studioData.trash=studioData.trash.filter(x=>x.id!==id);
 saveStudio();persist();nav();render();toast('Đã khôi phục đề.');
}
function purgeTool(id){
 const t=studioData.trash.find(x=>x.id===id&&x.kind==='decks');if(!t)return;
 openDialog('Xóa khỏi thùng rác','<p>Xóa vĩnh viễn đề gốc <strong>'+esc(t.item.title)+'</strong> khỏi trình duyệt? Không thể hoàn tác. Bài đã giao vẫn giữ nguyên.</p>','Xóa vĩnh viễn',()=>{
  studioData.trash=studioData.trash.filter(x=>x.id!==id);saveStudio();closeDialog();render();toast('Đã xóa đề gốc khỏi thùng rác.');
 });
}
function renderTools(){
 if(screen==='overview'){studioDashboard();return true;}
 if(screen==='trash'){
  const items=studioData.trash.filter(t=>t.kind==='decks');
  $('main').innerHTML=head('Kho nội dung','Thùng rác','Khôi phục hoặc xóa đề gốc đã chuyển vào thùng rác trên trình duyệt.')+
   (items.length?'<div class="library-list">'+items.map(t=>'<div class="panel assignment-row"><div class="deck-icon">'+icon('trash')+'</div><div class="deck-info"><h3>'+esc(t.item.title)+'</h3></div><div class="row-actions">'+button('Khôi phục','tool-restore','arrow','secondary',t.id)+button('Xóa vĩnh viễn','tool-purge','trash','ghost',t.id)+'</div></div>').join('')+'</div>':'<div class="panel empty"><h3>Thùng rác trống</h3></div>');
  return true;
 }
 if(screen==='practice-assignments'||screen==='exam-assignments'){
  const practice=screen==='practice-assignments',items=(hostedStudio?hostedAssignments:teacherData).filter(a=>(a.mode||'exam')===(practice?'practice':'exam'));
  $('main').innerHTML=head('Giao bài',practice?'Bài tập':'Đề thi',hostedStudio?'Các mã đã tạo trên trình duyệt này.':'Theo dõi các bài đã giao và kết quả học sinh.',button(practice?'Tạo bài tập':'Tạo đề thi','tool-publish','plus','primary',practice?'practice':'exam'))+
   (items.length?'<div class="library-list">'+items.map(a=>'<div class="panel assignment-row"><div class="deck-icon">'+icon('file')+'</div><div class="deck-info"><h3>'+esc(a.title)+'</h3><p class="muted small">Mã '+esc(a.code)+' · '+a.count+' câu</p></div><div class="row-actions">'+(hostedStudio?button('Sửa đề gốc','edit-published-source','edit','secondary',a.code)+button('Cách xóa','assignment-delete-help','trash','ghost',a.code):button('Kết quả','view-results','grid','secondary',a.code)+button('Xóa bài giao','delete-assignment','trash','ghost',a.code))+button('Chia sẻ','share','arrow','primary',a.code)+'</div></div>').join('')+'</div>':'<div class="panel empty"><h3>Chưa có bài</h3><p>Tạo bài từ một đề trong kho nội dung.</p></div>');
  return true;
 }
 if(screen==='studio-search'){
  const q=foldText(studioSearch),hits=allDecks().filter(d=>foldText(d.title).includes(q));
  $('main').innerHTML=head('Tìm kiếm','Kết quả tìm kiếm','Từ khóa · '+esc(studioSearch))+(hits.length?'<div class="library-list">'+hits.map(d=>deckRow(d,true)).join('')+'</div>':'<div class="panel empty">Không có kết quả.</div>');
  return true;
 }
 return false;
}
document.addEventListener('submit',e=>{
 if(e.target.id==='studio-search-form'){e.preventDefault();studioSearch=$('studio-search-input').value.trim();if(studioSearch)go('studio-search');}
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
 const a=el.dataset.action,id=el.dataset.id||'';
 if(a==='tool-restore')restoreTool(id);
 if(a==='tool-purge')purgeTool(id);
 if(a==='tool-publish')publishDialog(undefined,id);
});
