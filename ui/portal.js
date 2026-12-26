// Teacher workspace and student portal.
let online=false,hostedStudio=false,teacherKey='',teacherData=[],resultData=null,selectedAssignment='',studentInfo=null,studentAttempt=null;
let studentIndex=0,studentTimer=null,studentBusy=false,teacherAddresses=[],syncQueue=Promise.resolve(),loadSequence=0;
const params=new URLSearchParams(location.search);
let studentRoute=params.get('portal')==='student';
const localPortalKey='quizflow_portal_v1';
let localDB={};
try{localDB=JSON.parse(localStorage.getItem(localPortalKey)||'{}')||{};}catch(e){}
const publishedKey='quizflow_published_v1';
let hostedAssignments=[];
try{const saved=JSON.parse(localStorage.getItem(publishedKey)||'[]');if(Array.isArray(saved))hostedAssignments=saved;}catch(e){}
function rememberPublished(a,deckId){
 a={...a,deckId};
 hostedAssignments=[a,...hostedAssignments.filter(x=>x.code!==a.code)].slice(0,200);
 try{localStorage.setItem(publishedKey,JSON.stringify(hostedAssignments));}catch(e){}
}
function editPublishedSource(code){
 const a=hostedAssignments.find(x=>x.code===code);if(!a)return;
 const matches=allDecks().filter(d=>d.title===a.title);
 const d=a.deckId?getDeck(a.deckId):(matches.length===1?matches[0]:null);
 if(!d){toast('Không tìm thấy đề gốc trên trình duyệt này. Mở Thư viện đề để chọn đề.');return;}
 openDialog('Sửa đề gốc','<p>Thay đổi đề gốc sẽ không sửa bài đã giao. Sau khi lưu, hãy tạo bài giao mới để có mã mới.</p>','Mở trình sửa',()=>{
  closeDialog();draft=JSON.parse(JSON.stringify(d));if(d.id==='sample')draft.id=null;go('editor');
 });
}
function hidePublished(code){
 openDialog('Ẩn khỏi danh sách','<p>Ẩn mã <strong>'+esc(code)+'</strong> trên trình duyệt này? Học sinh vẫn có thể dùng mã. Để ngừng nhận bài, hãy đóng bài trong cổng giáo viên trên máy tính.</p>','Ẩn khỏi danh sách',()=>{
  hostedAssignments=hostedAssignments.filter(a=>a.code!==code);
  try{localStorage.setItem(publishedKey,JSON.stringify(hostedAssignments));}catch(e){}
  closeDialog();render();toast('Đã ẩn mục trên trình duyệt.');
 });
}
function assignmentDeleteHelp(code){
 openDialog('Xóa bài giao','<p>Mã <strong>'+esc(code)+'</strong> đang được lưu trong PostgreSQL. Để xóa bài và các lượt làm, mở cổng giáo viên trên máy tính, chọn Giao bài → Kết quả → Xóa bài giao.</p>'+
  '<p>Máy tính cần kết nối cùng cơ sở dữ liệu với Vercel. Thao tác này không thể hoàn tác trong ứng dụng.</p>','Đã hiểu',closeDialog);
}
function editAssigned(){
 const a=resultData?.assignment;if(!a||!Array.isArray(a.questions))return;
 if(resultData.attempts.length){toast('Đã có học sinh bắt đầu. Hãy đóng bài và tạo phiên bản mới.');return;}
 editingAssignment={code:a.code,settings:{description:a.description,minutes:a.minutes,closesAt:a.closesAt,mode:a.mode,showReview:a.showReview,shuffle:a.shuffle}};
 draft={id:'assignment-'+a.code,title:a.title,source:'Bài giao '+a.code,questions:JSON.parse(JSON.stringify(a.questions))};go('editor');
}
function deleteAssigned(code){
 const count=resultData?.assignment?.code===code?resultData.attempts.length:null;
 openDialog('Xóa vĩnh viễn bài giao','<p>Xóa bài <strong>'+esc(code)+'</strong>'+(count!==null?' và '+count+' lượt làm':' và toàn bộ lượt làm liên quan')+'? Học sinh sẽ không dùng được mã này. Ứng dụng không thể hoàn tác thao tác.</p>','Xóa vĩnh viễn',async()=>{
  try{
   await api('/api/assignments/'+encodeURIComponent(code),'DELETE');
   if(hostedStudio){
    hostedAssignments=hostedAssignments.filter(a=>a.code!==code);
    try{localStorage.setItem(publishedKey,JSON.stringify(hostedAssignments));}catch(e){}
    closeDialog();nav();render();
   }else{closeDialog();go('assignments');}
   toast('Đã xóa bài giao và các lượt làm.');
  }
  catch(e){toast(e.message);}
 });
}
const makeLocalId=()=>{const b=new Uint8Array(24);if(window.crypto?.getRandomValues)crypto.getRandomValues(b);else for(let i=0;i<b.length;i++)b[i]=Math.floor(Math.random()*256);return Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');};
const localEngine=QuizFlowEngine(localDB,makeLocalId);
function isStudentScreen(){return ['student','student-ready','student-quiz','student-result'].includes(screen);}
async function api(path,method='GET',body){
 if(hostedStudio&&method==='DELETE'&&path.startsWith('/api/assignments/')){
  const res=await fetch(path,{method});
  const data=await res.json();if(!res.ok)throw Error(data.error||'Không xóa được bài giao.');
  return data;
 }
 if(hostedStudio&&path==='/api/assignments'&&method==='POST'){
  const res=await fetch('/api/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error||'Không tạo được bài giao.'),{status:res.status,remainingToday:data.remainingToday,resetAt:data.resetAt});
  return data;
 }
 if(!online){
  try{const latest=JSON.parse(localStorage.getItem(localPortalKey)||'null');if(latest)Object.assign(localDB,latest);}catch(e){}
  const out=localEngine(method,path,body||{});
  try{localStorage.setItem(localPortalKey,JSON.stringify(localDB));}catch(e){throw Error('Không lưu được dữ liệu cục bộ.');}
  return JSON.parse(JSON.stringify(out));
 }
 const headers={'Content-Type':'application/json'};
 if(teacherKey&&!studentRoute)headers['X-Teacher-Key']=teacherKey;
 const res=await fetch(path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error||'Không thể xử lý yêu cầu.'),{status:res.status,remainingToday:data.remainingToday,resetAt:data.resetAt});return data;
}
function queueWorkspaceSync(){
 if(!online||!teacherKey||studentRoute)return;
 const snapshot=JSON.stringify(storage);
 syncQueue=syncQueue.then(()=>api('/api/workspace','PUT',JSON.parse(snapshot))).catch(()=>toast('Chưa đồng bộ được với máy chủ.'));
}
async function boot(){
 const supplied=params.get('teacher');
 if(supplied){teacherKey=supplied;try{sessionStorage.setItem('quizflow_teacher',supplied);}catch(e){}
  params.delete('teacher');try{history.replaceState(null,'',location.pathname+(params.toString()?'?'+params.toString():''));}catch(e){}
 }else try{teacherKey=sessionStorage.getItem('quizflow_teacher')||'';}catch(e){}
 if(location.protocol==='http:'||location.protocol==='https:'){
  try{
   const r=await fetch('/api/status');const j=await r.json();online=j.app==='QuizFlow'&&j.online===true;
   if(online&&j.hosted&&!studentRoute){hostedStudio=true;online=false;}
  }catch(e){}
 }
 if(hostedStudio){go('overview');return;}
 if(online&&!studentRoute&&teacherKey){
  try{const remote=await api('/api/workspace');
   if(remote&&Array.isArray(remote.decks)&&Array.isArray(remote.history)){
    storage=remote;try{localStorage.setItem(key,JSON.stringify(storage));}catch(e){}
   }else queueWorkspaceSync();
  }catch(e){teacherKey='';studentRoute=true;toast('Hãy mở lại liên kết giáo viên từ cửa sổ máy chủ.');}
 }
 if(online&&!teacherKey)studentRoute=true;
 if(studentRoute){go('student');const code=params.get('code');const resumed=await restoreStudent(code);if(code&&!resumed&&screen==='student'){$('student-code').value=code.toUpperCase();lookupStudent(code);}}
 else go(online&&location.pathname==='/vip'?'vip':'overview');
}
async function loadTeacherData(){
 if(hostedStudio)return;
 const seq=++loadSequence;
 try{const data=await api('/api/assignments');if(seq!==loadSequence)return;teacherData=data;
  if(['overview','assignments','practice-assignments','exam-assignments'].includes(screen))render();
 }catch(e){toast(e.message);}
}
function metric(label,value,ic,theme){return '<div class="panel metric"><div class="metric-icon '+theme+'">'+icon(ic)+'</div><div><div class="metric-value">'+value+'</div><div class="muted small">'+label+'</div></div></div>';}
function dashboardArt(){return '<svg class="dashboard-art" viewBox="0 0 250 160" aria-hidden="true"><circle cx="175" cy="75" r="68" fill="#ffffff12"/><circle cx="175" cy="75" r="49" fill="#ffffff12"/><g transform="rotate(-9 110 80)"><rect x="57" y="25" width="91" height="112" rx="12" fill="#a99aff"/><rect x="65" y="18" width="91" height="112" rx="12" fill="#fff"/><rect x="78" y="33" width="32" height="7" rx="3" fill="#6555dc"/><path d="M78 53h60M78 62h48M78 84h60M78 93h48" stroke="#c8c1f7" stroke-width="5" stroke-linecap="round"/></g><circle cx="164" cy="115" r="22" fill="#8ae1bf" stroke="#5b4bd2" stroke-width="4"/><path d="m154 115 7 7 13-15" fill="none" stroke="#176a51" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="m205 26 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#c5baff"/></svg>';}
function assignmentRow(a){
 const closed=!a.open||(a.closesAt&&Date.parse(a.closesAt)<=Date.now());
 return '<div class="panel assignment-row"><div class="deck-icon">'+icon('layers')+'</div><div class="deck-info"><h3>'+esc(a.title)+'</h3><div class="meta"><span class="tag '+(closed?'warn':'green')+'">'+(closed?'Đã đóng':'Đang mở')+'</span><span>Mã '+esc(a.code)+'</span><span>· '+a.count+' câu</span><span>· '+a.submissions+' bài nộp</span></div></div><div class="row-actions">'+
 button('Chia sẻ','share','arrow','secondary',a.code)+button('Kết quả','view-results','grid','primary',a.code)+button('Xóa bài giao','delete-assignment','trash','ghost',a.code)+'</div></div>';
}
function renderPortal(){
 if(studioLayout()&&screen==='assignments'){
  const decks=allDecks().filter(deckReady);
  $('main').innerHTML=head('Quản lý lớp học','Giao bài','Chọn đề, thiết lập thời gian và tạo liên kết cho học sinh.')+
   '<section class="panel studio-handoff"><div class="eyebrow">Bước 1</div><h2>Chọn đề đã hoàn chỉnh</h2>'+
   (decks.length?'<label class="field">Đề trong thư viện<select id="handoff-deck">'+decks.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.title)+' · '+d.questions.length+' câu</option>').join('')+'</select></label>'+
   '<div class="actions"><button class="btn primary" data-action="publish-selected">'+icon('layers')+' Tạo bài giao</button>'+button('Mở thư viện','nav','book','secondary','library')+'</div>':
   '<p>Chưa có đề hoàn chỉnh. Hãy tạo đề và điền đủ đáp án.</p><div class="actions">'+button('Tạo đề','manual','plus','primary')+'</div>')+'</section>'+
   '<div class="section-title"><div><h2>'+(hostedStudio?'Bài giao trên trình duyệt này':'Bài giao đã tạo')+'</h2><p>Chia sẻ mã hoặc liên kết với học sinh.</p></div></div>'+
   (!hostedStudio&&teacherData.length?'<div class="library-list">'+teacherData.map(assignmentRow).join('')+'</div>':hostedStudio&&hostedAssignments.length?'<div class="library-list">'+hostedAssignments.map(a=>'<div class="panel assignment-row"><div class="deck-icon">'+icon('layers')+'</div><div class="deck-info"><h3>'+esc(a.title)+'</h3><div class="meta">Mã '+esc(a.code)+' · '+a.count+' câu</div></div><div class="row-actions">'+button('Sửa đề gốc','edit-published-source','edit','secondary',a.code)+button('Xóa bài giao','delete-assignment','trash','ghost',a.code)+button('Chia sẻ','share','arrow','primary',a.code)+'</div></div>').join('')+'</div>':
   '<div class="panel empty"><h3>Chưa có bài giao</h3><p>Tạo bài giao để nhận mã học sinh.</p></div>');
  return;
 }
 if(hostedStudio&&screen==='overview'){
  $('main').innerHTML=head('Không gian giáo viên','Soạn đề trên web','Tạo và chỉnh sửa đề ngay trong trình duyệt của bạn.')+
   '<section class="dashboard-hero"><div><div class="hero-kicker">QUIZFLOW · GIÁO VIÊN</div><h2>Bắt đầu soạn đề</h2><p>Nhập tệp Word, PDF hoặc tạo câu hỏi thủ công.</p><div class="actions">'+
   button('Nhập đề','nav','upload','hero-button','import')+button('Tạo thủ công','manual','plus','hero-outline')+'</div></div>'+dashboardArt()+'</section>'+
   '<section class="panel studio-handoff"><h2>Lưu và giao bài</h2><p>Đề được lưu trong trình duyệt này. Mở mục Giao bài để tạo liên kết cho học sinh.</p><div class="actions">'+
   button('Mở thư viện','nav','book','secondary','library')+button('Giao bài','nav','layers','primary','assignments')+'</div></section>';
  return;
 }
 if(screen==='overview'){
  const count=teacherData.reduce((n,a)=>n+a.submissions,0),open=teacherData.filter(a=>a.open&&(!a.closesAt||Date.parse(a.closesAt)>Date.now())).length;
  $('main').innerHTML=head('Không gian giáo viên','Tổng quan lớp học','Quản lý đề thi, giao bài và theo dõi kết quả học sinh.')+
   quotaBanner()+
   (getRecovery()?'<div class="notice recovery-banner"><span><strong>Có đề đang soạn chưa lưu</strong> · '+esc(getRecovery().title)+'</span><div>'+button('Tiếp tục sửa','recover-draft','edit','secondary')+button('Bỏ','discard-recovery','close','ghost')+'</div></div>':'')+
   '<section class="dashboard-hero"><div><div class="hero-kicker">QUIZFLOW · GIÁO VIÊN</div><h2>Sẵn sàng giao bài?</h2><p>Chọn đề từ thư viện, tạo mã bài và theo dõi bài nộp của học sinh.</p><div class="actions">'+button('Tạo bài giao','publish','plus','hero-button')+button('Nhập đề mới','nav','upload','hero-outline','import')+'</div></div>'+dashboardArt()+'</section>'+
   '<div class="metrics">'+metric('Đề trong thư viện',allDecks().length,'book','violet')+metric('Bài đang mở',open,'layers','mint')+metric('Bài đã nộp',count,'check','amber')+'</div>'+
   '<div class="section-title"><div><h2>Bài giao gần đây</h2><p>Theo dõi các bài đã tạo cho học sinh.</p></div>'+button('Tất cả bài giao','nav','arrow','ghost','assignments')+'</div>'+
   (teacherData.length?'<div class="library-list">'+teacherData.slice(0,4).map(assignmentRow).join('')+'</div>':emptyAssignments())+
   (!online?'<div class="notice" style="margin-top:18px">Đang dùng bản cục bộ. Để học sinh làm trên thiết bị khác, hãy chạy bản máy chủ đi kèm.</div>':'');
 }
 if(screen==='assignments'){
  $('main').innerHTML=head('Quản lý lớp học','Giao bài','Tạo mã bài, chia sẻ cho học sinh và xem kết quả.',button('Tạo bài giao','publish','plus','primary'))+
   (teacherData.length?'<div class="library-list">'+teacherData.map(assignmentRow).join('')+'</div>':emptyAssignments())+
   (!online?'<div class="notice" style="margin-top:15px">Chế độ cục bộ chỉ chia sẻ trong cùng trình duyệt. Chạy máy chủ để dùng trên nhiều thiết bị.</div>':'');
 }
 if(screen==='results'){
  if(!resultData){$('main').innerHTML='<div class="panel empty">Đang tải kết quả…</div>';return;}
  const {assignment:a,attempts}=resultData,submitted=attempts.filter(t=>t.submittedAt),avg=submitted.length?submitted.reduce((n,t)=>n+(t.points??t.correct)/t.total*10,0)/submitted.length:0;
  $('main').innerHTML=head('Kết quả bài giao',esc(a.title),'Mã '+esc(a.code)+' · '+a.count+' câu hỏi',button('Về bài giao','nav','arrow','secondary','assignments'))+
   '<div class="metrics">'+metric('Đã nộp',submitted.length,'check','mint')+metric('Đang làm',attempts.length-submitted.length,'clock','violet')+metric('Điểm trung bình',submitted.length?avg.toFixed(1):'—','grid','amber')+'</div>'+
   '<div class="section-title"><h2>Danh sách học sinh</h2>'+button('Xuất CSV','export-results','file','secondary')+'</div>'+
   (attempts.length?'<div class="panel table-wrap"><table><thead><tr><th>Học sinh</th><th>Lớp</th><th>Trạng thái</th><th>Điểm</th><th></th></tr></thead><tbody>'+attempts.map(t=>'<tr><td>'+esc(t.student)+'</td><td>'+esc(t.className)+'</td><td><span class="tag '+(t.submittedAt?'green':'warn')+'">'+(t.submittedAt?'Đã nộp':'Đang làm')+'</span></td><td>'+(t.submittedAt?((t.points??t.correct)/t.total*10).toFixed(1):'—')+'</td><td>'+(t.submittedAt?button('Chi tiết','attempt-detail','file','ghost',t.id):'')+'</td></tr>').join('')+'</tbody></table></div>':'<div class="panel empty"><h3>Chưa có học sinh tham gia</h3><p>Chia sẻ mã bài để học sinh bắt đầu làm.</p></div>')+
   '<div class="actions">'+button('Chia sẻ mã bài','share','arrow','primary',a.code)+button(a.open?'Đóng bài':'Mở lại bài','toggle-assignment','clock','secondary',a.code)+button('Sửa bài giao','edit-assignment','edit','secondary',a.code)+button('Xóa bài giao','delete-assignment','trash','ghost',a.code)+'</div>';
 }
 if(screen==='attempt-review'){
  const t=resultData?.attempts.find(a=>a.id===selectedAttemptReview);
  if(!t){$('main').innerHTML='<div class="panel empty">Không tìm thấy bài làm.</div>';return;}
  $('main').innerHTML=head('Xem lại bài làm',esc(t.student),'Lớp '+esc(t.className)+' · '+esc(resultData.assignment.title),button('Về danh sách','review-back','arrow','secondary'))+
   '<div class="panel result-panel"><div class="result-score">'+((t.points??t.correct)/t.total*10).toFixed(1)+' / 10</div><p class="muted">'+t.correct+' / '+t.total+' câu đúng hoàn toàn</p></div>'+
   reviewWorkspace(t.review,t.review.map(q=>q.selected));
 }
 if(isStudentScreen())renderStudent();
}
function emptyAssignments(){return '<div class="panel empty"><div class="heading-icon">'+icon('layers')+'</div><h3>Chưa có bài giao</h3><p>Tạo bài từ thư viện để học sinh có thể nhập mã và làm bài.</p><div class="actions" style="justify-content:center">'+button('Tạo bài giao','publish','plus','primary')+'</div></div>';}
function publishDialog(id,initialMode='exam'){
 const decks=allDecks().filter(deckReady),initial=decks.find(d=>d.id===id)||decks[0];
 if(!initial){toast('Hãy hoàn chỉnh ít nhất một đề trước khi giao.');return;}
 openDialog('Tạo bài giao','<label class="field">Đề trong thư viện<select id="pub-deck">'+decks.map(d=>'<option value="'+esc(d.id)+'" '+(d.id===initial.id?'selected':'')+'>'+esc(d.title)+' · '+d.questions.length+' câu</option>').join('')+'</select></label>'+
 '<label class="field">Tên bài giao<input id="pub-title" value="'+esc(initial.title)+'"></label>'+
 '<label class="field">Hướng dẫn cho học sinh<textarea id="pub-description" rows="2" placeholder="Nhập hướng dẫn nếu cần"></textarea></label>'+
 '<label class="field">Khu vực học sinh<select id="pub-mode"><option value="exam" '+(initialMode==='exam'?'selected':'')+'>Thi / Kiểm tra</option><option value="practice" '+(initialMode==='practice'?'selected':'')+'>Ôn tập</option></select></label>'+
 '<label class="field">Thời gian làm bài<select id="pub-minutes">'+[0,5,10,15,20,30,45,60,90,120].map(n=>'<option value="'+n+'" '+(n===(initialMode==='practice'?0:30)?'selected':'')+'>'+(n?n+' phút':'Không giới hạn')+'</option>').join('')+'</select></label>'+
 '<label class="field">Hạn nộp (tùy chọn)<input id="pub-close" type="datetime-local"></label>'+
 '<label><input id="pub-shuffle" type="checkbox"> Đảo thứ tự câu hỏi</label><label><input id="pub-review" type="checkbox" checked> Cho học sinh xem đáp án sau khi nộp</label>', 'Tạo mã bài',async()=>{
 const d=getDeck($('pub-deck').value),title=$('pub-title').value.trim(),close=$('pub-close').value;
 if(!title){toast('Hãy nhập tên bài giao.');return;}
 if(close&&new Date(close).getTime()<=Date.now()){toast('Hạn nộp phải ở tương lai.');return;}
 const payload={title,description:$('pub-description').value,questions:d.questions,deck:d,mode:$('pub-mode').value,minutes:+$('pub-minutes').value,closesAt:close?new Date(close).toISOString():null,shuffle:$('pub-shuffle').checked,showReview:$('pub-review').checked};
 try{const a=await api('/api/assignments','POST',payload);if(hostedStudio)rememberPublished(a,d.id);closeDialog();go('assignments');shareDialog(a.code);}
 catch(e){toast(e.message);}
 });
 $('pub-deck').addEventListener('change',()=>{$('pub-title').value=getDeck($('pub-deck').value).title;});
 $('pub-mode').addEventListener('change',()=>{$('pub-minutes').value=$('pub-mode').value==='practice'?'0':'30';});
}
function studentUrl(code,base){
 const u=new URL(base||location.href);u.search='';u.hash='';u.searchParams.set('portal','student');if(code)u.searchParams.set('code',code);return u.href;
}
async function shareDialog(code){
 teacherAddresses=[];
 if(online){try{teacherAddresses=(await api('/api/connection')).addresses;}catch(e){}}
 const bases=online&&teacherAddresses.length?teacherAddresses:[location.href];
 const links=bases.map(b=>studentUrl(code,b));
 openDialog('Chia sẻ bài giao','<div class="share-code"><span class="muted small">Mã bài</span><strong>'+esc(code)+'</strong></div>'+
 '<label class="field">Liên kết cho học sinh<select id="share-link">'+links.map(l=>'<option value="'+esc(l)+'">'+esc(l)+'</option>').join('')+'</select></label>'+
 '<p class="hint">'+(hostedStudio?'Học sinh mở liên kết này hoặc nhập mã tại cổng học sinh.':online?'Học sinh mở liên kết hoặc nhập mã tại cổng học sinh. Các thiết bị cần truy cập được máy chủ.':'Liên kết cục bộ chỉ dùng trong cùng trình duyệt. Chạy máy chủ để chia sẻ sang thiết bị khác.')+'</p>','Sao chép liên kết',async()=>{
 const val=$('share-link').value;
 try{await navigator.clipboard.writeText(val);toast('Đã sao chép liên kết.');}
 catch(e){const input=document.createElement('textarea');input.value=val;$('dialog-body').appendChild(input);input.select();try{document.execCommand('copy');toast('Đã sao chép liên kết.');}catch(e){toast('Hãy chọn và sao chép liên kết.');}input.remove();}
 });
}
async function viewResults(code){
 selectedAssignment=code;resultData=null;go('results');
 try{const r=await api('/api/assignments/'+encodeURIComponent(code)+'/results');if(screen==='results'&&selectedAssignment===code){resultData=r;render();}}
 catch(e){toast(e.message);go('assignments');}
}
let selectedAttemptReview='';
function detailDialog(id){
 const t=resultData?.attempts.find(a=>a.id===id);if(!t)return;
 selectedAttemptReview=id;go('attempt-review');
}
function exportResults(){
 if(!resultData)return;
 const rows=[['Họ tên','Lớp','Trạng thái','Điểm','Số câu đúng','Tổng câu'],...resultData.attempts.map(t=>[t.student,t.className,t.submittedAt?'Đã nộp':'Đang làm',t.submittedAt?((t.points??t.correct)/t.total*10).toFixed(1):'',t.correct??'',t.total])];
 const csv='\ufeff'+rows.map(r=>r.map(v=>{let s=String(v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='QuizFlow-'+selectedAssignment+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function backupWorkspace(){
 const blob=new Blob([JSON.stringify({format:'QuizFlow-workspace-1',decks:storage.decks,history:storage.history},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='QuizFlow-sao-luu.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportDeck(id){
 const deck=getDeck(id);if(!deck)return;
 const blob=new Blob([JSON.stringify({format:'QuizFlow-workspace-1',decks:[deck],history:[]},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='QuizFlow-de-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function restoreWorkspace(){
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
 input.onchange=async()=>{
  if(!input.files[0])return;
  try{
   const data=JSON.parse(await input.files[0].text());
   if(data.format!=='QuizFlow-workspace-1'||!Array.isArray(data.decks))throw Error('Tệp sao lưu không đúng định dạng.');
   const valid=data.decks.filter(d=>typeof d.title==='string'&&Array.isArray(d.questions)&&d.questions.length&&d.questions.every(q=>q&&typeof q.question==='string'&&(Q.type(q)==='tf'?Array.isArray(q.statements):Q.type(q)==='short'?Array.isArray(q.accepted):Array.isArray(q.options))));
   const next={decks:storage.decks.slice(),history:storage.history.slice()};
   let count=0;for(const d of valid){if(d.id==='sample'||next.decks.some(x=>x.id===d.id))continue;next.decks.push({...d,id:d.id||uid(),source:d.source||'Khôi phục'});count++;}
   let histories=0;for(const h of Array.isArray(data.history)?data.history:[]){if(h&&typeof h.title==='string'&&!next.history.some(x=>JSON.stringify(x)===JSON.stringify(h))){next.history.push(h);histories++;}}
   if(!hostedStudio){await syncQueue;await api('/api/workspace','PUT',next);}storage=next;
   if(persist()){nav();render();loadBilling();toast('Đã khôi phục '+count+' đề và '+histories+' lượt làm.');}
  }catch(e){toast(e.message||'Không đọc được tệp sao lưu.');}
 };
 input.click();
}
function studentHeader(){
 $('topbar').innerHTML='<div class="student-brand"><span class="brandmark">'+icon('layers')+'</span><span>QuizFlow</span><span class="tag">Cổng học sinh</span></div>'+
 (!online?'<button class="btn ghost" data-action="teacher-local">Về giáo viên</button>':'<span class="top-right"><span class="local-dot"></span> Cổng làm bài</span>');
}
let studentMode='exam',shortSaveTimer=null,pendingShort=null;
function renderStudent(){
 studentHeader();
 if(screen==='student'){
  $('main').innerHTML='<div class="student-lobby"><section class="setup-hero student-hero"><div class="hero-kicker">QUIZFLOW · HỌC SINH</div><h1>Không gian học tập</h1><p>Chọn ôn tập hoặc thi, sau đó nhập mã bài giáo viên cung cấp.</p></section>'+
   '<section class="panel lobby-body"><div class="setup-label"><strong>Chọn khu vực</strong></div><div class="mode-grid">'+
   [['practice','Ôn tập','Kiểm tra và xem đáp án từng câu.','check'],['exam','Thi / Kiểm tra','Nộp bài để xem kết quả.','file']].map(([id,label,desc,ic])=>'<button class="mode-tile '+(studentMode===id?'selected':'')+'" data-action="student-mode" data-id="'+id+'"><span class="heading-icon">'+icon(ic)+'</span><span><strong>'+label+'</strong><small>'+desc+'</small></span></button>').join('')+'</div>'+
   '<form id="join-form" class="dialog-fields" style="margin-top:20px"><label class="field">Mã '+(studentMode==='practice'?'ôn tập':'bài thi')+'<input id="student-code" maxlength="7" required autocomplete="off" placeholder="Ví dụ ABC1234" style="text-transform:uppercase;letter-spacing:2px"></label><button class="btn primary" type="submit">Tìm bài '+icon('arrow')+'</button></form>'+
   (rememberedAttempt()?'<button class="btn ghost" data-action="resume-student">Tiếp tục lượt làm trước</button>':'')+'</section></div>';
 }
 if(screen==='student-ready'){
  const a=studentInfo;
  $('main').innerHTML='<div class="student-lobby"><section class="setup-hero"><div class="source-pill">'+icon('file')+' Mã '+esc(a.code)+'</div><h1>'+esc(a.title)+'</h1><p>'+(a.mode==='practice'?'Ôn tập':'Thi / Kiểm tra')+' · '+a.count+' câu · '+(a.minutes?a.minutes+' phút':'Không giới hạn thời gian')+'</p></section>'+
   '<section class="panel lobby-body">'+(a.description?'<p class="notice">'+esc(a.description)+'</p>':'')+
   (a.closesAt?'<p class="hint">Hạn nộp '+esc(new Date(a.closesAt).toLocaleString('vi-VN'))+'</p>':'')+
   '<form id="start-form" class="dialog-fields"><label class="field">Họ và tên<input id="student-name" required maxlength="100" placeholder="Nhập họ tên đầy đủ"></label><label class="field">Lớp<input id="student-class" required maxlength="60" placeholder="Ví dụ 12A1"></label><button class="btn primary" type="submit">Bắt đầu '+icon('arrow')+'</button></form>'+
   '<button class="btn ghost" data-action="student-home">Quay lại</button></section></div>';
 }
 if(screen==='student-quiz'){
  const s=studentAttempt,q=s.questions[studentIndex],r=s.answers[studentIndex],checked=s.feedback?.[studentIndex],practice=s.mode==='practice';
  $('main').innerHTML='<div class="student-narrow wide">'+head(practice?'Ôn tập':'Thi / Kiểm tra',esc(s.title),esc(s.student)+' · '+esc(s.className))+
   '<div class="quiz-layout"><section class="panel quiz-card"><div class="meta"><span class="tag">Câu '+(studentIndex+1)+' / '+s.questions.length+'</span><span class="tag">'+typeLabels[Q.type(q)]+'</span><span class="spacer"></span>'+mobileGridButton('student')+'</div>'+
   '<h2 style="margin-top:12px;white-space:pre-wrap">'+esc(q.question)+'</h2>'+responseControl(q,r,'student',!!checked)+(checked?feedbackBox(checked):'')+
   (practice&&!checked?'<div class="actions"><button class="btn secondary" data-action="check-student" '+(Q.answered(q,r)?'':'disabled')+'>Kiểm tra đáp án</button></div>':'')+
   '<div class="actions"><button class="btn secondary" data-action="student-prev" '+(studentIndex===0?'disabled':'')+'>Câu trước</button><span class="spacer"></span><button class="btn primary" data-action="'+(studentIndex===s.questions.length-1?'student-submit':'student-next')+'">'+(studentIndex===s.questions.length-1?'Nộp bài':'Câu tiếp theo')+'</button></div></section>'+
   quizSide(s.questions,s.answers,studentIndex,null,'student-jump',s.feedback,'student-clock',s.deadline,'student-submit')+'</div></div>';
 }
 if(screen==='student-result'){
  const s=studentAttempt;
  $('main').innerHTML='<div class="student-narrow wide"><section class="panel result-panel"><div class="eyebrow">Đã nộp bài</div><h1>'+esc(s.title)+'</h1><div class="result-score">'+((s.points??s.correct)/s.total*10).toFixed(1)+' / 10</div><p class="muted">'+s.correct+' / '+s.total+' câu đúng hoàn toàn · '+esc(s.student)+'</p><div class="actions">'+button('Về cổng học sinh','student-home','arrow','primary')+'</div></section>'+
   (s.review?reviewWorkspace(s.review,s.review.map(q=>q.selected)):'')+'</div>';
 }
}
function queueStudentShort(i,value){
 if(studentAttempt.feedback?.[i])return;
 studentAttempt.answers[i]=value;
 refreshQuizProgress(studentAttempt.questions,studentAttempt.answers,studentIndex,null,'student-jump',studentAttempt.feedback);
 const b=document.querySelector('[data-action=check-student]');if(b)b.disabled=!Q.answered(studentAttempt.questions[i],value);
 clearTimeout(shortSaveTimer);
 if(pendingShort&&pendingShort.i!==i)flushStudentShort();
 pendingShort={i,value};shortSaveTimer=setTimeout(flushStudentShort,300);
}
function flushStudentShort(){
 clearTimeout(shortSaveTimer);if(!pendingShort||!studentAttempt)return;
 const {i,value}=pendingShort,id=studentAttempt.id;pendingShort=null;
 studentSaveChain=studentSaveChain.then(()=>api('/api/attempts/'+encodeURIComponent(id),'PATCH',{index:i,answer:value})).catch(()=>toast('Chưa lưu được câu trả lời.'));
}

let studentSaveChain=Promise.resolve();
function rememberedAttempt(){try{return sessionStorage.getItem('quizflow_attempt');}catch(e){return null;}}
function rememberAttempt(id){try{if(id)sessionStorage.setItem('quizflow_attempt',id);else sessionStorage.removeItem('quizflow_attempt');}catch(e){}}
function stopStudentTimer(){if(studentTimer){clearInterval(studentTimer);studentTimer=null;}}
function startStudentTimer(){
 stopStudentTimer();if(!studentAttempt?.deadline||studentAttempt.submittedAt)return;
 studentTimer=setInterval(()=>{
  if(screen!=='student-quiz')return;
  const left=Math.ceil((studentAttempt.deadline-Date.now())/1000);
  if($('student-clock'))$('student-clock').textContent=clockText(left);
  if(left<=0&&!studentBusy)submitStudent();
 },500);
}
async function lookupStudent(code,expectedMode){
 try{const info=await api('/api/join/'+encodeURIComponent(code.trim().toUpperCase()));
  if(expectedMode&&info.mode!==expectedMode){toast('Mã này thuộc khu vực '+(info.mode==='practice'?'Ôn tập':'Thi / Kiểm tra')+'.');return;}
  studentInfo=info;go('student-ready');}
 catch(e){toast(e.message);}
}
function enterAttempt(a){
 studentAttempt=a;studentIndex=0;rememberAttempt(a.id);
 if(a.submittedAt){stopStudentTimer();go('student-result');}
 else{go('student-quiz');startStudentTimer();}
}
async function restoreStudent(expectedCode){
 const id=rememberedAttempt();if(!id)return false;
 try{const a=await api('/api/attempts/'+encodeURIComponent(id));if(expectedCode&&a.code!==expectedCode.toUpperCase())return false;enterAttempt(a);return true;}
 catch(e){rememberAttempt(null);toast('Không thể tiếp tục lượt làm trước.');return false;}
}
function saveStudentAnswer(i,a){
 flushStudentShort();
 const id=studentAttempt.id;studentAttempt.answers[i]=a;renderStudent();
 studentSaveChain=studentSaveChain.then(()=>api('/api/attempts/'+encodeURIComponent(id),'PATCH',{index:i,answer:a})).catch(()=>{toast('Chưa lưu được câu trả lời. Hãy kiểm tra kết nối trước khi nộp.');});
}
function studentSubmitDialog(){
 const n=studentAttempt.questions.filter((q,i)=>!Q.answered(q,studentAttempt.answers[i])).length;
 openDialog('Nộp bài', '<p>'+(n?'Bạn còn '+n+' câu chưa trả lời. Bạn có muốn nộp bài?':'Bạn đã trả lời tất cả câu hỏi. Bạn có muốn nộp bài?')+'</p>','Nộp bài',()=>{closeDialog();submitStudent();});
}
async function submitStudent(){
 if(studentBusy||!studentAttempt)return;
 studentBusy=true;
 try{
  flushStudentShort();
  await studentSaveChain;
  const a=await api('/api/attempts/'+encodeURIComponent(studentAttempt.id)+'/submit','POST',{answers:studentAttempt.answers});
  stopStudentTimer();studentAttempt=a;rememberAttempt(null);go('student-result');
 }catch(e){toast('Chưa nộp được bài: '+e.message);}
 finally{studentBusy=false;}
}
function studentHome(){
 stopStudentTimer();if(studentAttempt?.submittedAt)rememberAttempt(null);
 studentAttempt=null;studentInfo=null;go('student');
}
document.addEventListener('submit',async e=>{
 if(e.target.id==='join-form'){e.preventDefault();lookupStudent($('student-code').value,studentMode);}
 if(e.target.id==='start-form'){
  e.preventDefault();if(studentBusy)return;studentBusy=true;
  try{const a=await api('/api/join/'+encodeURIComponent(studentInfo.code)+'/start','POST',{student:$('student-name').value,className:$('student-class').value});studentSaveChain=Promise.resolve();enterAttempt(a);}
  catch(err){toast(err.message);}finally{studentBusy=false;}
 }
});
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
 const a=el.dataset.action,id=el.dataset.id;
 switch(a){
  case 'open-student':window.open(studentUrl(''),'_blank');break;
  case 'teacher-local':stopStudentTimer();studentRoute=false;try{history.replaceState(null,'',location.pathname);}catch(e){}go('overview');break;
  case 'publish':publishDialog();break;
  case 'publish-deck':publishDialog(id);break;
  case 'backup':backupWorkspace();break;
  case 'export-deck':exportDeck(id);break;
  case 'export-selected':if($('handoff-deck'))exportDeck($('handoff-deck').value);break;
  case 'publish-selected':if($('handoff-deck'))publishDialog($('handoff-deck').value);break;
  case 'edit-published-source':editPublishedSource(id);break;
  case 'hide-published':hidePublished(id);break;
  case 'assignment-delete-help':assignmentDeleteHelp(id);break;
  case 'edit-assignment':editAssigned();break;
  case 'delete-assignment':deleteAssigned(id);break;
  case 'restore':restoreWorkspace();break;
  case 'share':shareDialog(id);break;
  case 'view-results':viewResults(id);break;
  case 'attempt-detail':detailDialog(id);break;
  case 'review-back':go('results');break;
  case 'export-results':exportResults();break;
  case 'toggle-assignment':{
   const current=resultData?.assignment;if(!current)break;
   try{await api('/api/assignments/'+encodeURIComponent(id),'PATCH',{open:!current.open});viewResults(id);toast(current.open?'Đã đóng bài.':'Đã mở lại bài.');}catch(err){toast(err.message);}break;
  }
  case 'student-home':studentHome();break;
  case 'student-mode':{const code=$('student-code')?.value||'';studentMode=id;renderStudent();if($('student-code'))$('student-code').value=code;break;}
  case 'resume-student':restoreStudent();break;
  case 'student-answer':saveStudentAnswer(studentIndex,+id);break;
  case 'student-prev':flushStudentShort();if(studentIndex>0){studentIndex--;renderStudent();}break;
  case 'student-next':flushStudentShort();if(studentIndex<studentAttempt.questions.length-1){studentIndex++;renderStudent();}break;
  case 'student-jump':flushStudentShort();studentIndex=+id;renderStudent();break;
  case 'student-submit':studentSubmitDialog();break;
 }
});
setInterval(async()=>{
 if(!online||studentRoute||document.hidden)return;
 if(screen==='overview'||screen==='assignments'){loadTeacherData();return;}
 if(screen==='results'&&selectedAssignment){
  const code=selectedAssignment;
  try{const r=await api('/api/assignments/'+encodeURIComponent(code)+'/results');if(screen==='results'&&selectedAssignment===code){resultData=r;render();}}catch(e){}
 }
},15000);
