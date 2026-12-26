const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
const root=__dirname,ui=path.join(root,'ui'),deps=path.join(root,'node_modules');
const read=p=>fs.readFileSync(p,'utf8'),safe=s=>s.replace(/<\/script/gi,'<\\/script');
const pdf=esbuild.buildSync({
 stdin:{contents:"import * as pdf from 'pdfjs-dist/build/pdf.mjs'; window.pdfjsLib=pdf;",resolveDir:root,sourcefile:'pdf-entry.js'},
 bundle:true,platform:'browser',format:'iife',minify:true,write:false,logLevel:'silent'
}).outputFiles[0].text;
const mammoth=read(path.join(deps,'mammoth','mammoth.browser.min.js'));
const worker=fs.readFileSync(path.join(deps,'pdfjs-dist','build','pdf.worker.min.mjs')).toString('base64');
const bank=JSON.parse(read(path.join(ui,'sample-bank.json')));
let app=read(path.join(ui,'app.js'));
for(const [slot,file] of [['BILLING_UI_SLOT','billing-ui.js'],['REVIEW_SLOT','review.js'],['PORTAL_SLOT','portal.js'],['TOOLS_SLOT','workspace-tools.js'],['ACCOUNT_UI_SLOT','account-ui.js']])
 app=app.replace('// '+slot,()=>read(path.join(ui,file)));
let html=read(path.join(ui,'shell.html'));
const replacements={
 '/* CSS_SLOT */':read(path.join(ui,'style.css')),
 '/* LIBS_SLOT */':safe(mammoth+'\n'+pdf+'\nwindow.PDF_WORKER_B64="'+worker+'";'),
 '/* DATA_SLOT */':'window.SAMPLE_BANK='+JSON.stringify(bank).replace(/</g,'\\u003c')+';',
 '/* QUESTIONS_SLOT */':safe(read(path.join(root,'questions.js'))),
 '/* BILLING_SLOT */':safe(read(path.join(root,'billing.js'))),
 '/* ENGINE_SLOT */':safe(read(path.join(root,'engine.js'))),
 '/* APP_SLOT */':safe(app)
};
for(const [slot,value] of Object.entries(replacements))html=html.replace(slot,()=>value);
const notices=[];
for(const pkg of ['mammoth','pdfjs-dist','@xmldom/xmldom','argparse','base64-js','dingbat-to-unicode','jszip','lop','underscore','xmlbuilder','pako','lie','immediate','readable-stream','safe-buffer','string_decoder','core-util-is','inherits','isarray','process-nextick-args','util-deprecate','setimmediate','option','duck']){
 const dir=path.join(deps,pkg);
 if(!fs.existsSync(dir))continue;
 for(const f of fs.readdirSync(dir).filter(n=>/^(license|licence|notice)(\.|$)/i.test(n)))
  if(fs.statSync(path.join(dir,f)).isFile())notices.push(pkg+' / '+f+'\n'+read(path.join(dir,f)));
}
html=html.replace('</body>',()=>'<script type="text/plain" id="third-party-notices">'+safe(notices.join('\n\n'))+'</script>\n</body>');
fs.mkdirSync(path.join(root,'public'),{recursive:true});
fs.writeFileSync(path.join(root,'public','index.html'),html);
fs.writeFileSync(path.join(root,'QuizFlow.html'),html);
console.log('Đã dựng giao diện QuizFlow.');
