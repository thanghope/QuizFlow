// Browser workspace tools for the hosted teacher studio.
const studioKey='quizflow_studio_tools_v1';
let studioData={classes:[],courses:[],teachers:[],trash:[]};
try{
 const saved=JSON.parse(localStorage.getItem(studioKey)||'{}');
 for(const k of Object.keys(studioData))if(Array.isArray(saved[k]))studioData[k]=saved[k];
}catch(e){}
function saveStudio(){
 try{localStorage.setItem(studioKey,JSON.stringify(studioData));return true;}
 catch(e){toast('Không lưu được trong trình duyệt.');return false;}
}
const foldText=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const toolNames={classes:'Quản lý lớp',courses:'Khóa học',teachers:'Danh bạ giáo viên'};
const toolActions={classes:'Thêm lớp',courses:'Thêm khóa học',teachers:'Thêm liên hệ'};
let bankSelected=new Set(),bankQuery='',bankType='all',bankLimit=100,studioSearch='';
function toolCard(label,desc,ic,screen){
 return '<button class="studio-card" data-action="nav" data-id="'+screen+'"><span class="studio-card-icon">'+icon(ic)+'</span><strong>'+label+'</strong><small>'+desc+'</small></button>';
}
function studioDashboard(){
 $('main').innerHTML=head('Không gian giáo viên','Màn hình chính','Chọn khu vực để quản lý học liệu và giao bài.',button('Tạo đề thủ công','manual','plus','primary'))+
  '<div class="studio-search"><form id="studio-search-form"><label class="field">Tìm trong không gian làm việc<input id="studio-search-input" placeholder="Tìm đề, lớp, khóa học…"></label><button class="btn primary" type="submit">Tìm kiếm</button></form></div>'+
  '<div class="studio-cards">'+[
   ['Bài tập','Giao bài ôn tập','file','practice-assignments'],
   ['Đề thi','Tạo và chia sẻ bài thi','layers','exam-assignments'],
   ['Quản lý lớp','Danh sách học sinh','grid','classes'],
   ['Khóa học','Nhóm đề theo khóa','book','courses']
  ].map(x=>toolCard(...x)).join('')+'</div>'+
  '<div class="section-title"><h2>Nội dung và công cụ</h2></div><div class="studio-cards">'+[
   ['Ngân hàng câu hỏi','Tìm và ghép câu hỏi','bulb','question-bank'],
   ['Kho nội dung','Quản lý đề gốc','book','library'],
   ['Nhập đề','Từ Word, PDF, TXT','upload','import'],
   ['Danh bạ giáo viên','Lưu liên hệ','grid','teachers'],
   ['Thùng rác','Khôi phục mục đã xóa','trash','trash']
  ].map(x=>toolCard(...x)).join('')+'</div>'+
  '<p class="hint" style="margin-top:18px">Lớp, khóa học và danh bạ được lưu trên trình duyệt này. Bài giao được lưu khi tạo mã cho học sinh.</p>';
}
function toolEntityDialog(kind,id){
 const list=studioData[kind],item=list.find(x=>x.id===id)||{};
 let fields='<label class="field">Tên<input id="tool-name" maxlength="150" value="'+esc(item.name||'')+'"></label>';
 if(kind==='classes')fields+='<label class="field">Danh sách học sinh<textarea id="tool-students" rows="7" placeholder="Mỗi dòng một học sinh">'+esc((item.students||[]).join('\n'))+'</textarea></label>';
 if(kind==='courses')fields+='<label class="field">Mô tả<textarea id="tool-description" rows="3">'+esc(item.description||'')+'</textarea></label>'+
  '<label class="field">Đề trong khóa học<select id="tool-decks" multiple size="5">'+allDecks().map(d=>'<option value="'+esc(d.id)+'" '+((item.deckIds||[]).includes(d.id)?'selected':'')+'>'+esc(d.title)+'</option>').join('')+'</select></label>';
 if(kind==='teachers')fields+='<label class="field">Email liên hệ<input id="tool-email" type="email" value="'+esc(item.email||'')+'"></label>';
 openDialog((id?'Chỉnh sửa · ':'')+toolNames[kind],fields,id?'Lưu thay đổi':toolActions[kind],()=>{
  const name=$('tool-name').value.trim();if(!name){toast('Hãy nhập tên.');return;}
  const next={...item,id:id||uid(),name};
  if(kind==='classes')next.students=[...new Set($('tool-students').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean))];
  if(kind==='courses'){next.description=$('tool-description').value.trim();next.deckIds=[...$('tool-decks').selectedOptions].map(o=>o.value);}
  if(kind==='teachers'){const email=$('tool-email');if(!email.checkValidity()){email.reportValidity();return;}next.email=email.value.trim();}
  const i=list.findIndex(x=>x.id===next.id);if(i<0)list.unshift(next);else list[i]=next;
  saveStudio();closeDialog();render();toast('Đã lưu.');
 });
}
function moveToolToTrash(kind,id){
 const list=kind==='decks'?storage.decks:studioData[kind],item=list.find(x=>x.id===id);if(!item||id==='sample')return;
 openDialog('Chuyển vào thùng rác','<p>Chuyển <strong>'+esc(item.name||item.title)+'</strong> vào thùng rác trên trình duyệt này? Bài đã giao vẫn hoạt động.</p>','Chuyển vào thùng rác',()=>{
  const i=list.findIndex(x=>x.id===id);if(i<0)return;
  list.splice(i,1);studioData.trash.unshift({id:uid(),kind,item,deletedAt:new Date().toISOString()});
  saveStudio();if(kind==='decks')persist();closeDialog();nav();render();toast('Đã chuyển vào thùng rác.');
 });
}
function restoreTool(id){
 const t=studioData.trash.find(x=>x.id===id);if(!t)return;
 const list=t.kind==='decks'?storage.decks:studioData[t.kind];if(!list)return;
 if(list.some(x=>x.id===t.item.id)){toast('Mục này đã có trong danh sách.');return;}
 list.unshift(t.item);studioData.trash=studioData.trash.filter(x=>x.id!==id);
 saveStudio();if(t.kind==='decks')persist();nav();render();toast('Đã khôi phục.');
}
function purgeTool(id){
 const t=studioData.trash.find(x=>x.id===id);if(!t)return;
 openDialog('Xóa khỏi thùng rác','<p>Xóa vĩnh viễn <strong>'+esc(t.item.name||t.item.title)+'</strong> khỏi trình duyệt này? Không thể hoàn tác.</p>','Xóa vĩnh viễn',()=>{
  studioData.trash=studioData.trash.filter(x=>x.id!==id);saveStudio();closeDialog();render();toast('Đã xóa khỏi thùng rác.');
 });
}
function renderEntityList(kind){
 const list=studioData[kind],rows=list.map(x=>{
  let desc=kind==='classes'?((x.students||[]).length+' học sinh'+((x.students||[]).length?' · '+x.students.slice(0,5).join(', '):'')):kind==='courses'?((x.deckIds||[]).length+' đề'+(x.description?' · '+x.description:'')):(x.email||'Chưa có email');
  return '<div class="panel assignment-row"><div class="deck-icon">'+icon(kind==='courses'?'book':'grid')+'</div><div class="deck-info"><h3>'+esc(x.name)+'</h3><p class="muted small">'+esc(desc)+'</p></div><div class="row-actions">'+
   button('Sửa','tool-edit','edit','secondary',kind+'|'+x.id)+button('Thùng rác','tool-trash','trash','ghost',kind+'|'+x.id)+'</div></div>';
 }).join('');
 $('main').innerHTML=head('Không gian làm việc',toolNames[kind],'Dữ liệu mục này được lưu trên trình duyệt hiện tại.',button(toolActions[kind],'tool-add','plus','primary',kind))+
  (rows?'<div class="library-list">'+rows+'</div>':'<div class="panel empty"><h3>Chưa có mục nào</h3><p>Thêm mục mới để bắt đầu.</p></div>');
}
function bankEntries(){
 const out=[];for(const d of allDecks())for(let i=0;i<d.questions.length;i++)out.push({key:d.id+'|'+i,deck:d,index:i,q:d.questions[i]});return out;
}
function renderBankRows(){
 const box=$('bank-rows');if(!box)return;
 const query=foldText(bankQuery),items=bankEntries().filter(x=>(bankType==='all'||Q.type(x.q)===bankType)&&foldText(x.q.question+' '+x.deck.title).includes(query));
 box.innerHTML=(items.slice(0,bankLimit).map(x=>'<label class="bank-row"><input type="checkbox" data-bank-key="'+esc(x.key)+'" '+(bankSelected.has(x.key)?'checked':'')+'><span><strong>'+esc(x.q.question||'Câu chưa có nội dung')+'</strong><small>'+esc(x.deck.title)+' · Câu '+(x.index+1)+' · '+esc(typeLabels[Q.type(x.q)])+'</small></span></label>').join('')||'<div class="panel empty">Không tìm thấy câu hỏi.</div>')+
  (items.length>bankLimit?'<button class="btn secondary" data-action="bank-more">Xem thêm</button>':'');
 if($('bank-count'))$('bank-count').textContent=bankSelected.size+' câu đã chọn · '+items.length+' câu tìm thấy';
}
function renderBank(){
 $('main').innerHTML=head('Kho câu hỏi','Ngân hàng câu hỏi','Tìm câu từ các đề trong kho và ghép thành đề mới.',button('Tạo đề từ câu đã chọn','bank-create','plus','primary'))+
  '<div class="panel studio-handoff bank-filters"><label class="field">Tìm câu hỏi<input id="bank-query" value="'+esc(bankQuery)+'" placeholder="Nội dung hoặc tên đề"></label>'+
  '<label class="field">Loại câu<select id="bank-type"><option value="all">Tất cả</option>'+Object.entries(typeLabels).map(([k,v])=>'<option value="'+k+'" '+(bankType===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
  '<p class="muted small" id="bank-count"></p><div id="bank-rows" class="bank-rows"></div>';
 renderBankRows();
}
function createBankDeck(){
 const questions=bankEntries().filter(x=>bankSelected.has(x.key)&&Q.complete(x.q)).map(x=>JSON.parse(JSON.stringify(x.q)));
 if(!questions.length){toast('Hãy chọn câu hoàn chỉnh trước.');return;}
 draft={id:null,title:'Đề từ ngân hàng câu hỏi',source:'Ngân hàng câu hỏi',questions};bankSelected.clear();go('editor');
}
function renderTools(){
 if(screen==='overview'){studioDashboard();return true;}
 if(['classes','courses','teachers'].includes(screen)){renderEntityList(screen);return true;}
 if(screen==='question-bank'){renderBank();return true;}
 if(screen==='trash'){
  $('main').innerHTML=head('Kho nội dung','Thùng rác','Khôi phục hoặc xóa các mục đã chuyển vào thùng rác trên trình duyệt.')+
   (studioData.trash.length?'<div class="library-list">'+studioData.trash.map(t=>'<div class="panel assignment-row"><div class="deck-icon">'+icon('trash')+'</div><div class="deck-info"><h3>'+esc(t.item.name||t.item.title)+'</h3><p class="muted small">'+esc(t.kind==='decks'?'Đề':toolNames[t.kind]||'Mục')+'</p></div><div class="row-actions">'+button('Khôi phục','tool-restore','arrow','secondary',t.id)+button('Xóa vĩnh viễn','tool-purge','trash','ghost',t.id)+'</div></div>').join('')+'</div>':'<div class="panel empty"><h3>Thùng rác trống</h3></div>');
  return true;
 }
 if(screen==='practice-assignments'||screen==='exam-assignments'){
  const practice=screen==='practice-assignments',items=hostedAssignments.filter(a=>(a.mode||'exam')===(practice?'practice':'exam'));
  $('main').innerHTML=head('Giao bài',practice?'Bài tập':'Đề thi','Các mã đã tạo trên trình duyệt này.',button(practice?'Tạo bài tập':'Tạo đề thi','tool-publish','plus','primary',practice?'practice':'exam'))+
   (items.length?'<div class="library-list">'+items.map(a=>'<div class="panel assignment-row"><div class="deck-icon">'+icon('file')+'</div><div class="deck-info"><h3>'+esc(a.title)+'</h3><p class="muted small">Mã '+esc(a.code)+' · '+a.count+' câu'+(a.classId?' · '+esc(studioData.classes.find(c=>c.id===a.classId)?.name||'Lớp đã xóa'):'')+'</p></div><div class="row-actions">'+button('Sửa đề gốc','edit-published-source','edit','secondary',a.code)+button('Chia sẻ','share','arrow','primary',a.code)+'</div></div>').join('')+'</div>':'<div class="panel empty"><h3>Chưa có bài</h3><p>Tạo bài từ một đề trong kho nội dung.</p></div>');
  return true;
 }
 if(screen==='studio-search'){
  const q=foldText(studioSearch),hits=[...allDecks().map(d=>({label:d.title,kind:'Đề',screen:'library'})),...studioData.classes.map(d=>({label:d.name,kind:'Lớp',screen:'classes'})),...studioData.courses.map(d=>({label:d.name,kind:'Khóa học',screen:'courses'}))].filter(x=>foldText(x.label).includes(q));
  $('main').innerHTML=head('Tìm kiếm','Kết quả tìm kiếm','Từ khóa · '+esc(studioSearch))+(hits.length?'<div class="library-list">'+hits.map(x=>'<div class="panel assignment-row"><div class="deck-info"><h3>'+esc(x.label)+'</h3><p class="muted small">'+x.kind+'</p></div>'+button('Mở','nav','arrow','secondary',x.screen)+'</div>').join('')+'</div>':'<div class="panel empty">Không có kết quả.</div>');
  return true;
 }
 return false;
}
document.addEventListener('submit',e=>{
 if(e.target.id==='studio-search-form'){e.preventDefault();studioSearch=$('studio-search-input').value.trim();if(studioSearch)go('studio-search');}
});
document.addEventListener('input',e=>{
 if(e.target.id==='bank-query'){bankQuery=e.target.value;bankLimit=100;renderBankRows();}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='bank-type'){bankType=t.value;bankLimit=100;renderBankRows();}
 if(t.dataset.bankKey!==undefined){if(t.checked)bankSelected.add(t.dataset.bankKey);else bankSelected.delete(t.dataset.bankKey);renderBankRows();}
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
 const a=el.dataset.action,id=el.dataset.id||'',parts=id.split('|');
 if(a==='tool-add')toolEntityDialog(id);
 if(a==='tool-edit')toolEntityDialog(parts[0],parts[1]);
 if(a==='tool-trash')moveToolToTrash(parts[0],parts[1]);
 if(a==='tool-restore')restoreTool(id);
 if(a==='tool-purge')purgeTool(id);
 if(a==='bank-more'){bankLimit+=100;renderBankRows();}
 if(a==='bank-create')createBankDeck();
 if(a==='tool-publish')publishDialog(undefined,id);
});
