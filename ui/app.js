(function(){
'use strict';
const paths={
 grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
 book:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 file:'<path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v6h5M8 13h7m-7 4h7"/>',
 spark:'<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
 shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
 chevron:'<path d="m9 18 6-6-6-6"/>',
 play:'<path d="m8 5 12 7-12 7z"/>',
 edit:'<path d="m4 20 4-.8L20 7l-3-3L5 16zM14 7l3 3"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 check:'<path d="m5 12 5 5L20 7"/>',
 bulb:'<path d="M9 18h6m-5 3h4M8 14a7 7 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3z"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>'
 ,user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'
};
const icon=(name)=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||'')+'</svg>';
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const letters='ABCDEFGH';
const key='quizflow_workspace_v1';
const sample={id:'sample',title:'Tin học 12 · Bài 11–14',source:'Đề mẫu',questions:window.SAMPLE_BANK.map(q=>({question:q.question,options:q.options.slice(),answer:q.answer,note:q.note||'',lesson:q.lesson}))};
let storage={decks:[],history:[]};
try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved&&Array.isArray(saved.decks)&&Array.isArray(saved.history))storage=saved;}catch(e){}
let screen='overview', draft=null, session=null, timer=null, toastTimer=null, modalAction=null,editingAssignment=null;
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(storage));queueWorkspaceSync();return true;}catch(e){toast('Không lưu được vào trình duyệt. Hãy kiểm tra dung lượng lưu trữ.');return false;}};
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
const allDecks=()=>[...storage.decks,sample];
const getDeck=id=>allDecks().find(d=>d.id===id);
const dateLabel=()=>new Date().toLocaleDateString('vi-VN');
function studioLayout(){return hostedStudio||(online&&!studentRoute);}
function nav(){
 const items=(studioLayout()?[['overview','grid','Trang chủ'],['assignments','layers','Giao bài'],['practice-assignments','file','Bài tập'],['exam-assignments','file','Đề thi'],['library','book','Kho nội dung'],['import','upload','Nhập đề'],['study','bulb','Ôn tập'],['trash','trash','Thùng rác'],...(!hostedStudio?[['history','clock','Lịch sử']]:[]),['vip','spark','Gói VIP']]:[['overview','grid','Tổng quan'],['assignments','layers','Giao bài'],['library','book','Thư viện đề'],['import','upload','Nhập đề'],['study','bulb','Ôn tập'],['exams','file','Thi / Kiểm tra'],['history','clock','Lịch sử'],['vip','spark','Gói VIP']]);
 const active=['editor'].includes(screen)?'import':['quiz','result','setup'].includes(screen)?'library':['results','attempt-review'].includes(screen)?'assignments':screen==='account-register'?'account':screen;
 if(hostedStudio)items.push(['account','user','Tài khoản']);
 $('sidebar').innerHTML='<button class="brand" data-action="nav" data-id="overview" aria-label="QuizFlow, tổng quan"><span class="brandmark">'+icon('layers')+'</span><span class="brand-text"><span class="brandname">QuizFlow</span><span class="branddesc" style="display:block">Không gian giáo viên</span></span></button><div class="nav-label">Không gian làm việc</div>'+items.map(([id,ic,label])=>'<button class="nav-item '+(active===id?'active':'')+'" data-action="nav" data-id="'+id+'" title="'+label+'">'+icon(ic)+'<span>'+label+'</span>'+(id==='library'?'<span class="nav-count">'+allDecks().length+'</span>':'')+'</button>').join('')+
 '<div class="nav-label" style="margin-top:18px">Cổng truy cập</div><button class="nav-item" data-action="open-student" title="Cổng học sinh">'+icon('play')+'<span>Cổng học sinh</span></button><div class="side-spacer"></div><div class="side-tip"><div class="tip-icon">'+icon('bulb')+'</div><h3>Không gian lớp học</h3><p>Tạo đề, giao bài và theo dõi kết quả học sinh tại một nơi.</p></div><div class="profile"><div class="avatar">GV</div><div><strong>Giáo viên</strong><small>Không gian quản lý</small></div></div>';
 const labels={overview:'Tổng quan',assignments:'Giao bài',results:'Kết quả bài giao','attempt-review':'Xem lại bài làm',import:'Nhập đề',library:'Kho nội dung',history:'Lịch sử',editor:'Biên tập đề',quiz:'Làm bài',result:'Kết quả',setup:'Thiết lập',study:'Ôn tập',exams:'Thi / Kiểm tra',vip:'Gói VIP','practice-assignments':'Bài tập','exam-assignments':'Đề thi',trash:'Thùng rác',account:'Tài khoản','account-register':'Đăng ký'};
 $('topbar').innerHTML='<div class="crumb"><span>Không gian giáo viên</span>'+icon('chevron')+'<strong>'+labels[screen]+'</strong></div><div class="top-right"><button class="btn secondary portal-shortcut" data-action="open-student">'+icon('play')+'<span>Cổng học sinh</span></button><span class="local-dot"></span><span class="connection-label">'+(hostedStudio?'Lưu trong trình duyệt':online?'Máy chủ đang chạy':'Chế độ cục bộ')+'</span><div class="top-avatar"><div class="avatar">GV</div></div></div>';
}
function go(next){
 if(screen==='editor'&&next!=='editor'&&editingAssignment)editingAssignment=null;
 if(screen==='quiz'&&next!=='quiz')stopTimer();
 if(online&&!studentRoute){
  if(next==='vip'&&location.pathname!=='/vip')history.pushState(null,'','/vip');
  else if(next!=='vip'&&location.pathname==='/vip')history.replaceState(null,'','/');
 }
 screen=next;document.body.classList.toggle('student-mode',isStudentScreen());if(!isStudentScreen())nav();render();
 if(['overview','assignments','practice-assignments','exam-assignments'].includes(screen))loadTeacherData();
 if(['overview','vip','library','editor'].includes(screen))loadBilling();
 window.scrollTo({top:0,behavior:'instant'});
}
function head(kicker,title,desc,action=''){return '<div class="page-head"><div><div class="eyebrow">'+kicker+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>';}
function button(label,action,ic,cls='secondary',id=''){return '<button class="btn '+cls+'" data-action="'+action+'" data-id="'+esc(id)+'">'+(ic?icon(ic):'')+label+'</button>';}
function art(){return '<svg class="file-art" viewBox="0 0 110 90" aria-hidden="true"><ellipse cx="52" cy="80" rx="39" ry="6" fill="#dcd7ff"/><g transform="rotate(-10 52 43)"><rect x="23" y="15" width="48" height="60" rx="7" fill="#d0c9ff" stroke="#9d91ed" stroke-width="1.5"/></g><path d="M40 8h25l15 15v45a7 7 0 0 1-7 7H40a7 7 0 0 1-7-7V15a7 7 0 0 1 7-7z" fill="#fff" stroke="#8070df" stroke-width="1.8"/><path d="M65 8v15h15" fill="#e4dfff" stroke="#8070df" stroke-width="1.8" stroke-linejoin="round"/><path d="M43 34h25M43 42h22M43 50h16" stroke="#aaa0ef" stroke-width="3" stroke-linecap="round"/><circle cx="82" cy="65" r="15" fill="#5949dc" stroke="#f5f3ff" stroke-width="3"/><path d="M82 58v14m-7-7h14" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';}

function importView(){
 return head('Tạo và quản lý đề','Nhập đề từ tệp','Tải đề có sẵn để tự tách câu hỏi, phương án và đáp án đúng.',button('Tạo thủ công','manual','plus'))+
 '<div class="import-grid"><section class="panel upload-panel"><div class="panel-heading"><div class="heading-icon">'+icon('upload')+'</div><div><h2>Chọn nguồn đề</h2><p>Tải tệp từ máy tính của bạn</p></div></div><div class="dropzone" id="dropzone">'+art()+'<h3>Kéo thả tệp vào đây</h3><p>hoặc chọn tệp từ thiết bị để bắt đầu</p>'+button('Chọn tệp đề','choose-file','upload','primary')+'<div class="formats"><span>Định dạng</span><span class="format">DOCX</span><span class="format">PDF</span><span class="format">TXT</span><span class="format">MD</span></div></div><div class="paste-row">Đã có nội dung? <button class="text-link" data-action="paste">Dán văn bản</button></div></section>'+
 '<section class="panel guide"><h2>Cách nhập đề</h2>'+[['1','Tải tệp lên','Chọn đề trắc nghiệm có câu hỏi và các phương án A, B, C, D.'],['2','Nhận diện tự động','QuizFlow tách câu hỏi và tìm đáp án được đánh dấu hoặc bảng đáp án.'],['3','Kiểm tra và lưu','Rà soát đáp án, chỉnh sửa nội dung rồi lưu vào thư viện.']].map(([n,t,p])=>'<div class="step"><div class="step-num">'+n+'</div><div><h3>'+t+'</h3><p>'+p+'</p></div></div>').join('')+'<div class="privacy">'+icon('shield')+'<span>Tệp được xử lý trên trình duyệt của bạn.</span></div></section></div>'+
 '<div class="section-title"><div><h2>Đề trong thư viện</h2><p>Truy cập nhanh các đề đã sẵn sàng làm bài.</p></div>'+button('Xem thư viện','nav','arrow','ghost','library')+'</div><div class="library-list">'+allDecks().slice(0,3).map(d=>deckRow(d)).join('')+'</div>';
}
function render(){
 if(renderAccountPreview())return;
 if(studioLayout()&&renderTools())return;
 if(screen==='vip'){renderVip();return;}
 if(['study','exams','setup'].includes(screen)){renderLearningPage();return;}
 if(['overview','assignments','results','attempt-review','student','student-ready','student-quiz','student-result'].includes(screen)){renderPortal();return;}
 if(screen==='import'){$('main').innerHTML=importView();bindDrop();}
 if(screen==='library')$('main').innerHTML=head('Kho học liệu','Thư viện đề','Quản lý đề, giao bài hoặc làm thử trước khi giao.','<div class="actions" style="margin-top:0">'+button('Sao lưu','backup','file','secondary')+button('Khôi phục','restore','upload','secondary')+button('Nhập đề','nav','upload','primary','import')+'</div>')+'<div class="library-list">'+allDecks().map(d=>deckRow(d,true)).join('')+'</div>';
 if(screen==='history')$('main').innerHTML=head('Hoạt động','Lịch sử làm bài','Kết quả các lượt làm bài được lưu trên thiết bị này.')+(storage.history.length?'<div class="library-list">'+storage.history.map(h=>'<div class="panel history-row"><div class="meta"><span class="tag">'+esc(h.date)+'</span></div><h3>'+esc(h.title)+'</h3><p class="muted small">'+esc(h.correct)+' / '+esc(h.total)+' câu đúng · '+esc(h.mode)+'</p></div>').join('')+'</div>':'<div class="panel empty"><div class="heading-icon">'+icon('clock')+'</div><h3>Chưa có lượt làm bài</h3><p>Kết quả sẽ xuất hiện sau khi bạn nộp bài.</p><div class="actions" style="justify-content:center">'+button('Mở thư viện','nav','book','primary','library')+'</div></div>');
 if(screen==='editor')renderEditor();
 if(screen==='quiz')renderQuiz();
 if(screen==='result')renderResult();
}
// Importers keep the document text local to the browser.
function parseQuestions(raw){
 const clean=s=>s.replace(/§B§|§E§/g,'').trim();
 const lines=raw.replace(/\r/g,'').replace(/\u00a0/g,' ').split('\n').map(s=>s.trim().replace(/^#{1,6}\s+/,'').replace(/\*\*(.*?)\*\*/g,'§B§$1§E§')).filter(Boolean);
 const qs=[],keys=new Map();let current=null,keyMode=false,last=null,keyNumbers=null;
 const finish=()=>{if(current){current.question=clean(current.question);current.options=current.options.map(o=>clean(o));if(current.question&&current.options.length>=2)qs.push(current);current=null;last=null;}};
 const start=(n,t)=>{finish();current={number:Number(n)||qs.length+1,question:t,options:[],answer:null,note:'',marked:[]};last=null;};
 const keyPairs=s=>{let found=false;const re=/(?:^|[\s,;|])(?:Câu\s*)?(\d+)\s*[.):=\-–]\s*([A-H])(?=$|[\s,;|.])/gi;for(const m of clean(s).matchAll(re)){keys.set(Number(m[1]),letters.indexOf(m[2].toUpperCase()));found=true;}return found;};
 const explicit=s=>{const m=clean(s).match(/(?:đáp\s*án(?:\s*đúng)?|dap\s*an|correct\s*answer|answer|đúng)\s*[:=\-–]?\s*([A-H])(?:\b|[.)])/i);return m?letters.indexOf(m[1].toUpperCase()):null;};
 for(let line of lines){
   const plain=clean(line);
   if(/^(?:bảng\s*đáp\s*án|đáp\s*án(?:\s*đúng)?|answer\s*key|answers|hướng dẫn chấm)\s*[:：\-–]?\s*$/i.test(plain)){finish();keyMode=true;continue;}
   if(/^(?:bảng\s*đáp\s*án|đáp\s*án(?:\s*đúng)?|answer\s*key)\s*[:：]/i.test(plain)&&keyPairs(plain)){finish();keyMode=true;continue;}
   if(keyMode){
     if(keyPairs(line))continue;
     const cells=plain.split(/[\s,;|]+/).filter(Boolean);
     if(cells.length&&cells.every(c=>/^\d+$/.test(c))){keyNumbers=cells.map(Number);continue;}
     if(keyNumbers&&cells.length===keyNumbers.length&&cells.every(c=>/^[A-H]$/i.test(c))){cells.forEach((c,i)=>keys.set(keyNumbers[i],letters.indexOf(c.toUpperCase())));keyNumbers=null;continue;}
     const km=plain.match(/^(\d+)\s+([A-H])$/i);if(km)keys.set(+km[1],letters.indexOf(km[2].toUpperCase()));continue;
   }
   const qmatch=plain.match(/^(?:Câu(?:\s*hỏi)?|Question|Q)\s*(\d+)\s*[.):：\-–]?\s*(.*)$/i)||plain.match(/^(\d+)\s*[.)]\s+(.+)$/);
   if(qmatch){start(qmatch[1],qmatch[2]);const a=explicit(current.question);if(a!==null){current.answer=a;current.question=current.question.replace(/\s*(?:đáp\s*án(?:\s*đúng)?|answer)\s*[:=\-–]?\s*[A-H].*$/i,'');}continue;}
   const a=explicit(line);
   if(a!==null&&current){current.answer=a;last=null;continue;}
   if(/^(?:giải thích|lời giải|explanation)\s*[:：]/i.test(plain)&&current){current.note=plain.replace(/^[^:：]*[:：]\s*/,'');last='note';continue;}
   // Split options placed on the same line, including Word paragraphs.
   const parts=line.split(/\s+(?=(?:§B§)?[A-H][.)]\s)/);
   let matched=false;
   for(const part of parts){
     const p=part.trim();const m=p.match(/^(§B§)?([A-H])[.)]\s*(.*)$/);
     if(!m)continue;
     if(!current)start(qs.length+1,'');
     const idx=letters.indexOf(m[2]);
     if(idx===0&&current.options.length>=2&&current.question){finish();start(qs.length+1,'');}
     while(current.options.length<idx)current.options.push('');
     let body=m[3];const marked=!!m[1]||body.includes('§B§')||/[✓✔✅]/.test(body)||/\(\s*(?:đúng|correct)\s*\)|\[\s*(?:đúng|correct|x)\s*\]|\*\s*$/i.test(body);
     body=clean(body).replace(/[✓✔✅]/g,'').replace(/\s*(?:\(\s*(?:đúng|correct)\s*\)|\[\s*(?:đúng|correct|x)\s*\]|\*)\s*$/i,'').trim();
     current.options[idx]=body;if(marked)current.marked.push(idx);last=idx;matched=true;
   }
   if(matched)continue;
   if(!current){start(qs.length+1,plain);continue;}
   if(current.options.length===0){current.question+=' '+plain;continue;}
   if(last==='note'){current.note+=' '+plain;continue;}
   if(/\?\s*$/.test(plain)&&current.options.length>=2){finish();start(qs.length+1,plain);continue;}
   if(typeof last==='number')current.options[last]+=' '+plain;
 }
 finish();
 return qs.filter(q=>q.options.every(Boolean)).map(q=>{
   let answer=keys.has(q.number)?keys.get(q.number):q.answer;
   if(answer===null&&q.marked.length===1)answer=q.marked[0];
   if(answer!==null&&(answer<0||answer>=q.options.length))answer=null;
   return {question:q.question,options:q.options,answer,note:q.note};
 });
}
function parseMixedQuestions(raw){
 const plain=s=>s.replace(/§B§|§E§/g,'').replace(/\*\*/g,'').trim();
 const lines=raw.replace(/\r/g,'').split('\n');
 const keyIndex=lines.findIndex(l=>/^(?:bảng\s*đáp\s*án|đáp\s*án(?:\s*đúng)?|answer\s*key)\s*[:：]?\s*$/i.test(plain(l)));
 const keyLines=keyIndex>=0?lines.slice(keyIndex):[];
 const body=keyIndex>=0?lines.slice(0,keyIndex):lines;
 const blocks=[];let block=null;
 for(const line of body){
  if(/^(?:Câu(?:\s*hỏi)?|Question|Q)\s*\d+\s*[.):：\-–]?\s*/i.test(plain(line))){
   block=[];blocks.push(block);
  }
  if(block)block.push(line);
 }
 const special=b=>/\[(?:trả lời ngắn|đúng\s*[/\-]\s*sai)\]|\((?:trả lời ngắn|đúng\s*[/\-]\s*sai)\)/i.test(plain(b[0]||''));
 if(!blocks.some(special))return parseQuestions(raw);
 const out=[];
 for(const b of blocks){
  if(!special(b)){out.push(...parseQuestions([...b,...keyLines].join('\n')));continue;}
  const first=plain(b[0]).replace(/^(?:Câu(?:\s*hỏi)?|Question|Q)\s*\d+\s*[.):：\-–]?\s*/i,'');
  const isShort=/trả lời ngắn/i.test(first);
  let question=first.replace(/\[(?:trả lời ngắn|đúng\s*[/\-]\s*sai)\]|\((?:trả lời ngắn|đúng\s*[/\-]\s*sai)\)/ig,'').trim();
  const rest=b.slice(1).map(plain).filter(Boolean);
  const answerLine=rest.find(l=>/^(?:đáp\s*án(?:\s*đúng)?|answer)\s*[:：]/i.test(l));
  const answer=answerLine?answerLine.replace(/^[^:：]*[:：]\s*/,''):'';
  const content=rest.filter(l=>l!==answerLine&&!/^(?:giải thích|lời giải)\s*[:：]/i.test(l));
  if(isShort){
   if(content.length)question+=' '+content.join(' ');
   out.push({type:'short',question:question.trim(),accepted:answer?[answer]:[''],note:''});
  }else{
   const statements=[],values=answer.split(/[,;\s]+/).filter(Boolean);
   for(const l of content){
    const m=l.match(/^[a-h][.)]\s*(.*)$/);
    if(!m){question+=' '+l;continue;}
    const mark=m[1].match(/\s*[\[(](đúng|sai)[\])]\s*$/i);
    const v=mark?mark[1]:values[statements.length];
    statements.push({text:m[1].replace(/\s*[\[(](đúng|sai)[\])]\s*$/i,'').trim(),answer:/^(đúng|đ)$/i.test(v||'')?true:/^(sai|s)$/i.test(v||'')?false:null});
   }
   out.push({type:'tf',question:question.trim(),statements:statements.length?statements.slice(0,8):[{text:'',answer:null}],note:''});
  }
 }
 return out;
}
function wordText(html){
 const doc=new DOMParser().parseFromString(html,'text/html');
 function walk(n){
   if(n.nodeType===3)return n.nodeValue;
   if(n.nodeType!==1)return '';
   const tag=n.tagName.toLowerCase();
   if(tag==='br')return '\n';
   let s=Array.from(n.childNodes).map(walk).join('');
   if(tag==='strong'||tag==='b'||tag==='mark')s='§B§'+s+'§E§';
   if(['p','li','tr','h1','h2','h3','h4','div'].includes(tag))s+='\n';
   if(tag==='td'||tag==='th')s+=' ';
   return s;
 }
 return walk(doc.body);
}
async function pdfText(buffer){
 const lib=window.pdfjsLib;if(!lib)throw Error('Không tải được bộ đọc PDF.');
 const bytes=Uint8Array.from(atob(window.PDF_WORKER_B64),c=>c.charCodeAt(0));
 const workerUrl=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
 lib.GlobalWorkerOptions.workerSrc=workerUrl;
 let pdf,loadingTask;
 try{
   loadingTask=lib.getDocument({data:new Uint8Array(buffer),useSystemFonts:true});
   pdf=await loadingTask.promise;
   const pages=[];
   for(let i=1;i<=pdf.numPages;i++){
     const page=await pdf.getPage(i),content=await page.getTextContent();let text='',y=null,xEnd=0;
     for(const item of content.items){if(!('str' in item))continue;const x=item.transform[4],ny=item.transform[5];
       if(y!==null&&Math.abs(ny-y)>3){text+='\n';xEnd=0;}
       else if(text&&!text.endsWith('\n')&&x-xEnd>1)text+=' ';
       text+=item.str;xEnd=x+item.width;y=ny;if(item.hasEOL){text+='\n';y=null;}
     }
     pages.push(text);
   }
   return pages.join('\n');
 }finally{if(loadingTask)await loadingTask.destroy();URL.revokeObjectURL(workerUrl);}
}
async function importFile(file){
 if(!file)return;
 const ext=file.name.split('.').pop().toLowerCase();
 if(!['docx','pdf','txt','md'].includes(ext)){toast('Hãy chọn tệp DOCX, PDF, TXT hoặc MD.');return;}
 if(file.size>30*1024*1024){toast('Tệp vượt quá giới hạn 30 MB.');return;}
 toast('Đang đọc tệp…');
 try{
   let text;
   if(ext==='docx'){const result=await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});text=wordText(result.value);}
   else if(ext==='pdf')text=await pdfText(await file.arrayBuffer());
   else text=await file.text();
   if(!text.trim())throw Error('Không tìm thấy văn bản. PDF dạng ảnh cần được chuyển thành văn bản trước.');
   beginImport(text,file.name.replace(/\.[^.]+$/,''),file.name);
 }catch(e){toast('Không đọc được tệp: '+(e.message||'Vui lòng thử lại.'));}
}
function beginImport(text,title,source){
 const questions=parseMixedQuestions(text);
 if(!questions.length){
   openDialog('Chưa nhận diện được câu hỏi','<p class="muted">Hãy kiểm tra đề có số câu và ít nhất hai phương án A., B. cho mỗi câu. Bạn có thể sửa văn bản rồi thử lại.</p><label class="field">Nội dung<textarea id="retry-text" rows="9">'+esc(text.slice(0,100000))+'</textarea></label>', 'Nhận diện lại',()=>{const value=$('retry-text').value;beginImport(value,title,source);});
   return;
 }
 draft={id:null,title,source,questions};closeDialog();go('editor');toast('Đã nhận diện '+questions.length+' câu hỏi. Hãy kiểm tra đáp án.');
}
function bindDrop(){
 const zone=$('dropzone');if(!zone)return;
 ['dragenter','dragover'].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.add('drag');}));
 ['dragleave','drop'].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.remove('drag');}));
 zone.addEventListener('drop',e=>importFile(e.dataTransfer.files[0]));
}
$('file-input').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';importFile(f);});
function openDialog(title,body,label,action){
 modalAction=action;
 $('dialog-body').innerHTML='<div class="dialog-head"><h2>'+esc(title)+'</h2><button class="icon-btn" data-action="close-dialog" aria-label="Đóng">'+icon('close')+'</button></div><div class="dialog-fields">'+body+'</div><div class="actions"><span class="spacer"></span><button class="btn secondary" data-action="close-dialog">Hủy</button><button class="btn primary" data-action="dialog-confirm">'+esc(label)+'</button></div>';
 if(!$('dialog').open)$('dialog').showModal();
}
function closeDialog(){if($('dialog').open)$('dialog').close();modalAction=null;}
function pasteDialog(){
 openDialog('Dán nội dung đề','<label class="field">Tên đề<input id="paste-title" value="Đề mới"></label><label class="field">Nội dung<textarea id="paste-text" rows="9" placeholder="Câu 1. ...&#10;A. ...&#10;B. ...&#10;Đáp án: A"></textarea></label><p class="hint">Trả lời ngắn dùng [Trả lời ngắn] sau số câu và dòng Đáp án: Hà Nội. Đúng/sai dùng [Đúng/Sai], các dòng a) ... [Đúng] hoặc [Sai]. Trắc nghiệm có thể dùng bảng đáp án 1.A, 2.B ở cuối.</p>','Nhận diện câu hỏi',()=>{
 const title=$('paste-title').value.trim()||'Đề mới',text=$('paste-text').value;
 if(!text.trim()){toast('Hãy dán nội dung đề.');return;}beginImport(text,title,'Văn bản');
 });
}
const Q=window.QuizQuestions;
const typeLabels={mcq:'Trắc nghiệm A–H',tf:'Đúng / Sai',short:'Trả lời ngắn'};
let recoveryTimer=null;
const recoveryKey='quizflow_editor_recovery_v1';
function getRecovery(){try{return JSON.parse(localStorage.getItem(recoveryKey)||'null');}catch(e){return null;}}
function clearRecovery(){clearTimeout(recoveryTimer);try{localStorage.removeItem(recoveryKey);}catch(e){}}
function queueRecovery(){
 if(editingAssignment)return;
 clearTimeout(recoveryTimer);recoveryTimer=setTimeout(()=>{
  if(screen==='editor'&&draft)try{localStorage.setItem(recoveryKey,JSON.stringify(draft));}catch(e){}
 },300);
}
function deckReady(d){return !!d&&typeof d.title==='string'&&!!d.title.trim()&&Array.isArray(d.questions)&&d.questions.length>0&&d.questions.every(Q.complete);}
function deckRow(d,full=false){
 const ready=deckReady(d);
 const modeButton=(label,mode)=>button(label,'start-mode','play','secondary',d.id).replace('data-action="start-mode"','data-action="start-mode" data-mode="'+mode+'"');
 return '<div class="panel deck-row"><div class="deck-icon">'+icon('file')+'</div><div class="deck-info"><h3>'+esc(d.title)+'</h3><div class="meta"><span class="tag '+(ready?'':'warn')+'">'+(ready?esc(d.source||'Đề'):'Bản nháp')+'</span><span>'+d.questions.length+' câu hỏi</span>'+(ready?'':'<span class="inline-warning">! '+d.questions.filter(q=>!Q.complete(q)).length+' câu cần sửa</span>')+'</div></div><div class="row-actions">'+
 (ready?(full?button('Giao bài','publish-deck','layers','primary',d.id)+modeButton('Ôn tập','practice')+modeButton('Thi','exam'):button('Làm bài','setup','play','primary',d.id)):'')+
 (full&&d.id!=='sample'?button('Sửa','edit-deck','edit','ghost',d.id)+'<button class="icon-btn" data-action="delete-deck" data-id="'+esc(d.id)+'" aria-label="Xóa đề">'+icon('trash')+'</button>':'')+'</div></div>';
}
function blankQuestion(){return Q.blank();}
function manual(){draft={id:null,title:'Đề mới',source:'Tạo thủ công',questions:[blankQuestion()]};go('editor');}
function warningBadge(q){return Q.complete(q)?'':'<span class="warning-dot" title="Câu chưa hoàn chỉnh" aria-label="Câu chưa hoàn chỉnh">!</span>';}
function editorGrid(){
 return draft.questions.map((q,i)=>'<button class="editor-number '+(Q.complete(q)?'complete':'incomplete')+'" data-action="editor-jump" data-id="'+i+'" title="Câu '+(i+1)+(Q.complete(q)?'':' chưa hoàn chỉnh')+'">'+(i+1)+warningBadge(q)+'</button>').join('');
}
function renderEditor(){
 const missing=draft.questions.filter(q=>!Q.complete(q)).length;
 $('main').innerHTML=head('Biên tập đề','Tạo và rà soát đề','Chọn loại câu hỏi và điền đáp án. Dấu ! chỉ câu còn thiếu nội dung hoặc đáp án.',button('Về thư viện','leave-editor','book','secondary'))+
 '<div id="editor-quota">'+quotaBanner()+'</div><div class="panel editor-top"><label class="field">Tên đề<input id="deck-title" value="'+esc(draft.title)+'"></label><div class="meta"><span class="tag">'+esc(draft.source)+'</span><span>'+draft.questions.length+' câu hỏi</span><span id="missing-count" class="tag '+(missing?'warn':'green')+'">'+(missing?missing+' câu cần sửa':'Đã hoàn chỉnh')+'</span></div></div>'+
 '<div class="editor-layout"><div class="editor-stack">'+draft.questions.map((q,i)=>editorCard(q,i)).join('')+
 '<div class="actions">'+button('Thêm câu hỏi','add-question','plus','secondary')+'<span class="spacer"></span>'+button('Lưu bản nháp','save-draft','file','secondary')+button('Lưu đề','save-deck','check','primary')+'</div></div>'+
 '<aside class="panel editor-index"><h2>Danh sách câu</h2><p class="muted small">Chọn số để đến câu cần sửa.</p><div class="number-grid" id="editor-grid">'+editorGrid()+'</div><div class="meta"><span class="warning-dot static">!</span> Câu chưa hoàn chỉnh</div></aside></div>';
 queueRecovery();
}
function editorCard(q,i){
 const t=Q.type(q);
 let fields='';
 if(t==='mcq')fields='<div class="options-edit">'+q.options.map((o,j)=>'<div class="option-edit"><input type="radio" name="answer-'+i+'" data-answer="'+i+'" value="'+j+'" '+(q.answer===j?'checked':'')+' aria-label="Đáp án '+letters[j]+'"><span class="option-letter">'+letters[j]+'.</span><input type="text" data-field="option" data-index="'+i+'" data-option="'+j+'" value="'+esc(o)+'" aria-label="Phương án '+letters[j]+'">'+(q.options.length>2?'<button class="icon-btn" data-action="remove-option" data-index="'+i+'" data-option="'+j+'" aria-label="Xóa phương án">'+icon('close')+'</button>':'')+'</div>').join('')+'</div><div class="actions">'+(q.options.length<8?button('Thêm phương án','add-option','plus','ghost',i):'')+'</div>';
 if(t==='tf')fields='<div class="options-edit">'+q.statements.map((s,j)=>'<div class="statement-edit"><span class="option-letter">'+String.fromCharCode(97+j)+'.</span><input type="text" data-field="statement" data-index="'+i+'" data-part="'+j+'" value="'+esc(s.text)+'" placeholder="Nội dung nhận định"><select data-tf-answer="'+i+'" data-part="'+j+'" aria-label="Đáp án nhận định"><option value="" '+(s.answer===null?'selected':'')+'>Chọn đáp án</option><option value="true" '+(s.answer===true?'selected':'')+'>Đúng</option><option value="false" '+(s.answer===false?'selected':'')+'>Sai</option></select>'+(q.statements.length>1?'<button class="icon-btn" data-action="remove-statement" data-index="'+i+'" data-option="'+j+'" aria-label="Xóa nhận định">'+icon('close')+'</button>':'')+'</div>').join('')+'</div><div class="actions">'+(q.statements.length<8?button('Thêm nhận định','add-statement','plus','ghost',i):'')+'</div><p class="hint">Mỗi nhận định được chấm riêng. Điểm câu là tỷ lệ nhận định trả lời đúng.</p>';
 if(t==='short')fields='<label class="field" style="margin-top:12px">Đáp án chấp nhận<textarea data-field="accepted" data-index="'+i+'" rows="3" placeholder="Mỗi dòng một đáp án">'+esc((q.accepted||['']).join('\n'))+'</textarea><span class="hint">Nhập mỗi cách trả lời trên một dòng. Khi chấm, hệ thống bỏ qua chữ hoa và khoảng trắng thừa.</span></label>';
 return '<section class="panel edit-card" id="edit-card-'+i+'"><div class="edit-head"><h3>Câu '+(i+1)+' <span id="edit-warning-'+i+'">'+warningBadge(q)+'</span></h3><button class="icon-btn" data-action="remove-question" data-index="'+i+'" aria-label="Xóa câu">'+icon('trash')+'</button></div>'+
 '<label class="field">Loại câu hỏi<select data-question-type="'+i+'">'+Object.entries(typeLabels).map(([k,v])=>'<option value="'+k+'" '+(k===t?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
 '<label class="field" style="margin-top:10px">Nội dung câu hỏi<textarea data-field="question" data-index="'+i+'" rows="2">'+esc(q.question)+'</textarea></label>'+fields+
 '<label class="field" style="margin-top:10px">Giải thích (tùy chọn)<textarea data-field="note" data-index="'+i+'" rows="1">'+esc(q.note||'')+'</textarea></label></section>';
}
function updateMissing(){
 if(!draft)return;
 const n=draft.questions.filter(q=>!Q.complete(q)).length,el=$('missing-count');
 if(el){el.textContent=n?n+' câu cần sửa':'Đã hoàn chỉnh';el.className='tag '+(n?'warn':'green');}
 const grid=$('editor-grid');if(grid)grid.innerHTML=editorGrid();
 draft.questions.forEach((q,i)=>{const w=$('edit-warning-'+i);if(w)w.innerHTML=warningBadge(q);});
 queueRecovery();
}
document.addEventListener('input',e=>{
 const t=e.target;if(screen!=='editor'||!draft)return;
 if(t.id==='deck-title'){draft.title=t.value;queueRecovery();return;}
 if(!t.dataset.field)return;
 const q=draft.questions[+t.dataset.index];if(!q)return;
 if(t.dataset.field==='option')q.options[+t.dataset.option]=t.value;
 else if(t.dataset.field==='statement')q.statements[+t.dataset.part].text=t.value;
 else if(t.dataset.field==='accepted')q.accepted=t.value.split('\n');
 else q[t.dataset.field]=t.value;
 updateMissing();
});
document.addEventListener('change',e=>{
 const t=e.target;if(screen!=='editor'||!draft)return;
 if(t.dataset.answer!==undefined){draft.questions[+t.dataset.answer].answer=+t.value;updateMissing();}
 if(t.dataset.tfAnswer!==undefined){draft.questions[+t.dataset.tfAnswer].statements[+t.dataset.part].answer=t.value===''?null:t.value==='true';updateMissing();}
 if(t.dataset.questionType!==undefined){
  const i=+t.dataset.questionType,old=draft.questions[i],cache=old._variants||{};
  cache[Q.type(old)]={...old,_variants:undefined};
  const next=cache[t.value]?{...cache[t.value],question:old.question,note:old.note}:Q.changeType(old,t.value);
  next._variants=cache;draft.questions[i]=next;renderEditor();scrollEditor(i);
 }
});
function scrollEditor(i){$('edit-card-'+i)?.scrollIntoView({behavior:'smooth',block:'start'});}
async function saveDeck(asDraft=false){
 if(deckSaving)return;
 if(editingAssignment&&asDraft){toast('Bài giao cần đủ câu hỏi và đáp án.');return;}
 if(!draft.title.trim()){toast('Hãy nhập tên đề.');$('deck-title').focus();return;}
 if(!draft.questions.length){toast('Đề cần ít nhất một câu hỏi.');return;}
 const bad=draft.questions.findIndex(q=>!Q.complete(q));
 if(!asDraft&&bad>=0){toast('Câu '+(bad+1)+' chưa hoàn chỉnh.');scrollEditor(bad);return;}
 const questions=draft.questions.map(q=>{const copy={...q};delete copy._variants;if(!asDraft&&Q.type(copy)==='short')copy.accepted=copy.accepted.map(s=>s.trim()).filter(Boolean);return copy;});
 if(editingAssignment){
  const {code,settings}=editingAssignment;
  deckSaving=true;
  try{
   await api('/api/assignments/'+encodeURIComponent(code),'PATCH',{...settings,title:draft.title,questions});
   editingAssignment=null;draft=null;await viewResults(code);toast('Đã cập nhật bài giao.');
  }catch(e){toast(e.message);}
  finally{deckSaving=false;}
  return;
 }
 const deck={...draft,questions,id:draft.id||uid(),title:draft.title.trim(),date:dateLabel(),status:bad<0?'ready':'draft'};
 if(!draft.id&&!hostedStudio){
  deckSaving=true;
  try{await syncQueue;const result=await api('/api/workspace','POST',{action:'deck.create',deck});if(billingInfo)Object.assign(billingInfo,result.allowance);}
  catch(e){toast(e.message);loadBilling();return;}
  finally{deckSaving=false;}
 }
 const old=storage.decks.findIndex(d=>d.id===deck.id);if(old>=0)storage.decks[old]=deck;else storage.decks.unshift(deck);
 if(!persist())return;
 clearRecovery();draft=null;go('library');toast(bad<0?'Đã lưu đề vào thư viện.':'Đã lưu bản nháp.');
}

let setupConfig=null;
function stopTimer(){if(timer){clearInterval(timer);timer=null;}}
function clockText(seconds){const s=Math.max(0,Math.floor(seconds));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function tick(){
 if(!session||screen!=='quiz'||!session.deadline)return;
 const left=Math.ceil((session.deadline-Date.now())/1000);
 if($('quiz-clock'))$('quiz-clock').textContent=clockText(left);
 if(left<=0){closeDialog();finishSession();toast('Đã hết thời gian làm bài.');}
}
function submitDialog(){
 const n=session.questions.filter((q,i)=>!Q.answered(q,session.answers[i])).length;
 openDialog('Nộp bài','<p>'+(n?'Bạn còn '+n+' câu chưa trả lời đầy đủ. Bạn có muốn nộp bài?':'Bạn đã trả lời tất cả câu hỏi. Bạn có muốn nộp bài?')+'</p>','Nộp bài',()=>{closeDialog();finishSession();});
}
function setupDeck(id,preferredMode='exam'){
 const d=getDeck(id);if(!d||!deckReady(d)){toast('Hãy hoàn chỉnh đề trước khi làm bài.');return;}
 setupConfig={id,mode:preferredMode,scope:'all',name:'',minutes:preferredMode==='practice'?0:45,shuffle:false,shuffleOptions:false};
 go('setup');
}
function renderLearningPage(){
 if(screen==='study'||screen==='exams'){
  const practice=screen==='study',decks=allDecks().filter(deckReady);
  $('main').innerHTML=head('Không gian làm bài',practice?'Ôn tập':'Thi và kiểm tra',practice?'Luyện từng câu và xem phản hồi sau khi kiểm tra đáp án.':'Làm bài theo thời gian đã chọn và xem kết quả sau khi nộp.')+
   '<section class="mode-banner '+(practice?'practice-banner':'')+'"><div class="heading-icon">'+icon(practice?'bulb':'clock')+'</div><div><h2>'+(practice?'Ôn theo từng câu':'Thi thử có chấm điểm')+'</h2><p>'+(practice?'Bạn có thể xem đáp án và giải thích sau mỗi câu đã kiểm tra.':'Đáp án chỉ hiển thị sau khi nộp bài.')+'</p></div></section>'+
   '<div class="section-title"><h2>Chọn đề</h2></div><div class="library-list">'+decks.map(d=>'<div class="panel deck-row"><div class="deck-icon">'+icon('file')+'</div><div class="deck-info"><h3>'+esc(d.title)+'</h3><div class="meta">'+d.questions.length+' câu hỏi</div></div>'+button(practice?'Ôn tập':'Bắt đầu thi','start-mode','play','primary',d.id).replace('data-action="start-mode"','data-action="start-mode" data-mode="'+(practice?'practice':'exam')+'"')+'</div>').join('')+'</div>';
  return;
 }
 const c=setupConfig,d=getDeck(c.id);if(!d){go('library');return;}
 const lessons=[...new Set(d.questions.map(q=>q.lesson).filter(v=>v!==undefined))].sort((a,b)=>a-b);
 const scopeCount=c.scope==='all'?d.questions.length:d.questions.filter(q=>String(q.lesson)===c.scope).length;
 $('main').innerHTML='<div class="setup-card panel"><div class="setup-hero"><div class="source-pill">'+icon('file')+' '+esc(d.source||'Đề trong thư viện')+'</div><h1>'+esc(d.title)+'</h1><p>Chọn phạm vi và chế độ làm bài phù hợp với bạn.</p></div>'+
 '<div class="setup-body"><label class="field name-field">Họ và tên thí sinh<input id="setup-name" value="'+esc(c.name)+'" placeholder="Nhập họ tên của bạn"></label>'+
 '<div><div class="setup-label"><strong>Chọn phạm vi ôn tập</strong><span class="tag">'+scopeCount+' câu hỏi</span></div><div class="scope-grid">'+
 [['all','Tất cả',d.questions.length],...lessons.map(n=>[String(n),'Bài '+n,d.questions.filter(q=>q.lesson===n).length])].map(([id,label,n])=>'<button class="scope-tile '+(c.scope===id?'selected':'')+'" data-action="set-scope" data-id="'+esc(id)+'"><strong>'+label+'</strong><span>'+n+' câu</span></button>').join('')+'</div></div>'+
 '<div><div class="setup-label"><strong>Chọn chế độ làm bài</strong></div><div class="mode-grid">'+
 [['exam','Thi / Kiểm tra','Xem kết quả sau khi nộp bài.','file'],['practice','Ôn tập','Kiểm tra từng câu và xem giải thích.','check']].map(([id,label,desc,ic])=>'<button class="mode-tile '+(c.mode===id?'selected':'')+'" data-action="set-mode" data-id="'+id+'"><span class="heading-icon">'+icon(ic)+'</span><span><strong>'+label+'</strong><small>'+desc+'</small></span></button>').join('')+'</div></div>'+
 '<div class="setup-options"><label><input id="setup-shuffle" type="checkbox" '+(c.shuffle?'checked':'')+'> Đảo thứ tự câu hỏi</label><label><input id="setup-shuffle-options" type="checkbox" '+(c.shuffleOptions?'checked':'')+'> Đảo phương án</label><label>Thời gian <select id="setup-time">'+[0,15,30,45,60,90,120].map(n=>'<option value="'+n+'" '+(c.minutes===n?'selected':'')+'>'+(n?n+' phút':'Không giới hạn')+'</option>').join('')+'</select></label></div>'+
 '<div class="actions">'+button('Quay lại','nav','arrow','secondary','library')+button('Bắt đầu làm bài','start-config','play','primary')+'</div></div></div>';
}
function startSession(deck,mode,minutes,shuffle,shuffleOptions=false,name=''){
 stopTimer();const questions=JSON.parse(JSON.stringify(deck.questions));
 if(shuffleOptions)for(const q of questions)if(Q.type(q)==='mcq'){
  const choices=q.options.map((text,i)=>({text,right:i===q.answer}));
  for(let i=choices.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]];}
  q.options=choices.map(c=>c.text);q.answer=choices.findIndex(c=>c.right);
 }
 if(shuffle)for(let i=questions.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[questions[i],questions[j]]=[questions[j],questions[i]];}
 session={title:deck.title,questions,mode,minutes,name,answers:{},checked:{},flags:{},index:0,started:Date.now(),deadline:minutes?Date.now()+minutes*60000:null};
 go('quiz');if(session.deadline)timer=setInterval(tick,500);
}
function responseControl(q,r,target,locked=false){
 const disabled=locked?'disabled':'',t=Q.type(q);
 if(t==='short')return '<label class="field short-response">Câu trả lời của bạn<input maxlength="2000" data-response-short="'+target+'" value="'+esc(r??'')+'" placeholder="Nhập câu trả lời ngắn" '+disabled+'></label>';
 if(t==='tf')return '<div class="tf-response">'+q.statements.map((s,i)=>'<div class="tf-row"><span><strong>'+String.fromCharCode(97+i)+'.</strong> '+esc(s.text)+'</span><div class="tf-buttons">'+[true,false].map(v=>'<button class="tf-btn '+(r?.[i]===v?'selected':'')+'" data-action="response-tf" data-target="'+target+'" data-part="'+i+'" data-value="'+v+'" '+disabled+'>'+(v?'Đúng':'Sai')+'</button>').join('')+'</div></div>').join('')+'</div>';
 return '<div class="quiz-options">'+q.options.map((o,i)=>'<button class="quiz-option '+(r===i?'selected':'')+'" data-action="response-choice" data-target="'+target+'" data-id="'+i+'" '+disabled+'><span class="letter">'+letters[i]+'</span><span>'+esc(o)+'</span></button>').join('')+'</div>';
}
function reviewBlock(q,r){
 const credit=Q.credit(q,r),t=Q.type(q);
 let body='';
 if(t==='mcq')body=q.options.map((o,i)=>'<div class="answer-line '+(i===q.answer?'right':r===i?'wrong':'')+'">'+letters[i]+'. '+esc(o)+(i===q.answer?' · Đáp án đúng':r===i?' · Bạn chọn':'')+'</div>').join('');
 if(t==='tf')body=q.statements.map((s,i)=>'<div class="answer-line '+(r?.[i]===s.answer?'right':'wrong')+'">'+String.fromCharCode(97+i)+'. '+esc(s.text)+' · Đáp án '+(s.answer?'Đúng':'Sai')+' · Bạn chọn '+(typeof r?.[i]==='boolean'?(r[i]?'Đúng':'Sai'):'chưa chọn')+'</div>').join('');
 if(t==='short')body='<div class="answer-line '+(credit===1?'right':'wrong')+'">Bạn trả lời · '+esc(Q.responseText(q,r))+'</div><div class="answer-line right">Đáp án · '+esc(Q.correctText(q))+'</div>';
 return body+(q.note?'<p class="hint" style="margin-top:8px">Giải thích · '+esc(q.note)+'</p>':'');
}
function feedbackBox(f){return '<div class="answer-line '+(f.credit===1?'right':'wrong')+'"><strong>'+(f.credit===1?'Chính xác!':'Kết quả '+Math.round(f.credit*100)+'%')+'</strong> · Đáp án '+esc(f.correct)+(f.note?' · '+esc(f.note):'')+'</div>';}
function questionGrid(questions,answers,index,flags,action,checked={}){
 return questions.map((q,i)=>'<button data-action="'+action+'" data-id="'+i+'" class="'+(Q.answered(q,answers[i])?'done ':answers[i]!==undefined?'partial ':'')+(flags?.[i]?'flagged ':'')+(checked[i]?(checked[i].credit===1?'checked ':'reviewed '):'')+(i===index?'current':'')+'">'+(i+1)+'</button>').join('');
}
function mobileGridButton(target){return '<button class="btn secondary mobile-grid-button" data-action="open-grid" data-target="'+target+'">'+icon('grid')+'Danh sách câu</button>';}
function quizSide(questions,answers,index,flags,action,checked,clockId,deadline,submitAction){
 const done=questions.filter((q,i)=>Q.answered(q,answers[i])).length;
 return '<aside class="panel quiz-side"><h2>Danh sách câu hỏi</h2><p class="muted small" id="progress-'+action+'">'+done+' / '+questions.length+' câu đã làm</p><div class="progress"><span id="bar-'+action+'" style="width:'+(done/questions.length*100)+'%"></span></div>'+
 (deadline?'<div class="meta">'+icon('clock')+'<strong id="'+clockId+'">'+clockText(Math.ceil((deadline-Date.now())/1000))+'</strong></div>':'')+
 '<div class="number-grid quiz-number-grid" id="grid-'+action+'">'+questionGrid(questions,answers,index,flags,action,checked)+'</div><button class="btn primary" style="width:100%" data-action="'+submitAction+'">Nộp bài</button></aside>';
}
function refreshQuizProgress(questions,answers,index,flags,action,checked){
 const done=questions.filter((q,i)=>Q.answered(q,answers[i])).length;
 if($('progress-'+action))$('progress-'+action).textContent=done+' / '+questions.length+' câu đã làm';
 if($('bar-'+action))$('bar-'+action).style.width=(done/questions.length*100)+'%';
 if($('grid-'+action))$('grid-'+action).innerHTML=questionGrid(questions,answers,index,flags,action,checked);
}
function renderQuiz(){
 const s=session,q=s.questions[s.index],r=s.answers[s.index],checked=s.checked[s.index],practice=s.mode==='practice';
 $('main').innerHTML=head(practice?'Ôn tập':'Thi / Kiểm tra',esc(s.title),'Câu '+(s.index+1)+' / '+s.questions.length+(s.name?' · '+esc(s.name):''))+
 '<div class="quiz-layout"><section class="panel quiz-card"><div class="meta"><span class="tag">Câu '+(s.index+1)+'</span><span class="tag">'+typeLabels[Q.type(q)]+'</span><span class="spacer"></span>'+mobileGridButton('local')+'<button class="btn ghost" data-action="flag">'+(s.flags[s.index]?'Bỏ đánh dấu':'Đánh dấu')+'</button></div><h2 style="margin-top:12px;white-space:pre-wrap">'+esc(q.question)+'</h2>'+
 responseControl(q,r,'local',!!checked)+(checked?feedbackBox(checked):'')+
 (practice&&!checked?'<div class="actions"><button class="btn secondary" data-action="check-local" '+(Q.answered(q,r)?'':'disabled')+'>Kiểm tra đáp án</button></div>':'')+
 '<div class="actions"><button class="btn secondary" data-action="prev" '+(s.index===0?'disabled':'')+'>Câu trước</button><span class="spacer"></span><button class="btn primary" data-action="'+(s.index===s.questions.length-1?'submit':'next')+'">'+(s.index===s.questions.length-1?'Nộp bài':'Câu tiếp theo')+'</button></div></section>'+
 quizSide(s.questions,s.answers,s.index,s.flags,'jump',s.checked,'quiz-clock',s.deadline,'submit')+'</div>';
}
function finishSession(){
 stopTimer();const s=session,credits=s.questions.map((q,i)=>Q.credit(q,s.answers[i]));
 s.correct=credits.filter(c=>c===1).length;s.points=credits.reduce((a,b)=>a+b,0);
 storage.history.unshift({title:s.title,correct:s.correct,total:s.questions.length,points:s.points,mode:s.mode==='exam'?'Thi thử':'Ôn tập',date:new Date().toLocaleString('vi-VN')});
 storage.history=storage.history.slice(0,100);persist();go('result');
}
function renderResult(){
 const s=session,total=s.questions.length;
 $('main').innerHTML=head('Kết quả','Kết quả làm bài',esc(s.title),button('Về thư viện','nav','book','secondary','library'))+
 '<div class="panel result-panel"><div class="result-score">'+(s.points/total*10).toFixed(1)+' / 10</div><p class="muted">'+s.correct+' / '+total+' câu đúng hoàn toàn</p><div class="progress"><span style="width:'+(s.points/total*100)+'%"></span></div><div class="actions">'+button('Làm lại đề','retry','play','secondary')+(s.correct<total?button('Ôn lại câu chưa đúng','retry-wrong','edit','primary'):'')+'</div></div>'+
 reviewWorkspace(s.questions,s.answers);
}
function setLocalResponse(value){
 const s=session;if(!s||s.checked[s.index])return;
 s.answers[s.index]=value;renderQuiz();
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
 const a=el.dataset.action,id=el.dataset.id,target=el.dataset.target;
 if(a==='open-grid'){
  const local=target==='local',s=local?session:studentAttempt;
  openDialog('Danh sách câu hỏi','<div class="number-grid">'+questionGrid(s.questions,s.answers,local?s.index:studentIndex,local?s.flags:null,local?'jump':'student-jump',local?s.checked:s.feedback)+'</div>','Đóng',closeDialog);
 }
 if((a==='jump'||a==='student-jump')&&$('dialog').open)closeDialog();
 if(a==='start-mode')setupDeck(id,el.dataset.mode);
 if(a==='set-scope'){setupConfig.scope=id;renderLearningPage();}
 if(a==='set-mode'){setupConfig.mode=id;setupConfig.minutes=id==='practice'?0:45;renderLearningPage();}
 if(a==='start-config'){
  const c=setupConfig,d=getDeck(c.id),questions=c.scope==='all'?d.questions:d.questions.filter(q=>String(q.lesson)===c.scope);
  startSession({title:d.title,questions},c.mode,c.minutes,c.shuffle,c.shuffleOptions,c.name);
 }
 if(a==='editor-jump')scrollEditor(+id);
 if(a==='save-draft')saveDeck(true);
 if(a==='recover-draft'){draft=getRecovery();if(draft?.questions)go('editor');}
 if(a==='discard-recovery'){openDialog('Bỏ bản khôi phục','<p>Bản đang soạn tự lưu sẽ bị xóa.</p>','Bỏ bản nháp',()=>{clearRecovery();closeDialog();render();});}
 if(a==='add-statement'||a==='remove-statement'){
  const i=+el.dataset.index,q=draft.questions[i];
  if(a==='add-statement'&&q.statements.length<8)q.statements.push({text:'',answer:null});
  if(a==='remove-statement'&&q.statements.length>1)q.statements.splice(+el.dataset.option,1);
  renderEditor();scrollEditor(i);
 }
 if(a==='response-choice'||a==='response-tf'){
  const s=target==='local'?session:studentAttempt,i=target==='local'?s.index:studentIndex;
  const q=s.questions[i];let value;
  if(a==='response-choice')value=+id;
  else{value=Array.isArray(s.answers[i])?s.answers[i].slice():Array(q.statements.length).fill(null);value[+el.dataset.part]=el.dataset.value==='true';}
  if(target==='local')setLocalResponse(value);else saveStudentAnswer(i,value);
 }
 if(a==='check-local'){
  const s=session,q=s.questions[s.index],r=s.answers[s.index];
  if(Q.answered(q,r)){s.checked[s.index]={credit:Q.credit(q,r),correct:Q.correctText(q),note:q.note};renderQuiz();}
 }
 if(a==='check-student'){
  const i=studentIndex,q=studentAttempt.questions[i];if(!Q.answered(q,studentAttempt.answers[i]))return;
  flushStudentShort();await studentSaveChain;
  try{const v=await api('/api/attempts/'+encodeURIComponent(studentAttempt.id),'PATCH',{index:i,answer:studentAttempt.answers[i],check:true});studentAttempt=v;renderStudent();}
  catch(err){toast(err.message);}
 }
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='setup-name'&&setupConfig)setupConfig.name=t.value;
 if(t.dataset.responseShort==='local'&&screen==='quiz'&&!session.checked[session.index]){
  session.answers[session.index]=t.value;
  refreshQuizProgress(session.questions,session.answers,session.index,session.flags,'jump',session.checked);
  const b=document.querySelector('[data-action=check-local]');if(b)b.disabled=!Q.answered(session.questions[session.index],t.value);
 }
 if(t.dataset.responseShort==='student'&&screen==='student-quiz')queueStudentShort(studentIndex,t.value);
});
document.addEventListener('change',e=>{
 const t=e.target;if(screen!=='setup'||!setupConfig)return;
 if(t.id==='setup-time')setupConfig.minutes=+t.value;
 if(t.id==='setup-shuffle')setupConfig.shuffle=t.checked;
 if(t.id==='setup-shuffle-options')setupConfig.shuffleOptions=t.checked;
});

