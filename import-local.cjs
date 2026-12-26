const fs=require('fs'),path=require('path'),loadConfig=require('./billing-config.cjs'),{createStore}=require('./pg-store.cjs');
const config=loadConfig(__dirname),source=path.resolve(process.argv[2]||path.join(__dirname,'data','quizflow.json'));
if(!fs.existsSync(source)){console.error('Không tìm thấy tệp JSON nguồn.');process.exit(1);}
const input=JSON.parse(fs.readFileSync(source,'utf8'));
const store=createStore(config.databaseUrl);
(async()=>{
 try{
  await store.run(state=>{
   if(Object.keys(state).length)throw Error('Database đã có dữ liệu. Không ghi đè.');
   Object.assign(state,input);
  });
  console.log('Đã chuyển dữ liệu JSON sang PostgreSQL.');
 }finally{await store.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
