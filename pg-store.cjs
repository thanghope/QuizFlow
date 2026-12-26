const {Pool}=require('pg');
function createStore(connectionString){
 if(!connectionString)throw Error('Thiếu DATABASE_URL.');
 const pool=new Pool({connectionString,max:3});
 return {
  async run(operation){
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    const result=await client.query('SELECT payload FROM quizflow_state WHERE id = 1 FOR UPDATE');
    if(!result.rows.length)throw Error('Chưa khởi tạo database. Chạy npm run db:init.');
    const state=result.rows[0].payload;
    const value=await operation(state);
    await client.query('UPDATE quizflow_state SET payload = $1::jsonb WHERE id = 1',[JSON.stringify(state)]);
    await client.query('COMMIT');return value;
   }catch(e){await client.query('ROLLBACK');throw e;}
   finally{client.release();}
  },
  close:()=>pool.end()
 };
}
module.exports={createStore};
