const fs=require('fs');
const path=require('path');
const esbuild=require('./deps/node_modules/esbuild');
const here=__dirname;
const read=p=>fs.readFileSync(p,'utf8');
const bank=JSON.parse(read(path.join(here,'sample-bank.json')));
if(!Array.isArray(bank)||bank.length!==40)throw Error('Ngân hàng mẫu không hợp lệ');
const pdf=esbuild.buildSync({
  stdin:{contents:"import * as pdf from './deps/node_modules/pdfjs-dist/build/pdf.mjs'; window.pdfjsLib=pdf;",resolveDir:here,sourcefile:'pdf-entry.js'},
  bundle:true,platform:'browser',format:'iife',minify:true,write:false,
  logLevel:'silent'
}).outputFiles[0].text;
const mammoth=read(path.join(here,'deps/node_modules/mammoth/mammoth.browser.min.js'));
const worker=fs.readFileSync(path.join(here,'deps/node_modules/pdfjs-dist/build/pdf.worker.min.mjs')).toString('base64');
const safe=s=>s.replace(/<\/script/gi,'<\\/script');
const data='window.SAMPLE_BANK='+JSON.stringify(bank).replace(/</g,'\\u003c')+';';
const libs=mammoth+'\n'+pdf+'\nwindow.PDF_WORKER_B64="'+worker+'";';
let html=read(path.join(here,'shell.html'));
html=html.replace('/* CSS_SLOT */',()=>read(path.join(here,'style.css')));
html=html.replace('/* LIBS_SLOT */',()=>safe(libs));
html=html.replace('/* DATA_SLOT */',()=>data);
html=html.replace('/* QUESTIONS_SLOT */',()=>safe(read(path.join(here,'questions.js'))));
html=html.replace('/* BILLING_SLOT */',()=>safe(read(path.join(here,'billing.js'))));
html=html.replace('/* ENGINE_SLOT */',()=>safe(read(path.join(here,'engine.js'))));
html=html.replace('/* APP_SLOT */',()=>safe(read(path.join(here,'app.js'))
 .replace('// BILLING_UI_SLOT',()=>read(path.join(here,'billing-ui.js')))
 .replace('// BILLING_UI_SLOT',()=>read(path.join(here,'billing-ui.js')))
 .replace('// REVIEW_SLOT',()=>read(path.join(here,'review.js')))
 .replace('// PORTAL_SLOT',()=>read(path.join(here,'portal.js')))));
html=html.replace('</head>','<!-- Includes Mammoth.js (BSD-2-Clause) and PDF.js (Apache-2.0). -->\n</head>');
const packages=['mammoth','pdfjs-dist','@xmldom/xmldom','argparse','base64-js','dingbat-to-unicode','jszip','lop','underscore','xmlbuilder','pako','lie','immediate','readable-stream','safe-buffer','string_decoder','core-util-is','inherits','isarray','process-nextick-args','util-deprecate','setimmediate','option','duck'];
const notices=[];
for(const pkg of packages){
 const dir=path.join(here,'deps/node_modules',pkg);
 if(!fs.existsSync(dir))continue;
 for(const name of fs.readdirSync(dir).filter(n=>/^(license|licence|notice)(\.|$)/i.test(n))){
  if(fs.statSync(path.join(dir,name)).isFile())notices.push(pkg+' / '+name+'\n'+read(path.join(dir,name)));
 }
}
html=html.replace('</body>','<script type="text/plain" id="third-party-notices">'+safe(notices.join('\n\n'))+'</script>\n</body>');
const out=path.join(here,'../outputs/QuizFlow.html');
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,html,'utf8');
console.log('Created '+out+' ('+Buffer.byteLength(html)+' bytes), '+bank.length+' sample questions');
