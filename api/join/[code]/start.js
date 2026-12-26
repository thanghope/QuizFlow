const {studentRequest}=require('../../../student-api.cjs');
module.exports=(req,res)=>studentRequest(req,res,'/api/join/'+encodeURIComponent(req.query.code)+'/start');
