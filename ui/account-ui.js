// Account screen design preview. No account data is collected by this screen.
function renderAccountPreview(){
 if(!['account','account-register'].includes(screen))return false;
 const register=screen==='account-register';
 $('main').innerHTML=head('Không gian QuizFlow',register?'Tạo tài khoản':'Tài khoản','Xem trước giao diện tài khoản QuizFlow.')+
  '<section class="panel account-preview"><div class="account-preview-icon">'+icon('user')+'</div>'+
  '<div class="account-tabs">'+button('Đăng nhập','nav','user',register?'secondary':'primary','account')+button('Đăng ký','nav','plus',register?'primary':'secondary','account-register')+'</div>'+
  '<h2>'+(register?'Thông tin đăng ký':'Chào mừng trở lại')+'</h2>'+
  (register?'<label class="field">Tên hiển thị<input disabled placeholder="Nhập tên hiển thị"></label>':'')+
  '<label class="field">Email<input disabled placeholder="ban@example.com"></label>'+
  '<label class="field">Mật khẩu<input disabled placeholder="Mật khẩu"></label>'+
  (register?'<label class="field">Xác nhận mật khẩu<input disabled placeholder="Xác nhận mật khẩu"></label>':'')+
  '<button class="btn primary" disabled>'+(register?'Tạo tài khoản':'Đăng nhập')+'</button>'+
  '<p class="hint">Bản xem trước giao diện. Chức năng tài khoản chưa hoạt động.</p></section>';
 return true;
}
