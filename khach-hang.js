// Sổ khách hàng: lưu trên máy của người dùng, mã hóa AES-GCM bằng khóa sinh từ mật khẩu (PBKDF2).
// KHÔNG ghi thông tin khách hàng vào mã nguồn: kho này công khai.
(function(){
if(!window.SDkh)return;
var $=function(id){return document.getElementById(id)},KHO='kh-kho-v1',TOK='kh-phien',VONG=600000,NGAY=864e5;
var bar=$('khBar'),key=null,ds=[];
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fold(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ').trim()}
function b64(b){var s='',a=new Uint8Array(b);for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
function un64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function rnd(n){return crypto.getRandomValues(new Uint8Array(n))}
function ma(){return b64(rnd(9)).replace(/[+/=]/g,'')}

// ---- mã hóa
var coMaHoa=!!(window.crypto&&crypto.subtle);
async function khoaTu(pw,salt,it){
  var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:it},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function dongGoi(k,list,salt,it){
  var iv=rnd(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(JSON.stringify({khach:list})));
  return{app:'npp-khach-hang',v:1,it:it,salt:salt,iv:b64(iv),ct:b64(ct)};
}
async function moGoi(k,g){return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(g.iv)},k,un64(g.ct)))).khach||[]}
function docKho(){try{return JSON.parse(localStorage.getItem(KHO)||'null')}catch(e){return null}}
function ghiKho(g){localStorage.setItem(KHO,JSON.stringify(g))}
function xep(l){return l.sort(function(a,b){return a.ten.localeCompare(b.ten,'vi')})}
// đọc lại kho rồi mới sửa, để hai tab đang mở không ghi đè nhau
async function sua(fn){
  var g=docKho(),l;
  try{l=await moGoi(key,g)}catch(e){await dangXuat(true);throw new Error('Mật khẩu đã đổi ở tab khác. Đăng nhập lại giúp mình.')}
  l=xep(fn(l)||l);
  try{ghiKho(await dongGoi(key,l,g.salt,g.it))}catch(e){throw new Error('Trình duyệt không cho lưu (hết dung lượng hoặc đang ở chế độ ẩn danh).')}
  ds=l;ve();
}

// ---- phiên đăng nhập: khóa không xuất ra được, cất trong IndexedDB
function idb(mode,fn){return new Promise(function(ok,no){
  var o=indexedDB.open('kh-phien',1);o.onupgradeneeded=function(){o.result.createObjectStore('p')};o.onerror=function(){no(o.error)};
  o.onsuccess=function(){var t=o.result.transaction('p',mode),q=fn(t.objectStore('p'));t.oncomplete=function(){o.result.close();ok(q&&q.result)};t.onerror=function(){o.result.close();no(t.error)}};
})}
async function giuPhien(nho){try{var t=ma();sessionStorage.setItem(TOK,t);await idb('readwrite',function(s){return s.put({k:key,t:t,het:nho?Date.now()+30*NGAY:0},'p')})}catch(e){}}
async function moPhien(){
  if(!coMaHoa||!docKho())return;
  try{var p=await idb('readonly',function(s){return s.get('p')});if(!p)return;
    if(p.t===sessionStorage.getItem(TOK)||p.het>Date.now()){ds=xep(await moGoi(p.k,docKho()));key=p.k}
    else await idb('readwrite',function(s){return s.delete('p')});
  }catch(e){key=null;ds=[]}
}
async function dangXuat(imLang){
  key=null;ds=[];try{sessionStorage.removeItem(TOK);await idb('readwrite',function(s){return s.delete('p')})}catch(e){}
  if(!imLang){SDkh.set({ten:'',dc:'',sdt:'',gc:''});dong()}
  ve();
}

// ---- thanh khách hàng trong Soạn đơn
function tim(ten){var f=fold(ten);return f?ds.find(function(k){return fold(k.ten)===f}):null}
function ve(){
  if(!key){bar.innerHTML='<button type="button" class="kh-b" data-a="vao">🔒 Khách hàng đã lưu: '+(docKho()?'đăng nhập':'tạo mật khẩu')+'</button>';return}
  var d=SDkh.get(),k=tim(d.ten),them='<button type="button" class="kh-b kh-l" data-a="moi">＋ Khách mới</button>';
  if(d.ten.trim()&&!k)them='<button type="button" class="kh-b kh-l" data-a="moi">＋ Lưu khách này</button>';
  else if(k&&(d.dc.trim()!==k.dc||d.sdt.trim()!==k.sdt))them='<button type="button" class="kh-b kh-l" data-a="capnhat">＋ Cập nhật khách này</button>';
  bar.innerHTML='<button type="button" class="kh-b" data-a="ds">👥 Chọn khách ('+ds.length+')</button>'+them+'<button type="button" class="kh-x" data-a="ra">Đăng xuất</button>';
}
window.KHbar=ve;
bar.onclick=function(e){var a=e.target.dataset.a;
  if(a==='vao')manVao();else if(a==='ds')manDs();else if(a==='ra')dangXuat();
  else if(a==='moi'){var d=SDkh.get();manSua(d.ten.trim()&&!tim(d.ten)?{ten:d.ten,sdt:d.sdt,dc:d.dc,gc:''}:null,true)}
  else if(a==='capnhat'){var c=SDkh.get(),k=tim(c.ten);manSua({id:k.id,ten:k.ten,sdt:c.sdt.trim()||k.sdt,dc:c.dc.trim()||k.dc,gc:k.gc},true)}};
