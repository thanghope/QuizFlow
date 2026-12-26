(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();else root.QuizQuestions=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const type=q=>['mcq','tf','short'].includes(q?.type)?q.type:'mcq';
 const nonempty=s=>typeof s==='string'&&s.trim().length>0;
 const normalize=s=>String(s??'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('vi');
 const complete=q=>{
  if(!q||!nonempty(q.question))return false;
  if(type(q)==='short')return Array.isArray(q.accepted)&&q.accepted.some(nonempty);
  if(type(q)==='tf')return Array.isArray(q.statements)&&q.statements.length>=1&&q.statements.length<=8&&q.statements.every(s=>nonempty(s.text)&&typeof s.answer==='boolean');
  return Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=8&&q.options.every(nonempty)&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length;
 };
 const answered=(q,r)=>{
  if(type(q)==='short')return nonempty(r);
  if(type(q)==='tf')return Array.isArray(r)&&r.length===q.statements.length&&r.every(v=>typeof v==='boolean');
  return Number.isInteger(r)&&r>=0&&r<q.options.length;
 };
 const validResponse=(q,r)=>{
  if(type(q)==='short')return typeof r==='string'&&r.length<=2000;
  if(type(q)==='tf')return Array.isArray(r)&&r.length===q.statements.length&&r.every(v=>v===null||typeof v==='boolean');
  return Number.isInteger(r)&&r>=0&&r<q.options.length;
 };
 const credit=(q,r)=>{
  if(type(q)==='tf')return q.statements.filter((s,i)=>Array.isArray(r)&&r[i]===s.answer).length/q.statements.length;
  if(!answered(q,r))return 0;
  if(type(q)==='short')return q.accepted.some(a=>normalize(a)===normalize(r))?1:0;
  return q.answer===r?1:0;
 };
 const publicQuestion=q=>{
  const v={type:type(q),question:q.question};
  if(v.type==='mcq')v.options=q.options.slice();
  if(v.type==='tf')v.statements=q.statements.map(s=>({text:s.text}));
  return v;
 };
 const blank=(t='mcq')=>{
  const q={type:t,question:'',note:''};
  if(t==='mcq'){q.options=['','','',''];q.answer=null;}
  if(t==='tf')q.statements=Array.from({length:4},()=>({text:'',answer:null}));
  if(t==='short')q.accepted=[''];
  return q;
 };
 const changeType=(q,t)=>{
  const next=blank(t);next.question=q.question||'';next.note=q.note||'';
  return next;
 };
 const correctText=q=>{
  if(type(q)==='short')return (q.accepted||[]).join(' / ');
  if(type(q)==='tf')return (q.statements||[]).map((s,i)=>String.fromCharCode(97+i)+') '+(s.answer?'Đúng':'Sai')).join(' · ');
  return String.fromCharCode(65+q.answer)+'. '+(q.options?.[q.answer]||'');
 };
 const responseText=(q,r)=>{
  if(r===undefined||r===null)return 'Chưa trả lời';
  if(type(q)==='short')return String(r).trim()||'Chưa trả lời';
  if(type(q)==='tf')return q.statements.map((s,i)=>String.fromCharCode(97+i)+') '+(typeof r?.[i]==='boolean'?(r[i]?'Đúng':'Sai'):'Chưa chọn')).join(' · ');
  return Number.isInteger(r)?String.fromCharCode(65+r)+'. '+q.options[r]:'Chưa trả lời';
 };
 return {type,complete,answered,validResponse,credit,publicQuestion,blank,changeType,correctText,responseText};
});
