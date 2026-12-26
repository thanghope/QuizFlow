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
