let billingInfo=null,billingLoading=null,deckSaving=false;
const money=n=>new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}).format(n);
const dateVN=s=>s?new Date(s).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
async function loadBilling(){
 if(studentRoute)return;
 if(billingLoading)return billingLoading;
 if(hostedStudio){
  billingLoading=fetch('/api/plan').then(async r=>{
   if(!r.ok)throw Error('Chưa tải được gói.');billingInfo=await r.json();
   if(['overview','vip'].includes(screen))render();
  }).catch(()=>{}).finally(()=>{billingLoading=null;});
  return billingLoading;
 }
 billingLoading=api('/api/workspace','POST',{action:'billing.get'}).then(b=>{
  billingInfo=b;if(!isStudentScreen())nav();
  if($('editor-quota'))$('editor-quota').innerHTML=quotaBanner();
  if(['overview','vip'].includes(screen))render();
 }).catch(e=>toast('Chưa tải được thông tin gói.')).finally(()=>{billingLoading=null;});
 return billingLoading;
}
function quotaLabel(){
 if(!billingInfo)return '';
 return billingInfo.plan==='vip'?'VIP · Không giới hạn':'Free · Còn '+billingInfo.remainingToday+'/5 đề hôm nay';
}
function quotaBanner(){
 if(!billingInfo)return '';
 return '<div class="quota-banner"><div><strong>'+esc(quotaLabel())+'</strong><p class="muted small">'+
 (billingInfo.plan==='vip'?'Hết hạn '+esc(dateVN(billingInfo.vipExpiresAt)):'Làm mới lúc 00:00 ngày mai theo giờ Việt Nam.')+'</p></div>'+button('Xem gói VIP','open-vip','spark','secondary')+'</div>';
}
function renderVip(){
 if(!billingInfo){$('main').innerHTML='<div class="panel empty">Đang tải thông tin gói…</div>';return;}
 const b=billingInfo;
 if(hostedStudio){
  $('main').innerHTML=head('Gói sử dụng','Nạp VIP','Xem quyền lợi và thời hạn gói QuizFlow.')+quotaBanner()+
   '<div class="plan-grid"><section class="panel plan-card"><div class="tag">Gói hiện tại</div><h2>'+(b.plan==='vip'?'QuizFlow VIP':'Miễn phí')+'</h2><p>'+(b.plan==='vip'?'Tạo đề không giới hạn trong thời hạn VIP.':'Tối đa 5 đề mới mỗi ngày khi giao bài lên máy chủ.')+'</p></section>'+
   '<section class="panel plan-card vip-plan"><div class="tag green">VIP</div><h2>QuizFlow VIP</h2><div class="plan-price">'+money(b.price||99000)+'</div><p>30 ngày · Tạo đề không giới hạn</p><div class="actions"><button class="btn primary" disabled>Nạp VIP</button></div><p class="hint">Bản xem trước. Nạp theo từng tài khoản chưa hoạt động.</p></section></div>';
  return;
 }
 $('main').innerHTML=head('Gói sử dụng','Nâng cấp QuizFlow VIP','Xem hạn mức hiện tại và lịch sử đơn hàng của không gian giáo viên.')+
 quotaBanner()+
 '<div class="plan-grid"><section class="panel plan-card"><div class="tag">Free</div><h2>Miễn phí</h2><div class="plan-price">0 ₫</div><p>5 bộ đề mỗi ngày</p><p class="muted small">Hạn mức làm mới lúc 00:00 giờ Việt Nam.</p></section>'+
 '<section class="panel plan-card vip-plan"><div class="tag green">VIP</div><h2>QuizFlow VIP</h2><div class="plan-price">'+money(b.price)+'</div><p>30 ngày · Tạo đề không giới hạn</p><div class="actions">'+(online?button('Tạo đơn mua VIP','buy-vip','spark','primary'):'<p class="hint">Chạy máy chủ để tạo đơn mua VIP.</p>')+'</div></section></div>'+
 '<div class="section-title"><div><h2>Đơn hàng</h2><p>Lịch sử chuyển khoản và trạng thái xác nhận.</p></div></div>'+
 (b.orders.length?'<div class="library-list">'+b.orders.map(o=>'<section class="panel order-card"><div class="order-head"><div><h3>'+esc(o.id)+'</h3><p class="muted small">'+esc(dateVN(o.createdAt))+' · '+money(o.amount)+'</p></div><span class="tag '+(o.status==='paid'?'green':'warn')+'">'+(o.status==='paid'?'Đã thanh toán':'Chờ thanh toán')+'</span></div>'+
 (o.status==='pending'?(o.qrUrl?'<div class="order-payment"><img class="vietqr" src="'+esc(o.qrUrl)+'" alt="Mã VietQR cho đơn '+esc(o.id)+'"><div><p>Chuyển đúng số tiền và nội dung</p><strong>'+esc(o.id)+'</strong></div></div>':'<p class="hint" style="margin-top:9px">Chưa cấu hình tài khoản nhận VietQR trên máy chủ.</p>'):'')+
 (o.status==='pending'&&b.devBilling?'<div class="actions">'+button('Mô phỏng đã thanh toán','confirm-demo','check','secondary',o.id)+'</div>':'')+'</section>').join('')+'</div>':'<div class="panel empty"><h3>Chưa có đơn hàng</h3><p>Đơn mua VIP sẽ xuất hiện ở đây.</p></div>');
}
async function billingAction(action,id){
 try{
  const r=await api('/api/workspace','POST',{action,id});
  billingInfo=r.billing||r;nav();renderVip();return r;
 }catch(e){toast(e.message);return null;}
}
function openVip(){navigate('vip');}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 if(b.dataset.action==='open-vip')openVip();
 if(b.dataset.action==='buy-vip'){
  b.disabled=true;const r=await billingAction('order.create');if(r)toast('Đã tạo đơn chờ thanh toán.');else b.disabled=false;
 }
 if(b.dataset.action==='confirm-demo'){
  openDialog('Mô phỏng thanh toán','<p>Đánh dấu đơn thử nghiệm này đã thanh toán và cộng 30 ngày VIP?</p>','Xác nhận mô phỏng',async()=>{
   closeDialog();const r=await billingAction('order.confirmDemo',b.dataset.id);if(r)toast('Đã cập nhật VIP.');
  });
 }
});
window.addEventListener('popstate',()=>{
 if(studentRoute||!online)return;
 if(location.pathname==='/vip')go('vip');else if(screen==='vip')go('overview');
});
