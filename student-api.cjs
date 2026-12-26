const crypto=require('crypto'),createEngine=require('./engine.js');
const loadConfig=require('./billing-config.cjs'),{createStore}=require('./pg-store.cjs');
let store,config;
function getStore(){
 if(!store){config=loadConfig(__dirname);store=createStore(config.databaseUrl);}
 return store;
}
const makeId=()=>crypto.randomBytes(24).toString('hex');
async function studentRequest(req,res,path){
 res.setHeader('Cache-Control','no-store');
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const db=getStore();
  const result=await db.run(state=>createEngine(state,makeId,config)(req.method,path,body));
  res.status(200).json(result);
 }catch(e){res.status(e.status||500).json({error:e.message||'Không xử lý được yêu cầu.'});}
}
module.exports={studentRequest};
async function publishRequest(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.status(405).json({error:'Chỉ hỗ trợ POST.'});return;}
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const deck=body.deck;
  if(!deck||typeof deck.id!=='string'||!deck.id||deck.id.length>100||typeof deck.title!=='string'||!deck.title.trim()){
   res.status(400).json({error:'Đề chưa hợp lệ.'});return;
  }
  const result=await getStore().run(state=>{
   const dispatch=createEngine(state,makeId,config);
   const assignment=dispatch('POST','/api/assignments',body);
   if(!state.workspace?.decks?.some(d=>d.id===deck.id)){
    dispatch('POST','/api/workspace',{action:'deck.create',deck:{
     id:deck.id,title:deck.title.trim().slice(0,200),source:String(deck.source||'Soạn trên web').slice(0,200),
     questions:body.questions,date:new Date().toISOString()
    }});
   }
   return assignment;
  });
  res.status(200).json(result);
 }catch(e){res.status(e.status||400).json({error:e.message||'Không tạo được bài giao.',remainingToday:e.remainingToday,resetAt:e.resetAt});}
}
module.exports.publishRequest=publishRequest;
async function planRequest(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.status(405).json({error:'Chỉ hỗ trợ GET.'});return;}
 try{
  const plan=await getStore().run(state=>createEngine(state,makeId,config)('POST','/api/workspace',{action:'billing.get'}));
  res.status(200).json({plan:plan.plan,vipExpiresAt:plan.vipExpiresAt,remainingToday:plan.remainingToday,createdToday:plan.createdToday,resetAt:plan.resetAt,price:plan.price});
 }catch(e){res.status(e.status||500).json({error:'Chưa tải được gói sử dụng.'});}
}
module.exports.planRequest=planRequest;