// ghi chú tự gõ cho đơn này thì giữ; ghi chú của khách chọn trước đó thì thay
function ghiChu(k){var c=SDkh.get().gc.trim(),n=k.gc||'';if(!c||ds.some(function(x){return x.gc&&x.gc===c}))return n;return n&&c.indexOf(n)<0?c+'\n'+n:c}
function chon(k){SDkh.set({ten:k.ten,dc:k.dc,sdt:k.sdt,gc:ghiChu(k)});dong();ve()}

// gợi ý khi gõ tên khách
var ten=$('sdTen'),gy=document.createElement('div');gy.className='sd-dd kh-gy';gy.hidden=true;$('sd').appendChild(gy);
function goiY(){
  if(!key||!ds.length){gy.hidden=true;return}
  var l=loc(ten.value).slice(0,8);if(!l.length||(l.length===1&&l[0].ten===ten.value)){gy.hidden=true;return}
  gy.innerHTML=l.map(function(k){return '<div class="it" data-id="'+esc(k.id)+'"><span><b>'+esc(k.ten)+'</b><br>'+esc(k.dc)+'</span></div>'}).join('');
  var b=ten.getBoundingClientRect();gy.style.left=b.left+'px';gy.style.width=b.width+'px';gy.style.top=(b.bottom+2)+'px';gy.style.maxHeight='260px';gy.hidden=false;
}
function loc(q){var ts=fold(q).split(' ').filter(Boolean);return ds.filter(function(k){var s=fold(k.ten+' '+k.sdt+' '+k.dc);return ts.every(function(t){return s.indexOf(t)>=0})})}
ten.addEventListener('focus',goiY);ten.addEventListener('input',function(){goiY();ve()});ten.addEventListener('blur',function(){gy.hidden=true});
$('sdDc').addEventListener('input',ve);$('sdSdt').addEventListener('input',ve);
$('sd').querySelector('.sd-body').addEventListener('scroll',function(){gy.hidden=true});
gy.addEventListener('mousedown',function(e){e.preventDefault()});
gy.addEventListener('click',function(e){var i=e.target.closest('.it');if(i){gy.hidden=true;ten.blur();chon(ds.find(function(k){return k.id===i.dataset.id}))}});

// ---- cửa sổ
var ov=document.createElement('div');ov.className='kh-ov';ov.hidden=true;document.body.appendChild(ov);
function man(tieude,html){ov.innerHTML='<div class="kh-box" role="dialog" aria-modal="true"><div class="kh-top"><b>'+tieude+'</b><button type="button" class="kh-dong" aria-label="Đóng">✕</button></div><div class="kh-body">'+html+'</div></div>';
  ov.hidden=false;ov.querySelector('.kh-dong').onclick=dong;return ov.querySelector('.kh-body')}
function dong(){ov.hidden=true;ov.innerHTML=''}
function loi(m){var e=ov.querySelector('.kh-loi');if(e){e.textContent=m;e.hidden=!m}}
var LOI='<p class="kh-loi" role="alert" hidden></p>';
function oMk(id,nhan,moi){return '<label class="sd-f">'+nhan+'<input id="'+id+'" type="password" autocomplete="'+(moi?'new':'current')+'-password" required></label>'}
var HIEN='<label class="kh-ck"><input type="checkbox" id="khHien"> Hiện mật khẩu</label>';
function ganHien(b){$('khHien').onchange=function(){var t=this.checked?'text':'password';b.querySelectorAll('input[autocomplete$="-password"]').forEach(function(i){i.type=t})}}
function gui(b,fn){b.querySelector('form').onsubmit=async function(e){e.preventDefault();loi('');var n=b.querySelector('[type=submit]'),c=n.textContent;n.disabled=true;n.textContent='Đang xử lý…';
  try{await fn()}catch(x){loi(x.message||'Có lỗi, thử lại giúp mình.')}n.disabled=false;n.textContent=c}}

