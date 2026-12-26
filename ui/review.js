// Shared answer review for students, teachers and local practice.
const reviewLabels={correct:'Đúng',wrong:'Sai',skipped:'Bỏ trống',partial:'Một phần'};
let reviewState=null,reviewFrame=0;
function reviewStatus(q,r){
 const any=Q.type(q)==='tf'?Array.isArray(r)&&r.some(v=>typeof v==='boolean'):Q.answered(q,r);
 if(!any)return 'skipped';
 const credit=Q.credit(q,r);
 if(credit===1)return 'correct';
 if(credit>0||!Q.answered(q,r))return 'partial';
 return 'wrong';
}
function reviewWorkspace(questions,answers){
 const statuses=questions.map((q,i)=>reviewStatus(q,answers[i]));
 const counts={all:questions.length,correct:0,wrong:0,skipped:0,partial:0};
 statuses.forEach(s=>counts[s]++);
 reviewState={questions,answers,statuses,counts,filter:'all',active:0};
 const done=counts.all-counts.skipped;
 const filters=[['all','Tất cả'],...Object.entries(reviewLabels)];
 const mobile=window.matchMedia('(max-width:850px)').matches;
 return '<section id="review-workspace" class="review-workspace"><div class="review-content"><div class="section-title"><div><h2>Đáp án chi tiết</h2><p>Chọn bộ lọc hoặc số câu để xem lại bài làm.</p></div></div>'+
 '<div class="review-filters" aria-label="Lọc câu hỏi">'+filters.map(([id,label])=>'<button class="review-filter '+(id==='all'?'active':'')+'" data-action="review-filter" data-id="'+id+'" aria-pressed="'+(id==='all')+'">'+label+' <span>'+counts[id]+'</span></button>').join('')+'</div>'+
 '<div class="review-cards">'+questions.map((q,i)=>'<section class="panel review-card" id="review-question-'+i+'" data-status="'+statuses[i]+'"><div class="review-card-head"><h3>Câu '+(i+1)+'. '+esc(q.question)+'</h3><span class="review-status '+statuses[i]+'">'+reviewLabels[statuses[i]]+'</span></div>'+reviewBlock(q,answers[i])+'</section>').join('')+'</div><div class="panel empty" id="review-empty" hidden>Không có câu nào trong nhóm này.</div></div>'+
 '<aside class="panel review-index"><details '+(mobile?'':'open')+'><summary><strong>Danh sách câu</strong><span class="review-chevron">⌄</span></summary><div class="review-index-body"><p class="muted small">'+done+' / '+questions.length+' câu đã trả lời</p><div class="progress"><span style="width:'+(done/questions.length*100)+'%"></span></div>'+
 '<div class="number-grid review-grid">'+statuses.map((s,i)=>'<button class="review-number '+s+(i===0?' current':'')+'" data-action="review-jump" data-id="'+i+'" aria-label="Câu '+(i+1)+' · '+reviewLabels[s]+'" title="Câu '+(i+1)+' · '+reviewLabels[s]+'">'+(i+1)+'</button>').join('')+'</div>'+
 '<div class="review-legend">'+Object.entries(reviewLabels).map(([id,label])=>'<span><i class="review-swatch '+id+'"></i>'+label+'</span>').join('')+'</div></div></details></aside>'+
 '<button class="btn primary review-mobile-trigger" data-action="review-open-grid">'+icon('grid')+'Danh sách câu</button></section>';
}
function setReviewActive(i){
 if(!reviewState||reviewState.active===i)return;
 reviewState.active=i;
 document.querySelectorAll('.review-number').forEach(b=>{const current=+b.dataset.id===i;b.classList.toggle('current',current);if(current)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
 const grid=document.querySelector('.review-grid'),btn=grid?.querySelector('[data-id="'+i+'"]');
 if(grid&&btn&&grid.scrollHeight>grid.clientHeight){
  const top=btn.offsetTop-grid.offsetTop;
  if(top<grid.scrollTop||top+btn.offsetHeight>grid.scrollTop+grid.clientHeight)grid.scrollTop=top;
 }
}
function filterReview(filter){
 if(!reviewState)return;
 reviewState.filter=filter;
 document.querySelectorAll('.review-filter').forEach(b=>{const active=b.dataset.id===filter;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 document.querySelectorAll('.review-card').forEach(c=>c.hidden=filter!=='all'&&c.dataset.status!==filter);
 if($('review-empty'))$('review-empty').hidden=reviewState.counts[filter]>0;
 document.querySelectorAll('.review-number').forEach(b=>b.classList.toggle('dimmed',filter!=='all'&&reviewState.statuses[+b.dataset.id]!==filter));
}
function trackReview(){
 if(reviewFrame)return;
 reviewFrame=requestAnimationFrame(()=>{
  reviewFrame=0;if(!$('review-workspace')||!reviewState)return;
  const cards=Array.from(document.querySelectorAll('.review-card:not([hidden])'));
  let current=cards[0];
  for(const c of cards){if(c.getBoundingClientRect().top<=140)current=c;else break;}
  if(current)setReviewActive(+current.id.replace('review-question-',''));
 });
}
window.addEventListener('scroll',trackReview,{passive:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b||!reviewState)return;
 if(b.dataset.action==='review-open-grid'){
  openDialog('Danh sách câu hỏi','<div class="number-grid review-grid review-dialog-grid">'+reviewState.statuses.map((s,i)=>'<button class="review-number '+s+(i===reviewState.active?' current':'')+'" data-action="review-jump" data-id="'+i+'" aria-label="Câu '+(i+1)+' · '+reviewLabels[s]+'">'+(i+1)+'</button>').join('')+'</div>','Đóng',closeDialog);
 }
 if(b.dataset.action==='review-filter'){
  filterReview(b.dataset.id);
  const first=document.querySelector('.review-card:not([hidden])');
  if(first){setReviewActive(+first.id.replace('review-question-',''));first.scrollIntoView({behavior:'smooth',block:'start'});}
 }
 if(b.dataset.action==='review-jump'){
  const i=+b.dataset.id;
  if($('dialog').open)closeDialog();
  if(reviewState.filter!=='all'&&reviewState.statuses[i]!==reviewState.filter)filterReview('all');
  const details=b.closest('details');if(details&&window.matchMedia('(max-width:850px)').matches)details.open=false;
  setReviewActive(i);$('review-question-'+i)?.scrollIntoView({behavior:'smooth',block:'start'});
 }
});
