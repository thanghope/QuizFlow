const http=require('http');
const fs=require('fs');
const path=require('path');
const os=require('os');
const crypto=require('crypto');
const createEngine=require('./engine.js');
const loadBillingConfig=require('./billing-config.cjs');
const port=Number(process.env.PORT||3000);
const dir=__dirname, dataDir=path.join(dir,'data'), dataFile=path.join(dataDir,'quizflow.json');
const config=loadBillingConfig(dir);
const pgStore=config.databaseUrl?require('./pg-store.cjs').createStore(config.databaseUrl):null;
if(!pgStore)fs.mkdirSync(dataDir,{recursive:true});
let db={};
if(!pgStore&&fs.existsSync(dataFile))db=JSON.parse(fs.readFileSync(dataFile,'utf8'));
const makeId=()=>crypto.randomBytes(24).toString('hex');
const dispatch=pgStore?null:createEngine(db,makeId,config);
const teacherKey=crypto.randomBytes(24).toString('hex');
function save(){
 const temp=dataFile+'.tmp';fs.writeFileSync(temp,JSON.stringify(db,null,2),'utf8');fs.renameSync(temp,dataFile);
}
function addresses(){
 if(config.publicUrl)return [config.publicUrl];
 const list=[];
 for(const entries of Object.values(os.networkInterfaces()))for(const item of entries||[]){
  if(!item.internal&&(item.family==='IPv4'||item.family===4))list.push('http://'+item.address+':'+port);
 }
 return [...new Set(list)];
}
const send=(res,status,data,type='application/json; charset=utf-8')=>{
 res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});
 res.end(type.startsWith('application/json')?JSON.stringify(data):data);
};
function readBody(req){return new Promise((resolve,reject)=>{
 let chunks=[],size=0;
 req.on('data',c=>{size+=c.length;if(size>15*1024*1024){reject(Error('Dữ liệu quá lớn.'));req.destroy();}else chunks.push(c);});
 req.on('end',()=>{try{resolve(chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):{});}catch(e){reject(Error('Dữ liệu không hợp lệ.'));}});
 req.on('error',reject);
});}
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),p=url.pathname;
  if((p==='/'||p==='/vip')&&req.method==='GET'){send(res,200,fs.readFileSync(path.join(dir,'QuizFlow.html')),'text/html; charset=utf-8');return;}
  if(p==='/api/status'){send(res,200,{app:'QuizFlow',online:true});return;}
  if(p.startsWith('/api/')){
   const teacher=p==='/api/workspace'||p==='/api/connection'||p.startsWith('/api/assignments');
   if(teacher&&req.headers['x-teacher-key']!==teacherKey){send(res,403,{error:'Hãy mở trang giáo viên từ liên kết trong cửa sổ máy chủ.'});return;}
   if(p==='/api/connection'&&req.method==='GET'){send(res,200,{addresses:addresses()});return;}
   const body=['POST','PUT','PATCH'].includes(req.method)?await readBody(req):{};
   const result=pgStore?await pgStore.run(state=>createEngine(state,makeId,config)(req.method,p,body)):dispatch(req.method,p,body);
   if(!pgStore)save();send(res,200,result);return;
  }
  send(res,404,{error:'Không tìm thấy trang.'});
 }catch(e){send(res,e.status||400,{error:e.message||'Không thể xử lý yêu cầu.',remainingToday:e.remainingToday,resetAt:e.resetAt});}
});
server.listen(port,'0.0.0.0',()=>{
 console.log('\nQuizFlow đang chạy. Giữ cửa sổ này mở khi học sinh làm bài.\n');
 console.log('Giáo viên: http://127.0.0.1:'+port+'/?teacher='+teacherKey);
 console.log('\nĐịa chỉ cổng học sinh trên mạng cục bộ:');
 for(const address of addresses())console.log('  '+address+'/?portal=student');
 console.log('\nDữ liệu: '+(pgStore?'PostgreSQL':dataFile)+'\n');
});
server.on('error',e=>{console.error('Không khởi động được máy chủ: '+e.message);process.exitCode=1;});
