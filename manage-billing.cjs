const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {createBilling}=require('./billing.js'),loadConfig=require('./billing-config.cjs');
const file=path.join(__dirname,'data','quizflow.json'),config=loadConfig(__dirname);
const args=process.argv.slice(2),command=args.shift(),opts={};
for(let i=0;i<args.length;i+=2){if(!args[i].startsWith('--')||args[i+1]===undefined)throw Error('Tham số không hợp lệ.');opts[args[i].slice(2)]=args[i+1];}
const id=()=>crypto.randomBytes(16).toString('hex');
function requireEmail(email){if(!email||!email.includes('@'))throw Error('Cần --email hợp lệ.');return email.trim().toLowerCase();}
function operate(db){
 const billing=createBilling(db,id,config);
 if(command==='vip'){
  const days=Number(opts.days||30);
  if(!Number.isSafeInteger(days)||days<1||days>3650)throw Error('--days phải từ 1 đến 3650.');
  const current=billing.get(),user=db.users.find(u=>u.id===current.user.id);
  const now=Date.now(),previous=current.plan==='vip'?Date.parse(current.vipExpiresAt):now;
  user.plan='vip';user.vipExpiresAt=new Date(previous+days*86400000).toISOString();
  return {plan:user.plan,vipExpiresAt:user.vipExpiresAt};
 }
 if(command==='user'){
  const email=requireEmail(opts.email);
  if(db.users.some(u=>u.email?.toLowerCase()===email))throw Error('Email đã tồn tại.');
  const provider=opts.provider||'local',role=opts.role||'user',plan=opts.plan||'free';
  if(!['local','google'].includes(provider)||!['user','admin'].includes(role)||!['free','vip'].includes(plan))throw Error('Giá trị provider, role hoặc plan không hợp lệ.');
  const expires=opts.expires?new Date(opts.expires):null;
  if(plan==='vip'&&(!expires||!Number.isFinite(expires.getTime())))throw Error('Gói VIP cần --expires theo ISO 8601.');
  const user={id:id(),email,provider,role,plan,vipExpiresAt:plan==='vip'?expires.toISOString():null,passwordHash:null};
  db.users.push(user);return user;
 }
 if(command==='owner'){
  if(opts.id){
   if(!db.users.some(u=>u.id===opts.id))throw Error('Không tìm thấy user.');
   db.workspaceOwnerId=opts.id;
   for(const d of db.workspace?.decks||[])if(!db.deckCreations.some(c=>c.userId===opts.id&&c.deckId===d.id))
    db.deckCreations.push({userId:opts.id,deckId:d.id,createdAt:null,legacy:true});
  }
  const u=db.users.find(x=>x.id===db.workspaceOwnerId);if(opts.email)u.email=requireEmail(opts.email);return u;
 }
 if(command==='confirm'){if(!opts.id)throw Error('Cần --id mã đơn.');return billing.confirmOrder(opts.id);}
 throw Error('Lệnh: vip --days 30, user --email EMAIL, owner --id ID, hoặc confirm --id ORDER_ID.');
}
(async()=>{
 if(config.databaseUrl){
  const store=require('./pg-store.cjs').createStore(config.databaseUrl);
  try{console.log(JSON.stringify(await store.run(operate),null,2));}finally{await store.close();}
 }else{
  const db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{},result=operate(db);
  fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.tmp';
  fs.writeFileSync(tmp,JSON.stringify(db,null,2));fs.renameSync(tmp,file);console.log(JSON.stringify(result,null,2));
 }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
