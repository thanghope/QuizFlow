const {studentRequest}=require('../../student-api.cjs');
module.exports=(req,res)=>{
 if(req.method!=='DELETE'){res.status(405).json({error:'Chỉ hỗ trợ DELETE.'});return;}
 return studentRequest(req,res,'/api/assignments/'+encodeURIComponent(String(req.query.code||'')));
};
