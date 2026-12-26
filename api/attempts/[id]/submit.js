const {studentRequest}=require('../../../student-api.cjs');
module.exports=(req,res)=>studentRequest(req,res,'/api/attempts/'+encodeURIComponent(req.query.id)+'/submit');