function manVao(){
  if(!coMaHoa){man('Khách hàng đã lưu','<p>Trình duyệt này không hỗ trợ mã hóa. Bạn mở trang bằng Chrome hoặc Safari giúp mình.</p>');return}
  var g=docKho(),b;
  if(g){
    b=man('Đăng nhập','<form><input type="text" autocomplete="username" value="khach-hang" hidden>'+oMk('khMk','Mật khẩu')+HIEN+'<label class="kh-ck"><input type="checkbox" id="khNho"> Giữ đăng nhập 30 ngày trên máy này</label>'+LOI+'<button type="submit" class="kh-c">Đăng nhập</button></form><button type="button" class="kh-t" id="khPhuc">Nhập từ file sao lưu</button>');
    gui(b,async function(){var k=await khoaTu($('khMk').value,un64(g.salt),g.it),l;try{l=await moGoi(k,g)}catch(e){throw new Error('Mật khẩu chưa đúng.')}key=k;ds=xep(l);await giuPhien($('khNho').checked);ve();xongVao()});
  }else{
    b=man('Tạo mật khẩu','<p class="kh-gt">Đặt mật khẩu để khóa danh sách khách hàng. Danh sách được mã hóa và chỉ lưu trên máy này.</p><form><input type="text" autocomplete="username" value="khach-hang" hidden>'+oMk('khMk','Mật khẩu (từ 8 ký tự)',1)+oMk('khMk2','Nhập lại mật khẩu',1)+HIEN+'<label class="kh-ck"><input type="checkbox" id="khNho"> Giữ đăng nhập 30 ngày trên máy này</label><p class="kh-cb">Quên mật khẩu thì không ai lấy lại được danh sách, nên bạn ghi nhớ kỹ.</p>'+LOI+'<button type="submit" class="kh-c">Tạo mật khẩu</button></form><button type="button" class="kh-t" id="khPhuc">Đã có file sao lưu từ máy khác</button>');
    gui(b,async function(){await datMk($('khMk').value,$('khMk2').value,[],$('khNho').checked);xongVao()});
  }
  ganHien(b);$('khPhuc').onclick=chonFile;$('khMk').focus();
}
async function datMk(a,b,list,nho){
  if(a.length<8)throw new Error('Mật khẩu cần từ 8 ký tự.');if(a!==b)throw new Error('Hai lần nhập chưa giống nhau.');
  var s=rnd(16),k=await khoaTu(a,s,VONG);
  try{ghiKho(await dongGoi(k,list,b64(s),VONG))}catch(e){throw new Error('Trình duyệt không cho lưu (có thể đang ở chế độ ẩn danh).')}
  key=k;ds=xep(list.slice());await giuPhien(nho);try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}ve();
}
function xongVao(){var d=SDkh.get();if(d.ten.trim())dong();else if(ds.length)manDs();else manSua(null,true)}

