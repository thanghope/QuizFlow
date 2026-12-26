const fs=require('fs'),path=require('path'),JSZip=require('./deps/node_modules/jszip');
const zip=new JSZip(),root=zip.folder('QuizFlow-source'),work=root.folder('work');
const files=['app.js','portal.js','review.js','billing-ui.js','style.css','shell.html','questions.js','engine.js','billing.js','billing-config.cjs','manage-billing.cjs','server.cjs','build.cjs','package.cjs','source-package.cjs','sample-bank.json','.env.example','VIP-GUIDE.md','README.txt','start.bat'];
for(const name of files)work.file(name,fs.readFileSync(path.join(__dirname,name)));
work.file('deps/package.json',JSON.stringify({private:true,dependencies:{esbuild:'0.28.2',mammoth:'1.13.1','pdfjs-dist':'6.5.438',jszip:'3.10.1'}},null,2));
root.file('README.md','# QuizFlow source\n\nXem `work/VIP-GUIDE.md` để biết cấu trúc và cấu hình. Dùng Node.js 22+ để dựng lại HTML.\n\n```sh\nnpm install --prefix work/deps\nnode work/build.cjs\nnode work/package.cjs\n```\n');
zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}).then(b=>{
 fs.mkdirSync(path.join(__dirname,'../outputs'),{recursive:true});
 fs.writeFileSync(path.join(__dirname,'../outputs/QuizFlow-MaNguon.zip'),b);console.log('Source archive '+b.length+' bytes');
});
