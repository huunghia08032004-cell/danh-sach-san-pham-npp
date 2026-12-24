(function(){
// SP: [mã, tên, nhóm, ĐVT, QC bán, đóng thùng, giá niêm yết, KM (CK theo file NPP), tồn NPP, ảnh]
var SHOW_KM=false;try{SHOW_KM=localStorage.getItem('showKM')==='1'}catch(e){}
if(window.KM_MODE==='off')SHOW_KM=!!window.KM_CARDS;
window.SHOW_KM=SHOW_KM;window.KMS=SP.map(function(p){return p[7]});
if(SHOW_KM)document.body.classList.remove('nokm');else SP.forEach(function(p){p[7]=''});
var $=function(id){return document.getElementById(id)};
function vn(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fold(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d')}
function kmBadge(k){return !k?'':(/%$/.test(k)?'−'+k:k.charAt(0).toUpperCase()+k.slice(1))}
function kmText(k){return !k?'':(/%$/.test(k)?'KM: giảm '+k:'KM: '+k)}
function kmVal(k){var m;if(!k)return 0;if(m=/^(\d+(?:[.,]\d+)?)\s*%$/.exec(k))return parseFloat(m[1].replace(',','.'));if(m=/mua\s*(\d+)\s*tặng\s*(\d+)/i.exec(k))return m[2]/(+m[1]+ +m[2])*100;return 0}
function step(p){return typeof p[4]==='number'&&p[4]>0?p[4]:1}

// Mã NS…/ENS… là hàng Nusign: gõ "nusign" sẽ ra
function brand(c){return /^E?NS\d/i.test(c)?' nusign':''}
var items=SP.map(function(p,i){return {p:p,i:i,key:fold(p[0]+' '+p[1]+brand(p[0]))}});
var cart={};try{cart=JSON.parse(localStorage.getItem('npp_cart')||'{}')||{}}catch(e){cart={}}
function save(){try{localStorage.setItem('npp_cart',JSON.stringify(cart))}catch(e){}}

// nhóm
var groups={};items.forEach(function(it){(groups[it.p[2]]=groups[it.p[2]]||[]).push(it)});
// Nhóm bút lên đầu (theo thứ tự này), các nhóm còn lại xếp A-Z
var FIRST=['Bút bi','Bút Gel thường','Ruột bút / Mực','Bút highlight','Bút dạ dầu','Bút bảng','Bút chì','Bút chì kim / Ruột chì','Bút chì màu','Bút sáp màu','Bút máy','Bút xóa (băng / nước)','Màu marker'];
function rank(g){var i=FIRST.indexOf(G[g]);return i<0?999:i}
var gids=Object.keys(groups).map(Number).sort(function(a,b){return rank(a)-rank(b)||G[a].localeCompare(G[b],'vi')});
var sel=$('grp');gids.forEach(function(g){var o=document.createElement('option');o.value=g;o.textContent=G[g]+' ('+groups[g].length+')';sel.appendChild(o)});

function qtyOf(c){return window.SD?window.SD.qty(c):(cart[c]||0)}
function card(it){
  var p=it.p,q=qtyOf(p[0]),img=p[9]!=null;
  var st=p[8]==null?'<span class="st no">Tồn kho: hỏi lại</span>':(p[8]>0?'<span class="st">Còn '+vn(p[8])+' '+(p[3]==='PCS'?'cái':esc(p[3].toLowerCase()))+'</span>':'<span class="st no">Tạm hết hàng</span>');
  var qc=[];if(p[3])qc.push('ĐVT: '+esc(p[3]));if(p[4])qc.push('QC bán: '+esc(p[4]));if(p[5])qc.push('Thùng: '+esc(p[5]));
  return '<article class="p" data-i="'+it.i+'">'+
    '<div class="pi">'+(img?'<img loading="lazy" src="img/t/'+p[9]+'.jpg" alt="'+esc(p[0])+'">':'<div class="no">Chưa có ảnh</div>')+
      (p[7]?'<span class="bd">'+esc(kmBadge(p[7]))+'</span>':'')+(p[10]&&p[10].length?'<button type="button" class="hopb" data-hop="1">📦 Xem hộp</button>':'')+'</div>'+
    '<div class="pb"><div class="code">'+esc(p[0])+'</div><div class="nm">'+esc(p[1])+'</div>'+
      '<div class="qc">'+qc.join(' · ')+'</div>'+
      '<div class="pr"><small>Giá niêm yết</small>'+vn(p[6])+'đ</div>'+
      (p[7]?'<div class="km">'+esc(kmText(p[7]))+'</div>':'')+st+
      '<div class="add">'+(q?'<div class="qty"><button type="button" data-a="-">−</button><input inputmode="numeric" value="'+q+'" data-a="set"><button type="button" data-a="+">+</button></div>':'<button type="button" data-a="+">＋ Thêm vào đơn</button>')+'</div>'+
    '</div></article>';
}

var visible=[];
function render(){
  var q=fold($('q').value.trim()),g=sel.value,fk=$('fkm').checked,fs=$('fst').checked,terms=q.split(/\s+/).filter(Boolean);
  var html='',n=0;visible=[];
  var byKM=$('srt')&&$('srt').value==='km'&&window.SHOW_KM;
  var flat=[];
  gids.forEach(function(gid){
    if(g!==''&&String(gid)!==g)return;
    var list=groups[gid].filter(function(it){
      if(fk&&!it.p[7])return false; if(fs&&!(it.p[8]>0))return false;
      for(var k=0;k<terms.length;k++)if(it.key.indexOf(terms[k])<0)return false; return true});
    if(!list.length)return;
    if(byKM){flat=flat.concat(list);return}
    n+=list.length; list.forEach(function(it){visible.push(it.i)});
    html+='<section><h2>'+esc(G[gid])+' <small>'+list.length+' mã</small></h2><div class="grid">'+list.map(card).join('')+'</div></section>';
  });
  if(byKM&&flat.length){
    flat.sort(function(a,b){return kmVal(b.p[7])-kmVal(a.p[7])||a.i-b.i});
    n=flat.length;flat.forEach(function(it){visible.push(it.i)});
    html='<section><h2>Khuyến mãi cao → thấp <small>'+flat.length+' mã</small></h2><div class="grid">'+flat.map(card).join('')+'</div></section>';
  }
  var act=[];if(g!=='')act.push('nhóm “'+G[+g]+'”');if(fk)act.push('“Có KM”');if(fs)act.push('“Còn hàng”');
  $('list').innerHTML=html||'<p class="empty">Không tìm thấy sản phẩm phù hợp'+(act.length?' (đang lọc '+act.join(', ')+')':'')+'. '+(act.length?'<button type="button" class="clr" id="clrF">Bỏ lọc, tìm trong tất cả</button>':'Nhắn Nghĩa để được hỗ trợ.')+'</p>';
  var cb=$('clrF');if(cb)cb.onclick=function(){sel.value='';$('fkm').checked=false;$('fst').checked=false;render()};
  $('cnt').textContent=n+' / '+SP.length+' sản phẩm';
}

if($('srt'))$('srt').addEventListener('change',render);
function cartUI(){
  var codes=Object.keys(cart),t=0;
  codes.forEach(function(c){var it=byCode[c];if(it)t+=it.p[6]*cart[c]});
  $('cart').hidden=!codes.length;$('cartN').textContent=codes.length;$('cartT').textContent=vn(t)+'đ';
  return t;
}
var byCode={};items.forEach(function(it){byCode[it.p[0]]=it});
Object.keys(cart).forEach(function(c){if(!byCode[c]||!(cart[c]>0))delete cart[c]});

function setQty(i,v){
  var p=items[i].p;v=Math.max(0,Math.round(v)||0);
  if(window.SD)window.SD.set(p[0],v);else{if(v)cart[p[0]]=v;else delete cart[p[0]];save()}
  var el=document.querySelector('.p[data-i="'+i+'"]');if(el)el.outerHTML=card(items[i]);cartUI();
}
$('list').addEventListener('click',function(e){
  var b=e.target.closest('button[data-a]'),art=e.target.closest('.p');if(!art)return;var i=+art.dataset.i,p=items[i].p;
  if(b){var q=qtyOf(p[0]),s=step(p);setQty(i,b.dataset.a==='+'?q+s:q-s);return}
  if(e.target.closest('[data-hop]')){openLb(i,1);return}
  if(e.target.closest('.pi'))openLb(i);
});
$('list').addEventListener('change',function(e){if(e.target.dataset.a==='set'){var i=+e.target.closest('.p').dataset.i;setQty(i,parseInt(e.target.value,10))}});

/* Xem ảnh: lướt trái/phải sang sản phẩm khác trong danh sách đang hiển thị */
var lbPos=0,lbSub=0,lb=$('lb'),box=$('lbImg');
function stockTxt(p){return p[8]==null?'<span class="st no">Tồn kho: hỏi lại</span>':(p[8]>0?'<span class="st">Còn '+vn(p[8])+' '+(p[3]==='PCS'?'cái':esc(p[3].toLowerCase()))+'</span>':'<span class="st no">Tạm hết hàng</span>')}
function showLb(){
  Z.s=1;Z.x=0;Z.y=0;mode='';
  var it=items[visible[lbPos]],p=it.p;
  var ex=p[10]||[],imgs=[p[9]].concat(ex);if(lbSub>=imgs.length)lbSub=0;var cur=imgs[lbSub];
  box.innerHTML=(cur!=null?'<img src="img/h/'+cur+'.jpg" alt="'+esc(p[0])+'">':'<div class="no">Chưa có ảnh</div>')+(p[7]&&lbSub===0?'<span class="bd">'+esc(kmBadge(p[7]))+'</span>':'')+
    (ex.length?'<div class="lb-tabs">'+imgs.map(function(s,k){return '<button type="button" data-sub="'+k+'"'+(k===lbSub?' class="on"':'')+'>'+(k===0?'Sản phẩm':'📦 Hộp')+'</button>'}).join('')+'</div>':'');
  ex.forEach(function(s){(new Image()).src='img/h/'+s+'.jpg'});
  var qc=[];if(p[3])qc.push('ĐVT: '+esc(p[3]));if(p[4])qc.push('QC bán: '+esc(p[4]));if(p[5])qc.push('Thùng: '+esc(p[5]));
  $('lbInfo').innerHTML='<div class="code">'+esc(p[0])+'</div><div class="nm">'+esc(p[1])+'</div><div class="qc">'+qc.join(' · ')+'</div>'+
    '<div class="row2"><div class="pr"><small>Giá niêm yết</small>'+vn(p[6])+'đ</div>'+(p[7]?'<div class="km">'+esc(kmText(p[7]))+'</div>':'')+'</div>'+stockTxt(p);
  $('lbN').textContent=(lbPos+1)+' / '+visible.length;
  $('lbPrev').disabled=lbPos<=0;$('lbNext').disabled=lbPos>=visible.length-1;
  [visible[lbPos-1],visible[lbPos+1]].forEach(function(j){if(j!=null&&items[j].p[9]!=null)(new Image()).src='img/h/'+items[j].p[9]+'.jpg'});
}
function openLb(i,sub){lbSub=sub||0;lbPos=Math.max(0,visible.indexOf(i));showLb();lb.hidden=false;document.body.style.overflow='hidden';try{history.pushState({lb:1},'')}catch(e){}}
function closeLb(fromPop){if(lb.hidden)return;zReset();lb.hidden=true;document.body.style.overflow='';
  var el=document.querySelector('.p[data-i="'+visible[lbPos]+'"]');if(el)el.scrollIntoView({block:'center'});
  if(!fromPop){try{if(history.state&&history.state.lb)history.back()}catch(e){}}}
function go(d){var n=lbPos+d;if(n<0||n>=visible.length){box.style.transform='';return}
  box.style.transform='translateX('+(d>0?-40:40)+'px)';box.style.opacity='0';
  setTimeout(function(){lbPos=n;lbSub=0;showLb();box.classList.add('drag');box.style.transform='translateX('+(d>0?40:-40)+'px)';
    requestAnimationFrame(function(){requestAnimationFrame(function(){box.classList.remove('drag');box.style.transform='';box.style.opacity='1'})})},150)}
box.addEventListener('click',function(e){var b=e.target.closest('[data-sub]');if(!b)return;e.stopPropagation();lbSub=+b.dataset.sub;showLb()});
$('lbPrev').onclick=function(e){e.stopPropagation();go(-1)};
$('lbNext').onclick=function(e){e.stopPropagation();go(1)};
$('lbX').onclick=function(){closeLb()};
window.addEventListener('popstate',function(){closeLb(true)});
document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);else if(e.key==='Escape')closeLb()});
/* Zoom ảnh bằng 2 ngón (pinch), kéo để di chuyển khi đã phóng, chạm đúp để phóng/thu */
var Z={s:1,x:0,y:0},sx=0,sy=0,dx=0,drag=false,mode='',p0=null,last=0,lastX=0,lastY=0;
function zImg(){return box.querySelector('img')}
function zApply(anim){var im=zImg();if(!im)return;im.style.transition=anim?'transform .2s ease':'none';im.style.transformOrigin='50% 50%';im.style.transform=Z.s===1&&!Z.x&&!Z.y?'':'translate('+Z.x+'px,'+Z.y+'px) scale('+Z.s+')'}
function zClamp(){var w=box.clientWidth,h=box.clientHeight,mx=w*(Z.s-1)/2,my=h*(Z.s-1)/2;Z.x=Math.max(-mx,Math.min(mx,Z.x));Z.y=Math.max(-my,Math.min(my,Z.y));if(Z.s<=1){Z.x=0;Z.y=0}}
function zReset(){Z.s=1;Z.x=0;Z.y=0;zApply(false)}
function zSet(s,cx,cy,anim){ /* phóng quanh điểm (cx,cy) tính theo tâm khung ảnh */
  s=Math.max(1,Math.min(5,s));var k=s/Z.s;Z.x=cx-(cx-Z.x)*k;Z.y=cy-(cy-Z.y)*k;Z.s=s;zClamp();zApply(anim)}
function dist2(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
function ctr(t){var r=box.getBoundingClientRect();return{x:(t[0].clientX+t[1].clientX)/2-r.left-r.width/2,y:(t[0].clientY+t[1].clientY)/2-r.top-r.height/2}}
lb.addEventListener('touchstart',function(e){
  var t=e.touches;
  if(t.length===2){mode='pinch';drag=false;box.classList.remove('drag');var c=ctr(t);p0={d:dist2(t),s:Z.s,cx:c.x,cy:c.y,x:Z.x,y:Z.y};return}
  if(t.length===1){var q=t[0];sx=lastX=q.clientX;sy=lastY=q.clientY;dx=0;
    if(Z.s>1&&e.target.closest('#lbImg')){mode='pan';zImg()&&(zImg().style.transition='none')}
    else{mode='swipe';drag=true;box.classList.add('drag')}}
},{passive:true});
lb.addEventListener('touchmove',function(e){
  var t=e.touches;
  if(mode==='pinch'&&t.length===2&&p0){var c=ctr(t),s=Math.max(1,Math.min(5,p0.s*dist2(t)/p0.d)),k=s/p0.s;
    Z.s=s;Z.x=p0.cx-(p0.cx-p0.x)*k+(c.x-p0.cx);Z.y=p0.cy-(p0.cy-p0.y)*k+(c.y-p0.cy);zClamp();zApply(false);e.preventDefault();return}
  if(t.length!==1)return;var q=t[0];
  if(mode==='pan'){Z.x+=q.clientX-lastX;Z.y+=q.clientY-lastY;lastX=q.clientX;lastY=q.clientY;zClamp();zApply(false);e.preventDefault();return}
  if(mode==='swipe'&&drag){dx=q.clientX-sx;if(Math.abs(dx)>Math.abs(q.clientY-sy))box.style.transform='translateX('+dx+'px)'}
},{passive:false});
lb.addEventListener('touchend',function(e){
  if(mode==='pinch'){if(e.touches.length<2){mode=e.touches.length===1&&Z.s>1?'pan':'';if(mode==='pan'){lastX=e.touches[0].clientX;lastY=e.touches[0].clientY}if(Z.s<1.05)zReset();else zApply(false)}return}
  if(mode==='pan'){mode='';return}
  if(mode==='swipe'&&drag){drag=false;box.classList.remove('drag');
    if(Math.abs(dx)<8){ /* chạm */
      var now=Date.now();if(now-last<320&&e.target.closest&&e.target.closest('#lbImg')){var r=box.getBoundingClientRect();
        if(Z.s>1)zSet(1,0,0,true);else zSet(2.5,sx-r.left-r.width/2,sy-r.top-r.height/2,true);last=0;box.style.transform='';mode='';return}
      last=now;box.style.transform=''}
    else if(dx<-50)go(1);else if(dx>50)go(-1);else box.style.transform='';
    mode=''}
});
lb.addEventListener('touchcancel',function(){drag=false;mode='';box.classList.remove('drag');box.style.transform=''});
/* máy tính: Ctrl+lăn chuột hoặc lăn chuột trên ảnh để phóng, nhấp đúp để phóng/thu */
box.addEventListener('wheel',function(e){e.preventDefault();var r=box.getBoundingClientRect();zSet(Z.s*(e.deltaY<0?1.2:1/1.2),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,false)},{passive:false});
box.addEventListener('dblclick',function(e){var r=box.getBoundingClientRect();if(Z.s>1)zSet(1,0,0,true);else zSet(2.5,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,true)});

function sheet(){
  var codes=Object.keys(cart),h='',t=0;
  codes.forEach(function(c){var p=byCode[c].p,v=cart[c];t+=p[6]*v;
    h+='<div class="ln"><div><b>'+esc(c)+'</b> × '+v+'<div class="s">'+esc(p[1])+(p[7]?' · '+esc(kmText(p[7])):'')+'</div></div><div class="r">'+vn(p[6]*v)+'đ<div class="s">'+vn(p[6])+'đ/'+(p[3]==='PCS'?'cái':esc(p[3]))+'</div></div></div>'});
  $('sheetBody').innerHTML=(h||'<p class="empty">Chưa có sản phẩm.</p>')+'<div class="tot"><span>Tạm tính</span><span>'+vn(t)+'đ</span></div>';
}
$('cartOpen').onclick=function(){sheet();$('sheet').hidden=false};
$('sheetX').onclick=function(){$('sheet').hidden=true};
$('sheet').addEventListener('click',function(e){if(e.target===this)this.hidden=true});
$('clear').onclick=function(){if(!Object.keys(cart).length)return;cart={};save();$('sheet').hidden=true;cartUI();render()};
$('copy').onclick=function(){
  var lines=['ĐƠN ĐẶT HÀNG VPP DELI'],t=0;
  Object.keys(cart).forEach(function(c,k){var p=byCode[c].p,v=cart[c];t+=p[6]*v;lines.push((k+1)+'. '+c+' – '+p[1]+' | SL: '+v+' | '+vn(p[6])+'đ'+(p[7]?' | '+kmText(p[7]):''))});
  lines.push('Tạm tính (giá niêm yết): '+vn(t)+'đ');
  var s=lines.join('\n'),btn=this;
  function done(){btn.textContent='Đã sao chép ✓';setTimeout(function(){btn.textContent='Sao chép đơn'},1800)}
  if(navigator.clipboard)navigator.clipboard.writeText(s).then(done,function(){prompt('Sao chép nội dung đơn:',s)});else prompt('Sao chép nội dung đơn:',s);
};

var tm;$('q').addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(render,150)});
sel.onchange=render;$('fkm').onchange=render;$('fst').onchange=render;$('q').addEventListener('search',render);
function resetF(){sel.value='';$('fkm').checked=false;$('fst').checked=false}
resetF();window.addEventListener('pageshow',function(e){if(e.persisted){resetF();render()}});
render();cartUI();
window.SDrefresh=function(){var els=document.querySelectorAll('.p[data-i]');for(var k=0;k<els.length;k++){var i=+els[k].dataset.i;if(items[i])els[k].outerHTML=card(items[i])}};
if(window.SD)window.SDrefresh();
})();
