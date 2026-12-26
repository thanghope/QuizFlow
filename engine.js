(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./questions.js'),require('./billing.js'));else root.QuizFlowEngine=factory(root.QuizQuestions,root.QuizFlowBilling);
})(typeof globalThis!=='undefined'?globalThis:this,function(Q,B){
 'use strict';
 return function createEngine(db,makeId,billingConfig={}){
  db.assignments??=[];db.attempts??=[];db.workspace??=null;
  const billing=B.createBilling(db,makeId,billingConfig);
  const fail=(message,status=400)=>{const e=Error(message);e.status=status;throw e;};
  const text=(s,max=500)=>String(s??'').trim().slice(0,max);
  const publicAssignment=a=>({code:a.code,title:a.title,description:a.description,minutes:a.minutes,count:a.questions.length,closesAt:a.closesAt,showReview:a.showReview,mode:a.mode||'exam'});
  const summary=a=>{db.attempts.filter(t=>t.code===a.code).forEach(expire);return {...publicAssignment(a),createdAt:a.createdAt,open:a.open,submissions:db.attempts.filter(t=>t.code===a.code&&t.submittedAt).length};};
  const assignment=code=>db.assignments.find(a=>a.code===code)||fail('Không tìm thấy mã bài.',404);
  const attempt=id=>db.attempts.find(t=>t.id===id)||fail('Không tìm thấy lượt làm bài.',404);
  const deadline=a=>a.closesAt?Date.parse(a.closesAt):Infinity;
  const active=a=>a.open&&Date.now()<deadline(a);
  const finish=t=>{
   if(t.submittedAt)return;
   t.submittedAt=new Date().toISOString();
   const credits=t.questions.map((q,i)=>Q.credit(q,t.answers[i]));
   t.correct=credits.filter(c=>c===1).length;t.points=credits.reduce((a,b)=>a+b,0);
  };
  const expire=t=>{if(!t.submittedAt&&t.deadline&&Date.now()>=t.deadline)finish(t);};
  const view=t=>{
   expire(t);const a=assignment(t.code);
   const v={id:t.id,code:t.code,title:a.title,student:t.student,className:t.className,mode:a.mode||'exam',deadline:t.deadline,submittedAt:t.submittedAt||null,
    questions:t.questions.map(Q.publicQuestion),answers:t.answers,feedback:t.feedback||{}};
   if(t.submittedAt){v.correct=t.correct;v.points=t.points??t.correct;v.total=t.questions.length;
    if(a.showReview||a.mode==='practice')v.review=t.questions.map((q,i)=>({...q,selected:t.answers[i]??null,credit:Q.credit(q,t.answers[i])}));
   }
   return v;
  };
  const teacherAttempt=t=>{expire(t);return {id:t.id,student:t.student,className:t.className,startedAt:t.startedAt,submittedAt:t.submittedAt||null,correct:t.correct??null,points:t.points??t.correct??null,total:t.questions.length,
   review:t.submittedAt?t.questions.map((q,i)=>({...q,selected:t.answers[i]??null,credit:Q.credit(q,t.answers[i])})):[]};};
  const assignmentFields=(body,allowPast=false)=>{
   if(!text(body.title)||!Array.isArray(body.questions)||!body.questions.length||body.questions.length>500)fail('Đề cần từ 1 đến 500 câu hỏi.');
   const questions=body.questions.map(q=>{
    if(!Q.complete(q))fail('Câu hỏi hoặc đáp án chưa đầy đủ.');
    const out={type:Q.type(q),question:text(q.question,5000),note:text(q.note,5000)};
    if(out.type==='mcq'){out.options=q.options.map(o=>text(o,3000));out.answer=q.answer;}
    if(out.type==='tf')out.statements=q.statements.map(s=>({text:text(s.text,3000),answer:s.answer}));
    if(out.type==='short')out.accepted=q.accepted.filter(a=>text(a,2000)).map(a=>text(a,2000));
    return out;
   });
   const minutes=[0,5,10,15,20,30,45,60,90,120].includes(+body.minutes)?+body.minutes:30;
   let closesAt=null;if(body.closesAt){const d=Date.parse(body.closesAt);if(!Number.isFinite(d)||(!allowPast&&d<=Date.now()))fail('Thời hạn phải hợp lệ.');closesAt=new Date(d).toISOString();}
   return {title:text(body.title,200),description:text(body.description,1000),questions,minutes,closesAt,mode:body.mode==='practice'?'practice':'exam',showReview:body.showReview!==false,shuffle:!!body.shuffle};
  };
  return function dispatch(method,path,body={}){
   const parts=path.split('/').filter(Boolean);
   if(path==='/api/workspace'){
    if(method==='GET')return db.workspace;
    if(method==='PUT'){
     const decks=Array.isArray(body.decks)?body.decks:[];const allowance=billing.recordDecks(decks);
     db.workspace={decks,history:Array.isArray(body.history)?body.history:[]};return {ok:true,allowance};
    }
    if(method==='POST'){
     if(body.action==='deck.create'){
      const deck=body.deck;
      if(!deck||typeof deck.id!=='string')fail('Bộ đề không hợp lệ.');
      const workspace=db.workspace||{decks:[],history:[]};
      if(workspace.decks.some(d=>d.id===deck.id))fail('Bộ đề đã tồn tại.');
      const allowance=billing.recordDecks([deck]);workspace.decks.unshift(deck);db.workspace=workspace;
      return {ok:true,allowance};
     }
     return billing.operation(body);
    }
   }
   if(path==='/api/assignments'&&method==='GET')return db.assignments.map(summary);
   if(path==='/api/assignments'&&method==='POST'){
    const fields=assignmentFields(body);
    let code;do{code=makeId().replace(/[^a-zA-Z0-9]/g,'').slice(0,7).toUpperCase();}while(db.assignments.some(a=>a.code===code));
    const a={code,...fields,open:true,createdAt:new Date().toISOString()};
    db.assignments.unshift(a);return summary(a);
   }
   if(parts[1]==='assignments'&&parts[2]){
    const a=assignment(parts[2]);
    if(parts.length===3&&method==='PATCH'){
     if(Array.isArray(body.questions)){
      if(db.attempts.some(t=>t.code===a.code))fail('Đã có học sinh bắt đầu. Hãy đóng bài và tạo phiên bản mới.');
      Object.assign(a,assignmentFields(body,true));
     }
     if(typeof body.open==='boolean')a.open=body.open;
     return summary(a);
    }
    if(parts.length===3&&method==='DELETE'){
     const removedAttempts=db.attempts.filter(t=>t.code===a.code).length;
     db.attempts=db.attempts.filter(t=>t.code!==a.code);
     db.assignments=db.assignments.filter(x=>x.code!==a.code);return {ok:true,removedAttempts};
    }
    if(parts.length===4&&parts[3]==='results'&&method==='GET')return {assignment:{...summary(a),description:a.description,questions:a.questions,shuffle:a.shuffle},attempts:db.attempts.filter(t=>t.code===a.code).map(teacherAttempt)};
   }
   if(parts[1]==='join'&&parts[2]){
    const a=assignment(parts[2].toUpperCase());
    if(parts.length===3&&method==='GET'){if(!active(a))fail('Bài đã đóng hoặc hết hạn.');return publicAssignment(a);}
    if(parts[3]==='start'&&method==='POST'){
     if(!active(a))fail('Bài đã đóng hoặc hết hạn.');
     const student=text(body.student,100),className=text(body.className,60);
     if(!student||!className)fail('Hãy nhập họ tên và lớp.');
     const norm=s=>s.toLocaleLowerCase('vi').replace(/\s+/g,' ');
     const existing=db.attempts.find(t=>t.code===a.code&&norm(t.student)===norm(student)&&norm(t.className)===norm(className));
     if(existing)fail('Tên và lớp này đã có lượt làm bài. Hãy tiếp tục từ trình duyệt đã bắt đầu.');
     let questions=a.questions.map(q=>JSON.parse(JSON.stringify(q)));
     if(a.shuffle)for(let i=questions.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[questions[i],questions[j]]=[questions[j],questions[i]];}
     const now=Date.now(),end=Math.min(a.minutes?now+a.minutes*60000:Infinity,deadline(a));
     const t={id:makeId(),code:a.code,student,className,questions,answers:{},feedback:{},startedAt:new Date(now).toISOString(),deadline:Number.isFinite(end)?end:null};
     db.attempts.push(t);return view(t);
    }
   }
   if(parts[1]==='attempts'&&parts[2]){
    const t=attempt(parts[2]);expire(t);
    if(parts.length===3&&method==='GET')return view(t);
    if(parts.length===3&&method==='PATCH'){
     if(!t.submittedAt&&Number.isInteger(body.index)){
      const q=t.questions[body.index],a=assignment(t.code);t.feedback??={};
      if(q&&!t.feedback[body.index]&&Q.validResponse(q,body.answer))t.answers[body.index]=body.answer;
      if(q&&a.mode==='practice'&&body.check&&Q.answered(q,t.answers[body.index])){
       const credit=Q.credit(q,t.answers[body.index]);t.feedback[body.index]={credit,correct:Q.correctText(q),note:q.note||''};
      }
     }return view(t);
    }
    if(parts[3]==='submit'&&method==='POST'){
     if(!t.submittedAt&&body.answers&&typeof body.answers==='object')for(const [i,a] of Object.entries(body.answers)){
      if(/^\d+$/.test(i)&&t.questions[+i]&&!t.feedback?.[i]&&Q.validResponse(t.questions[+i],a))t.answers[+i]=a;
     }
     finish(t);return view(t);
    }
   }
   fail('Không tìm thấy chức năng.',404);
  };
 };
});
