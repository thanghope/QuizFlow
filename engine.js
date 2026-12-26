(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();else root.QuizFlowEngine=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 return function createEngine(db,makeId){
  db.assignments??=[];db.attempts??=[];db.workspace??=null;
  const fail=(message,status=400)=>{const e=Error(message);e.status=status;throw e;};
  const text=(s,max=500)=>String(s??'').trim().slice(0,max);
  const publicAssignment=a=>({code:a.code,title:a.title,description:a.description,minutes:a.minutes,count:a.questions.length,closesAt:a.closesAt,showReview:a.showReview});
  const summary=a=>{db.attempts.filter(t=>t.code===a.code).forEach(expire);return {...publicAssignment(a),createdAt:a.createdAt,open:a.open,submissions:db.attempts.filter(t=>t.code===a.code&&t.submittedAt).length};};
  const assignment=code=>db.assignments.find(a=>a.code===code)||fail('Không tìm thấy mã bài.',404);
  const attempt=id=>db.attempts.find(t=>t.id===id)||fail('Không tìm thấy lượt làm bài.',404);
  const deadline=a=>a.closesAt?Date.parse(a.closesAt):Infinity;
  const active=a=>a.open&&Date.now()<deadline(a);
  const finish=t=>{
   if(t.submittedAt)return;
   t.submittedAt=new Date().toISOString();
   t.correct=t.questions.filter((q,i)=>t.answers[i]===q.answer).length;
  };
  const expire=t=>{if(!t.submittedAt&&t.deadline&&Date.now()>=t.deadline)finish(t);};
  const view=t=>{
   expire(t);const a=assignment(t.code);
   const v={id:t.id,code:t.code,title:a.title,student:t.student,className:t.className,deadline:t.deadline,submittedAt:t.submittedAt||null,
    questions:t.questions.map(q=>({question:q.question,options:q.options})),answers:t.answers};
   if(t.submittedAt){v.correct=t.correct;v.total=t.questions.length;
    if(a.showReview)v.review=t.questions.map((q,i)=>({...q,selected:t.answers[i]??null}));
   }
   return v;
  };
  const teacherAttempt=t=>{expire(t);return {id:t.id,student:t.student,className:t.className,startedAt:t.startedAt,submittedAt:t.submittedAt||null,correct:t.correct??null,total:t.questions.length,
   review:t.submittedAt?t.questions.map((q,i)=>({...q,selected:t.answers[i]??null})):[]};};
  return function dispatch(method,path,body={}){
   const parts=path.split('/').filter(Boolean);
   if(path==='/api/workspace'){
    if(method==='GET')return db.workspace;
    if(method==='PUT'){db.workspace={decks:Array.isArray(body.decks)?body.decks:[],history:Array.isArray(body.history)?body.history:[]};return {ok:true};}
   }
   if(path==='/api/assignments'&&method==='GET')return db.assignments.map(summary);
   if(path==='/api/assignments'&&method==='POST'){
    if(!text(body.title)||!Array.isArray(body.questions)||!body.questions.length||body.questions.length>500)fail('Đề cần từ 1 đến 500 câu hỏi.');
    const questions=body.questions.map(q=>{
     if(!text(q.question,5000)||!Array.isArray(q.options)||q.options.length<2||q.options.length>8||q.options.some(o=>!text(o,3000))||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)fail('Câu hỏi hoặc đáp án chưa đầy đủ.');
     return {question:text(q.question,5000),options:q.options.map(o=>text(o,3000)),answer:q.answer,note:text(q.note,5000)};
    });
    const minutes=[0,5,10,15,20,30,45,60,90,120].includes(+body.minutes)?+body.minutes:30;
    let closesAt=null;if(body.closesAt){const d=Date.parse(body.closesAt);if(!Number.isFinite(d)||d<=Date.now())fail('Thời hạn phải ở tương lai.');closesAt=new Date(d).toISOString();}
    let code;do{code=makeId().replace(/[^a-zA-Z0-9]/g,'').slice(0,7).toUpperCase();}while(db.assignments.some(a=>a.code===code));
    const a={code,title:text(body.title,200),description:text(body.description,1000),questions,minutes,closesAt,showReview:body.showReview!==false,shuffle:!!body.shuffle,open:true,createdAt:new Date().toISOString()};
    db.assignments.unshift(a);return summary(a);
   }
   if(parts[1]==='assignments'&&parts[2]){
    const a=assignment(parts[2]);
    if(parts.length===3&&method==='PATCH'){a.open=!!body.open;return summary(a);}
    if(parts[3]==='results'&&method==='GET')return {assignment:summary(a),attempts:db.attempts.filter(t=>t.code===a.code).map(teacherAttempt)};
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
     let questions=a.questions.map(q=>({...q,options:q.options.slice()}));
     if(a.shuffle)for(let i=questions.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[questions[i],questions[j]]=[questions[j],questions[i]];}
     const now=Date.now(),end=Math.min(a.minutes?now+a.minutes*60000:Infinity,deadline(a));
     const t={id:makeId(),code:a.code,student,className,questions,answers:{},startedAt:new Date(now).toISOString(),deadline:Number.isFinite(end)?end:null};
     db.attempts.push(t);return view(t);
    }
   }
   if(parts[1]==='attempts'&&parts[2]){
    const t=attempt(parts[2]);expire(t);
    if(parts.length===3&&method==='GET')return view(t);
    if(parts.length===3&&method==='PATCH'){
     if(!t.submittedAt&&Number.isInteger(body.index)&&Number.isInteger(body.answer)){
      const q=t.questions[body.index];if(q&&body.answer>=0&&body.answer<q.options.length)t.answers[body.index]=body.answer;
     }return view(t);
    }
    if(parts[3]==='submit'&&method==='POST'){
     if(!t.submittedAt&&body.answers&&typeof body.answers==='object')for(const [i,a] of Object.entries(body.answers)){
      if(/^\d+$/.test(i)&&Number.isInteger(a)&&t.questions[+i]&&a>=0&&a<t.questions[+i].options.length)t.answers[+i]=a;
     }
     finish(t);return view(t);
    }
   }
   fail('Không tìm thấy chức năng.',404);
  };
 };
});
