const fs=require('fs'),path=require('path');
const JSZip=require('./deps/node_modules/jszip');
const dir=path.join(__dirname,'pack','QuizFlow');
fs.mkdirSync(dir,{recursive:true});
for(const name of ['server.cjs','engine.js','questions.js','billing.js','billing-config.cjs','manage-billing.cjs','.env.example','VIP-GUIDE.md','README.txt','start.bat'])fs.copyFileSync(path.join(__dirname,name),path.join(dir,name));
fs.copyFileSync(path.join(__dirname,'../outputs/QuizFlow.html'),path.join(dir,'QuizFlow.html'));
(async()=>{
 const zip=new JSZip(),folder=zip.folder('QuizFlow');
 for(const name of fs.readdirSync(dir))if(fs.statSync(path.join(dir,name)).isFile())folder.file(name,fs.readFileSync(path.join(dir,name)));
 const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'});
 fs.writeFileSync(path.join(__dirname,'../outputs/QuizFlow-MayChu.zip'),bytes);
 console.log('Packaged '+bytes.length+' bytes');
})();
