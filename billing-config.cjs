const fs=require('fs'),path=require('path');
function loadConfig(dir){
 const values={};const file=path.join(dir,'.env');
 if(fs.existsSync(file))for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
  const m=line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
  if(m&&!line.trimStart().startsWith('#'))values[m[1]]=m[2].replace(/^(['"])(.*)\1$/,'$2');
 }
 const env={...values,...process.env},price=Number(env.VIP_PRICE_VND||99000);
 if(!Number.isSafeInteger(price)||price<=0)throw Error('VIP_PRICE_VND phải là số nguyên dương.');
 return {price,bankId:env.VIETQR_BANK_ID||'',accountNo:env.VIETQR_ACCOUNT_NO||'',accountName:env.VIETQR_ACCOUNT_NAME||'',
  ownerEmail:env.QUIZFLOW_OWNER_EMAIL||'',devBilling:env.QUIZFLOW_DEV_BILLING==='1',
  databaseUrl:env.DATABASE_URL||'',publicUrl:(env.QUIZFLOW_PUBLIC_URL||'').replace(/\/+$/,'')};
}
module.exports=loadConfig;