function navigate(next){
 if(screen==='editor'&&draft){
   openDialog('Rời trình biên tập','<p>Thay đổi chưa lưu sẽ bị bỏ. Bạn có muốn tiếp tục?</p>','Rời biên tập',()=>{closeDialog();clearRecovery();draft=null;go(next);});return;
 }
 if(screen==='quiz'){
   openDialog('Thoát lượt làm bài','<p>Tiến độ của lượt làm hiện tại sẽ bị bỏ.</p>','Thoát',()=>{closeDialog();stopTimer();session=null;go(next);});return;
 }
 go(next);
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
 const a=el.dataset.action,id=el.dataset.id,i=+(el.dataset.index??id),j=+el.dataset.option;
 switch(a){
 case 'nav':navigate(id);break;
 case 'choose-file':$('file-input').click();break;
 case 'paste':pasteDialog();break;
 case 'manual':manual();break;
 case 'close-dialog':closeDialog();break;
 case 'dialog-confirm':{const fn=modalAction;if(fn)fn();break;}
 case 'leave-editor':if(editingAssignment){const code=editingAssignment.code;editingAssignment=null;draft=null;viewResults(code);}else navigate('library');break;
 case 'edit-deck':{const d=getDeck(id);if(d&&d.id!=='sample'){draft=JSON.parse(JSON.stringify(d));go('editor');}break;}
 case 'delete-deck':{if(studioLayout()){moveToolToTrash('decks',id);break;}const d=getDeck(id);if(!d||d.id==='sample')break;openDialog('Xóa đề','<p>Bạn có muốn xóa đề <strong>'+esc(d.title)+'</strong> khỏi thư viện trên thiết bị này?</p>','Xóa đề',()=>{storage.decks=storage.decks.filter(x=>x.id!==id);persist();closeDialog();nav();render();toast('Đã xóa đề.');});break;}
 case 'add-question':draft.questions.push(blankQuestion());renderEditor();document.querySelectorAll('.edit-card')[draft.questions.length-1].scrollIntoView({behavior:'smooth'});break;
 case 'remove-question':if(draft.questions.length<=1){toast('Đề cần ít nhất một câu hỏi.');break;}draft.questions.splice(i,1);renderEditor();break;
 case 'add-option':if(draft.questions[i].options.length<8){draft.questions[i].options.push('');renderEditor();}break;
 case 'remove-option':{const q=draft.questions[i];if(q.options.length<=2)break;q.options.splice(j,1);if(q.answer===j)q.answer=null;else if(q.answer!==null&&q.answer>j)q.answer--;renderEditor();break;}
 case 'save-deck':saveDeck();break;
 case 'setup':setupDeck(id);break;
 case 'choose-answer':session.answers[session.index]=+id;renderQuiz();break;
 case 'flag':session.flags[session.index]=!session.flags[session.index];renderQuiz();break;
 case 'prev':if(session.index>0){session.index--;renderQuiz();}break;
 case 'next':if(session.index<session.questions.length-1){session.index++;renderQuiz();}break;
 case 'jump':session.index=+id;renderQuiz();break;
 case 'submit':submitDialog();break;
 case 'exit-quiz':navigate('library');break;
 case 'retry':case 'retry-wrong':{
   const s=session,questions=a==='retry'?s.questions:s.questions.filter((q,i)=>Q.credit(q,s.answers[i])<1);
   if(questions.length)startSession({title:s.title+(a==='retry-wrong'?' · Câu chưa đúng':''),questions},s.mode,s.minutes,false,false,s.name);
   break;
 }
 }
});
$('dialog').addEventListener('cancel',()=>{modalAction=null;});
// BILLING_UI_SLOT
// REVIEW_SLOT
// PORTAL_SLOT
// TOOLS_SLOT
// ACCOUNT_UI_SLOT
boot();
// Expose the text parser for local verification.
window.QuizFlowParser=parseQuestions;
})();