function manDs(){
  var b=man('Khách hàng','<button type="button" class="kh-c" id="khMoi">＋ Khách hàng mới</button><input id="khTim" class="kh-tim" type="search" placeholder="Tìm tên, số điện thoại, địa chỉ…" autocomplete="off"><div id="khDs"></div>'+LOI+'<div class="kh-duoi"><button type="button" class="kh-t" id="khLuu">Sao lưu ra file</button><button type="button" class="kh-t" id="khPhuc">Nhập từ file</button><button type="button" class="kh-t" id="khDoi">Đổi mật khẩu</button></div>');
  function l(){var a=loc($('khTim').value);$('khDs').innerHTML=a.length?a.map(function(k){return '<div class="kh-k" data-id="'+esc(k.id)+'"><button type="button" class="kh-chon" data-a="chon"><b>'+esc(k.ten)+'</b>'+(k.sdt?'<span>'+esc(k.sdt)+'</span>':'')+'<span>'+esc(k.dc||'Chưa có địa chỉ')+'</span>'+(k.gc?'<em>'+esc(k.gc)+'</em>':'')+'</button><div><button type="button" class="kh-t" data-a="sua">Sửa</button><button type="button" class="kh-t" data-a="xoa">Xóa</button></div></div>'}).join(''):'<p class="kh-gt">'+(ds.length?'Không tìm thấy khách phù hợp.':'Chưa có khách nào. Bấm “Khách hàng mới” để thêm.')+'</p>'}
  l();$('khTim').oninput=l;$('khMoi').onclick=function(){manSua(null,false)};$('khLuu').onclick=saoLuu;$('khPhuc').onclick=chonFile;$('khDoi').onclick=manDoi;
  $('khDs').onclick=async function(e){var n=e.target.closest('[data-a]');if(!n)return;var id=n.closest('.kh-k').dataset.id,k=ds.find(function(x){return x.id===id});
    if(n.dataset.a==='chon')chon(k);else if(n.dataset.a==='sua')manSua(k,false);
    else if(confirm('Xóa khách “'+k.ten+'” khỏi danh sách?')){try{await sua(function(a){return a.filter(function(x){return x.id!==id})});l()}catch(x){loi(x.message)}}};
}
function manSua(k,vaoDon){
  var cu=k&&k.id;k=k||{ten:'',sdt:'',dc:'',gc:''};
  var b=man(cu?'Sửa khách hàng':'Khách hàng mới','<form><label class="sd-f">Tên khách hàng<input id="kTen" autocomplete="off" required value="'+esc(k.ten)+'" placeholder="Ví dụ: Nhà sách ABC"></label><label class="sd-f">Số điện thoại<input id="kSdt" type="tel" autocomplete="off" value="'+esc(k.sdt)+'"></label><label class="sd-f">Địa chỉ giao hàng<textarea id="kDc" rows="2">'+esc(k.dc)+'</textarea></label><label class="sd-f">Ghi chú giao hàng<textarea id="kGc" rows="2" placeholder="Ví dụ: xuất hóa đơn, giao buổi sáng">'+esc(k.gc)+'</textarea></label>'+LOI+'<button type="submit" class="kh-c">Lưu khách hàng</button></form>'+(vaoDon?'':'<button type="button" class="kh-t" id="khVe">‹ Về danh sách</button>'));
  if(!vaoDon)$('khVe').onclick=manDs;
  gui(b,async function(){
    var g=function(i){return $(i).value.replace(/\s+/g,' ').trim()},n={id:cu||ma(),ten:g('kTen'),sdt:g('kSdt'),dc:g('kDc'),gc:$('kGc').value.trim(),t:Date.now()};
    if(!n.ten)throw new Error('Bạn nhập tên khách hàng giúp mình.');
    var tr=tim(n.ten);if(tr&&tr.id!==n.id)throw new Error('Đã có khách tên này trong danh sách. Bạn thêm chi nhánh hoặc khu vực vào tên để phân biệt.');
    await sua(function(a){a=a.filter(function(x){return x.id!==n.id});a.push(n);return a});
    if(vaoDon)chon(n);else manDs();
  });
  if(!k.ten)$('kTen').focus();
}
function manDoi(){
  var b=man('Đổi mật khẩu','<form><input type="text" autocomplete="username" value="khach-hang" hidden>'+oMk('khCu','Mật khẩu hiện tại')+oMk('khMk','Mật khẩu mới (từ 8 ký tự)',1)+oMk('khMk2','Nhập lại mật khẩu mới',1)+HIEN+LOI+'<button type="submit" class="kh-c">Đổi mật khẩu</button></form><button type="button" class="kh-t" id="khVe">‹ Về danh sách</button>');
  ganHien(b);$('khVe').onclick=manDs;
  gui(b,async function(){var g=docKho(),l;try{l=await moGoi(await khoaTu($('khCu').value,un64(g.salt),g.it),g)}catch(e){throw new Error('Mật khẩu hiện tại chưa đúng.')}await datMk($('khMk').value,$('khMk2').value,l,false);manDs()});
}

// ---- sao lưu / chuyển máy (file vẫn được mã hóa)
function saoLuu(){
  var d=new Date(),n='khach-hang-sao-luu-'+d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)+'.json';
  var u=URL.createObjectURL(new Blob([localStorage.getItem(KHO)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);
}
function chonFile(){var i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async function(){
  var g;try{g=JSON.parse(await i.files[0].text());if(g.app!=='npp-khach-hang'||!g.ct||!(g.it>0&&g.it<=5e6))throw 0}catch(e){loi('File này không phải file sao lưu khách hàng.');return}manNhap(g)};i.click()}
function manNhap(g){
  var b=man('Nhập từ file sao lưu','<p class="kh-gt">Nhập mật khẩu của file này (mật khẩu lúc sao lưu).</p><form><input type="text" autocomplete="username" value="khach-hang" hidden>'+oMk('khMk','Mật khẩu')+HIEN+LOI+'<button type="submit" class="kh-c">Nhập danh sách</button></form>');ganHien(b);$('khMk').focus();
  gui(b,async function(){
    var pw=$('khMk').value,k=await khoaTu(pw,un64(g.salt),g.it),l;try{l=await moGoi(k,g)}catch(e){throw new Error('Mật khẩu chưa đúng với file này.')}
    if(!docKho()){ghiKho(g);key=k;ds=xep(l);await giuPhien(false);ve();manDs();return}
    if(!key)throw new Error('Máy này đã có danh sách. Bạn đăng nhập trước rồi nhập file.');
    await sua(function(a){l.forEach(function(n){var i=a.findIndex(function(x){return x.id===n.id||fold(x.ten)===fold(n.ten)});if(i<0)a.push(n);else if((n.t||0)>(a[i].t||0))a[i]=n});return a});manDs();
  });
}
ve();moPhien().then(ve);
})();
