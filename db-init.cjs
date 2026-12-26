const {Pool}=require('pg'),loadConfig=require('./billing-config.cjs');
const config=loadConfig(__dirname);
if(!config.databaseUrl){console.error('Thiếu DATABASE_URL.');process.exit(1);}
const pool=new Pool({connectionString:config.databaseUrl,max:1});
(async()=>{
 try{
  await pool.query('CREATE TABLE IF NOT EXISTS quizflow_state (id smallint PRIMARY KEY CHECK (id = 1), payload jsonb NOT NULL)');
  await pool.query("INSERT INTO quizflow_state (id, payload) VALUES (1, '{}'::jsonb) ON CONFLICT (id) DO NOTHING");
  console.log('Đã khởi tạo bảng QuizFlow.');
 }finally{await pool.end();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
