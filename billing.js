(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();else root.QuizFlowBilling=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'});
 function vietnamDay(now=Date.now()){
  const p=Object.fromEntries(dayFormatter.formatToParts(new Date(now)).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day;
 }
 function nextReset(now=Date.now()){return new Date(Date.parse(vietnamDay(now)+'T00:00:00+07:00')+86400000).toISOString();}
 function error(message,status=400,extra={}){return Object.assign(Error(message),{status},extra);}
 function createBilling(db,makeId,config={}){
  db.users??=[];db.transactions??=[];db.deckCreations??=[];
  if(!db.workspaceOwnerId){
   db.workspaceOwnerId='workspace-owner';
   if(!db.users.some(u=>u.id===db.workspaceOwnerId))db.users.push({
    id:db.workspaceOwnerId,email:config.ownerEmail||'owner@quizflow.local',provider:'local',role:'user',plan:'free',vipExpiresAt:null,passwordHash:null
   });
  }
  if(!db.billingMigrated){
   for(const d of db.workspace?.decks||[])if(d.id)db.deckCreations.push({userId:db.workspaceOwnerId,deckId:d.id,createdAt:null,legacy:true});
   db.billingMigrated=true;
  }
  const owner=()=>db.users.find(u=>u.id===db.workspaceOwnerId)||(()=>{throw error('Chưa cấu hình chủ không gian.',500);})();
  const vip=(u,now)=>u.plan==='vip'&&!!u.vipExpiresAt&&Date.parse(u.vipExpiresAt)>now;
  const used=(id,now)=>db.deckCreations.filter(c=>c.userId===id&&c.createdAt&&vietnamDay(Date.parse(c.createdAt))===vietnamDay(now)).length;
  function allowance(now=Date.now()){
   const u=owner(),active=vip(u,now),count=used(u.id,now);
   return {plan:active?'vip':'free',storedPlan:u.plan,vipExpiresAt:u.vipExpiresAt||null,remainingToday:active?null:Math.max(0,5-count),createdToday:count,resetAt:nextReset(now)};
  }
  function recordDecks(decks,now=Date.now()){
   const u=owner(),ids=new Set(db.deckCreations.filter(c=>c.userId===u.id).map(c=>c.deckId));
   const fresh=[];
   for(const d of decks){
    if(!d||typeof d.id!=='string'||!d.id||typeof d.title!=='string'||!Array.isArray(d.questions))throw error('Bộ đề không hợp lệ.');
    if(!ids.has(d.id)){ids.add(d.id);fresh.push(d.id);}
   }
   const a=allowance(now);
   if(a.plan!=='vip'&&fresh.length>a.remainingToday)throw error('Đã hết lượt tạo đề hôm nay. Mở lại lúc 00:00 ngày mai hoặc nâng cấp VIP.',403,{remainingToday:a.remainingToday,resetAt:a.resetAt});
   for(const id of fresh)db.deckCreations.push({userId:u.id,deckId:id,createdAt:new Date(now).toISOString()});
   return allowance(now);
  }
  const price=Number(config.price)||99000;
  function qrFor(order){
   if(!config.bankId||!config.accountNo||!config.accountName)return null;
   const base='https://img.vietqr.io/image/'+encodeURIComponent(config.bankId)+'-'+encodeURIComponent(config.accountNo)+'-compact2.png';
   return base+'?'+new URLSearchParams({amount:String(order.amount),addInfo:order.id,accountName:config.accountName}).toString();
  }
  function orderView(o){return {...o,qrUrl:o.status==='pending'?qrFor(o):null};}
  function get(){
   const u=owner();return {user:{id:u.id,email:u.email,provider:u.provider,role:u.role,plan:u.plan,vipExpiresAt:u.vipExpiresAt},...allowance(),price,
    paymentConfigured:!!(config.bankId&&config.accountNo&&config.accountName),devBilling:!!config.devBilling,
    orders:db.transactions.filter(o=>o.userId===u.id).slice().reverse().map(orderView)};
  }
  function createOrder(){
   const u=owner();let id;
   do{id='QF'+makeId().replace(/[^a-zA-Z0-9]/g,'').slice(0,12).toUpperCase();}while(db.transactions.some(o=>o.id===id));
   const o={id,userId:u.id,amount:price,status:'pending',createdAt:new Date().toISOString()};
   db.transactions.push(o);return {order:orderView(o),billing:get()};
  }
  function confirmOrder(id,now=Date.now()){
   const o=db.transactions.find(x=>x.id===id);if(!o)throw error('Không tìm thấy đơn hàng.',404);
   const u=db.users.find(x=>x.id===o.userId);if(!u)throw error('Không tìm thấy người mua.',404);
   if(o.status==='paid')return {order:orderView(o),alreadyPaid:true};
   const prior=vip(u,now)?Date.parse(u.vipExpiresAt):now;
   u.plan='vip';u.vipExpiresAt=new Date(prior+30*86400000).toISOString();
   o.status='paid';o.paidAt=new Date(now).toISOString();return {order:orderView(o),alreadyPaid:false};
  }
  function operation(body){
   if(body.action==='billing.get')return get();
   if(body.action==='order.create')return createOrder();
   if(body.action==='order.confirmDemo'){
    if(!config.devBilling)throw error('Chế độ mô phỏng chưa được bật.',403);
    if(!db.transactions.some(o=>o.id===body.id&&o.userId===owner().id))throw error('Không tìm thấy đơn hàng.',404);
    return {confirmation:confirmOrder(body.id),billing:get()};
   }
   throw error('Thao tác không hợp lệ.');
  }
  return {get,recordDecks,confirmOrder,operation};
 }
 return {vietnamDay,nextReset,createBilling};
});
