(function(){
var $=function(id){return document.getElementById(id)};
function vn(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fold(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d')}
var byCode={};SP.forEach(function(p){if(!byCode[p[0]])byCode[p[0]]=p});
var IDX=SP.map(function(p){return{p:p,k:fold(p[0]+' '+p[1]+(/^E?NS\d/i.test(p[0])?' nusign':''))}});
var NOKM=window.KM_MODE==='off',SHOWKM=!!window.SHOW_KM&&!NOKM,KMS=window.KMS||[],kmOf={};
SP.forEach(function(p,i){if(!(p[0] in kmOf))kmOf[p[0]]=String(KMS[i]||'').replace('%','').trim()});
function guessUnit(p){
  var n=fold(p[1]),g=fold(G[p[2]]),m;
  if(m=/\/\s*(tui|vi|hop|bo|set)\b/.exec(n)||/\((tui|vi|hop)\s*\d/.exec(n)){return {tui:'túi',vi:'vỉ',hop:'hộp',bo:'bộ',set:'bộ'}[m[1]]}
  if(/^bo\b/.test(n))return 'bộ';
  if(/vot cau long/.test(n))return /\/\s*bo|\+ cau/.test(n)?'bộ':'cây';
  if(/^(vo|tap)\b/.test(n)||/^so\b/.test(n)||/vo \/ tap|so lo xo/.test(g))return 'cuốn';
  if(/\d+\s*mau/.test(n)&&/but chi mau|mau marker|but sap|mau da|mau nuoc|do choi|but chi$/.test(g+' '+n)&&!/^bo\b/.test(n))return 'hộp';
  if(/dat nan/.test(n))return /hop|\d+\s*mau/.test(n)?'hộp':'cái';
  if(g==='pin')return 'vỉ';
  if(/^ghim\b/.test(n))return 'hộp';
  if(/^kep (buom|giay)/.test(n))return 'hộp';
  if(/^ho nuoc/.test(n))return 'lọ';
  if(/^(but|ruot but)\b/.test(n)||g==='thuoc ke')return 'cây';
  if(/^(bang dinh|bang keo)\b/.test(n))return 'cuộn';
  if(/^giay in/.test(n))return 'ram';
  var d={'Tệp':'tệp','Set':'bộ','Hộp':'hộp','Vỉ':'vỉ'};return d[p[3]]||'cái';
}
function unitOf(r){return r.u!=null&&r.u!==''?r.u:(byCode[r.c]?guessUnit(byCode[r.c]):'')}
var KHM=!!window.KH_MODE; // sổ khách hàng (khach-hang.js), chỉ bật ở trang chính
var KEY='soan-don-v1',rows=[],kh={ten:'',dc:'',gc:''};
try{var sv=JSON.parse(localStorage.getItem(KEY)||'null');if(sv){rows=sv.rows||[];kh=sv.kh||kh}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify({rows:rows,kh:kh}))}catch(e){}}
function newRow(){return{c:'',n:'',sl:1,km:'',g:0,u:''}}
function kmInfo(r){if(NOKM)return{pct:0,txt:'',gift:0};var s=String(r.km==null?'':r.km).trim(),m;
  if(!s||s==='0')return{pct:0,txt:'',gift:0};
  if(m=/^(\d+(?:[.,]\d+)?)\s*%?$/.exec(s))return{pct:Math.min(parseFloat(m[1].replace(',','.')),100),txt:'-'+m[1]+'%',gift:0};
  var g=0;if(m=/mua\s*(\d+)\s*t[aặ]ng\s*(\d+)/i.exec(s)){var a=+m[1],b=+m[2];if(a>0)g=Math.floor((+r.sl||0)/a)*b}
  return{pct:0,txt:s,gift:g}}
if(!rows.length)rows=[newRow()];

// ---- giao diện
var btn=document.createElement('button');btn.type='button';btn.id='sdOpen';btn.className='sd-open';btn.textContent='📝 Soạn đơn';
(document.querySelector('.hd .wrap')||document.querySelector('.bar .row')).appendChild(btn);
var tg=document.createElement('button');tg.type='button';tg.className='sd-open sd-km';tg.textContent='Khuyến mãi: '+(SHOWKM?'BẬT':'TẮT');
tg.onclick=function(){try{localStorage.setItem('showKM',SHOWKM?'0':'1')}catch(e){}location.reload()};
if(window.KM_MODE!=='off')document.querySelector('.hd .wrap').appendChild(tg);
var ov=document.createElement('div');ov.id='sd';ov.className='sd';ov.hidden=true;
ov.innerHTML='<div class="sd-box"><div class="sd-top"><b>Soạn đơn hàng</b><button type="button" id="sdX" aria-label="Đóng">✕</button></div>'+
'<div class="sd-body">'+(KHM?'<div id="khBar" class="kh-bar"></div>':'')+'<label class="sd-f">Tên khách hàng<input id="sdTen" autocomplete="off" placeholder="Nhập tên khách hàng"></label>'+
'<label class="sd-f">Địa chỉ<input id="sdDc" autocomplete="off" placeholder="Nhập địa chỉ"></label>'+
(KHM?'<label class="sd-f">Số điện thoại (nếu có)<input id="sdSdt" type="tel" autocomplete="off" placeholder="Nhập số điện thoại"></label>':'')+
'<div class="sd-tw"><table class="sd-t"><thead><tr><th>STT</th><th>Mã hàng</th><th>SL</th><th>KM %</th><th>Giá</th><th>Thành tiền</th><th></th></tr></thead><tbody id="sdRows"></tbody></table></div>'+
'<button type="button" id="sdAdd" class="sd-add">＋ Thêm dòng</button>'+
'<div class="sd-tot">Tổng cộng: <b id="sdTot">0đ</b></div>'+
'<label class="sd-f">Ghi chú (nếu có)<textarea id="sdGc" rows="3" placeholder="Ví dụ: giao trước 10h, xuất hóa đơn…"></textarea></label></div>'+
'<div class="sd-act"><button type="button" id="sdClr" class="ghost">Xóa hết</button><button type="button" id="sdDl">⬇ Tải ảnh đơn</button></div></div>'+
'<div id="sdDd" class="sd-dd" hidden></div>';
if(NOKM)ov.className+=' sd-nk';
document.body.appendChild(ov);
var tb=$('sdRows'),dd=$('sdDd'),ddRow=-1;

function skHtml(r){var p=byCode[r.c];if(!p)return '';var t=+p[8]||0,sl=+r.sl||0;
  if(t<=0)return '<span class="sk0">Tồn kho: 0 (hết hàng)</span>';
  return '<span class="'+(sl>t?'skw':'sk1')+'">Tồn kho: '+vn(t)+(sl>t?' · đặt vượt tồn':'')+'</span>'}
function setSk(i){var e=tb.children[i]&&tb.children[i].querySelector('.sk');if(e)e.innerHTML=skHtml(rows[i])}
function thanh(r){return Math.round((+r.sl||0)*(+r.g||0)*(1-kmInfo(r).pct/100))}
function total(){var t=0;rows.forEach(function(r){t+=thanh(r)});return t}
function upd(i){var r=rows[i],tr=tb.children[i];if(tr)tr.querySelector('.tt').textContent=r.c||r.g?vn(thanh(r)):'';$('sdTot').textContent=vn(total())+'đ';save()}
function build(){
  tb.innerHTML=rows.map(function(r,i){return '<tr data-i="'+i+'"><td class="stt">'+(i+1)+'</td>'+
  '<td class="cd"><input class="c" value="'+esc(r.c)+'" placeholder="Mã…" autocomplete="off" autocapitalize="characters"><div class="nm">'+esc(r.n)+'</div><div class="sk">'+skHtml(r)+'</div></td>'+
  '<td data-l="SL"><input class="sl" type="number" inputmode="numeric" min="0" value="'+esc(r.sl)+'"><input class="u" value="'+esc(unitOf(r))+'" placeholder="cái" autocomplete="off" aria-label="Đơn vị"></td>'+
  '<td data-l="KM %"><input class="km" type="text" value="'+esc(r.km||'')+'" placeholder="% hoặc mua 4 tặng 1" autocomplete="off"></td>'+
  '<td data-l="Giá"><input class="g" type="number" inputmode="numeric" min="0" value="'+(r.g||'')+'"></td>'+
  '<td class="tt r" data-l="Thành tiền">'+(r.c||r.g?vn(thanh(r)):'')+'</td>'+
  '<td class="rmc"><button type="button" class="rm" aria-label="Xóa dòng">✕</button></td></tr>'}).join('');
  $('sdTot').textContent=vn(total())+'đ';
}
function openDd(i,inp){
  ddRow=i;var q=fold(inp.value.trim()),ts=q.split(/\s+/).filter(Boolean),out=[];
  for(var k=0;k<IDX.length&&out.length<40;k++){var ok=true;for(var t=0;t<ts.length;t++)if(IDX[k].k.indexOf(ts[t])<0){ok=false;break}if(ok)out.push(IDX[k].p)}
  if(!out.length){dd.innerHTML='<div class="none">Không thấy mã phù hợp</div>'}
  else dd.innerHTML=out.map(function(p){return '<div class="it" data-c="'+esc(p[0])+'"><b>'+esc(p[0])+'</b> <span>'+esc(p[1])+'</span><i>'+vn(p[6])+'đ<br><em class="'+((+p[8]||0)>0?'t1':'t0')+'">'+((+p[8]||0)>0?'Tồn '+vn(p[8]):'Hết hàng')+'</em></i></div>'}).join('');
  var b=inp.getBoundingClientRect(),W=window.innerWidth,w=Math.min(Math.max(b.width,300),W-16),l=Math.min(Math.max(8,b.left),W-w-8);
  var below=window.innerHeight-b.bottom,h=Math.min(280,Math.max(below,b.top)-10);
  dd.style.left=l+'px';dd.style.width=w+'px';dd.style.maxHeight=h+'px';
  if(below>=160||below>=b.top){dd.style.top=(b.bottom+2)+'px';dd.style.bottom='auto'}else{dd.style.bottom=(window.innerHeight-b.top+2)+'px';dd.style.top='auto'}
  dd.hidden=false;
}
function closeDd(){dd.hidden=true;ddRow=-1}
function gOf(p){var v=NOKM?kmOf[p[0]]:'';return /^\d+(\.\d+)?$/.test(v||'')?Math.round(p[6]*(1-v/100)):p[6]}
function fillRow(r,p){r.c=p[0];r.n=p[1];r.g=gOf(p);r.u=guessUnit(p);r.km=SHOWKM?kmOf[p[0]]||'':''}
window.SD={
  qty:function(c){var t=0;rows.forEach(function(r){if(r.c===c)t+=(+r.sl||0)});return t},
  set:function(c,v){var p=byCode[c];if(!p)return;var r=null,k;
    for(k=0;k<rows.length;k++)if(rows[k].c===c){r=rows[k];break}
    if(v>0){
      if(!r){var last=rows[rows.length-1];if(last&&!last.c&&!last.g&&!last.n)r=last;else{r=newRow();rows.push(r)}fillRow(r,p)}
      r.sl=v;
    }else{rows=rows.filter(function(x){return x.c!==c});if(!rows.length)rows=[newRow()]}
    save();if(!ov.hidden)build();
    if(window.SDrefresh)window.SDrefresh()}
};
function pick(c){
  var p=byCode[c];if(!p||ddRow<0)return;var r=rows[ddRow];
  r.c=p[0];r.n=p[1];r.g=gOf(p);r.u=guessUnit(p);r.km=SHOWKM?kmOf[p[0]]||'':'';if(!r.sl)r.sl=1;
  var i=ddRow;closeDd();build();
  var sl=tb.children[i].querySelector('.sl');sl.focus();sl.select();save();
}
tb.addEventListener('focusin',function(e){if(e.target.classList.contains('c')){e.target.select();openDd(+e.target.closest('tr').dataset.i,e.target)}else closeDd()});
tb.addEventListener('input',function(e){
  var t=e.target,i=+t.closest('tr').dataset.i,r=rows[i];
  if(t.classList.contains('c')){r.c=t.value.trim().toUpperCase();var p=byCode[r.c];if(p){r.n=p[1];r.g=gOf(p);r.u=guessUnit(p);r.km=SHOWKM?kmOf[p[0]]||'':'';tb.children[i].querySelector('.g').value=r.g;tb.children[i].querySelector('.u').value=r.u;tb.children[i].querySelector('.km').value=r.km||'';tb.children[i].querySelector('.nm').textContent=r.n}else{r.n='';tb.children[i].querySelector('.nm').textContent=''}setSk(i);openDd(i,t)}
  else if(t.classList.contains('sl')){r.sl=t.value===''?0:+t.value;setSk(i)}
  else if(t.classList.contains('u'))r.u=t.value.trim();
  else if(t.classList.contains('km'))r.km=t.value;
  else if(t.classList.contains('g'))r.g=t.value===''?0:+t.value;
  upd(i);
});
tb.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.classList.contains('c')){var f=dd.querySelector('.it');if(f&&!dd.hidden){e.preventDefault();pick(f.dataset.c)}}});
tb.addEventListener('click',function(e){if(e.target.classList.contains('rm')){var i=+e.target.closest('tr').dataset.i;rows.splice(i,1);if(!rows.length)rows.push(newRow());build();save()}});
dd.addEventListener('mousedown',function(e){e.preventDefault()});
dd.addEventListener('click',function(e){var it=e.target.closest('.it');if(it)pick(it.dataset.c)});
document.addEventListener('mousedown',function(e){if(!dd.hidden&&!dd.contains(e.target)&&!(e.target.classList&&e.target.classList.contains('c')))closeDd()});
ov.querySelector('.sd-tw').addEventListener('scroll',closeDd);ov.querySelector('.sd-body').addEventListener('scroll',closeDd);
$('sdAdd').onclick=function(){rows.push(newRow());build();save();var c=tb.lastChild.querySelector('.c');c.focus()};
$('sdTen').oninput=function(){kh.ten=this.value;save()};$('sdDc').oninput=function(){kh.dc=this.value;save()};$('sdGc').oninput=function(){kh.gc=this.value;save()};
function showKh(){$('sdTen').value=kh.ten||'';$('sdDc').value=kh.dc||'';$('sdGc').value=kh.gc||'';if(KHM)$('sdSdt').value=kh.sdt||''}
if(KHM){$('sdSdt').oninput=function(){kh.sdt=this.value;save()};
window.SDkh={get:function(){return{ten:kh.ten||'',dc:kh.dc||'',sdt:kh.sdt||'',gc:kh.gc||''}},set:function(o){for(var k in o)kh[k]=o[k];showKh();save()}}}
$('sdClr').onclick=function(){if(!confirm('Xóa toàn bộ đơn đang soạn?'))return;rows=[newRow()];kh={ten:'',dc:'',gc:''};showKh();build();save();if(window.SDrefresh)window.SDrefresh();if(window.KHbar)window.KHbar()};
btn.onclick=function(){showKh();if(window.KHbar)window.KHbar();build();ov.hidden=false;document.body.style.overflow='hidden'};
$('sdX').onclick=function(){closeDd();ov.hidden=true;document.body.style.overflow='';if(window.SDrefresh)window.SDrefresh()};

// ---- vẽ ảnh đơn
function fit(ctx,s,w){if(ctx.measureText(s).width<=w)return s;while(s.length>1&&ctx.measureText(s+'…').width>w)s=s.slice(0,-1);return s+'…'}
function wrap(ctx,s,w,max){var ws=String(s).split(/\s+/),ls=[],cur='';ws.forEach(function(x){var t=cur?cur+' '+x:x;if(ctx.measureText(t).width>w&&cur){ls.push(cur);cur=x}else cur=t});if(cur)ls.push(cur);if(ls.length>max){ls=ls.slice(0,max);ls[max-1]=fit(ctx,ls[max-1]+'…',w)}return ls}
function draw(){
  var data=rows.filter(function(r){return r.c||r.g||r.n});
  var W=1080,F='"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',pad=36,RH=84;
  var cols=!NOKM?[{h:'STT',w:90,a:'c'},{h:'Mã hàng',w:470,a:'l'},{h:'Khuyến mãi',w:270,a:'c'},{h:'Số lượng',w:224,a:'c'}]:[{h:'STT',w:90,a:'c'},{h:'Mã hàng',w:730,a:'l'},{h:'Số lượng',w:224,a:'c'}];
  var K=NOKM?-1:2,Q=cols.length-1;
  var addrLines,cv=document.createElement('canvas'),ctx=cv.getContext('2d');
  ctx.font='28px '+F;addrLines=kh.dc?wrap(ctx,kh.dc,W-2*pad-150,3):[];
  ctx.font='26px '+F;var noteLines=[];String(kh.gc||'').split(/\n/).forEach(function(l){if(l.trim())noteLines=noteLines.concat(wrap(ctx,l.trim(),W-2*pad-20,4))});noteLines=noteLines.slice(0,12);
  var sdt=KHM?String(kh.sdt||'').trim():'';
  var top=150+90+addrLines.length*36+30+(sdt?46:0),H=top+56+data.length*RH+70+(noteLines.length?60+noteLines.length*36:0);
  cv.width=W;cv.height=H;ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#d61e28';ctx.fillRect(0,0,W,120);
  ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.font='bold 48px '+F;ctx.textAlign='left';ctx.fillText('ĐƠN HÀNG',pad,50);
  var d=new Date(),ds=('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear();
  ctx.font='26px '+F;ctx.fillText('Văn phòng phẩm Deli',pad,92);ctx.textAlign='right';ctx.fillText('Ngày '+ds,W-pad,50);
  ctx.textAlign='left';ctx.fillStyle='#1d1d22';var y=170;
  ctx.font='bold 30px '+F;ctx.fillText('Khách hàng:',pad,y);ctx.font='30px '+F;ctx.fillText(fit(ctx,kh.ten||'………………',W-2*pad-190),pad+190,y);
  if(sdt){y+=46;ctx.font='bold 28px '+F;ctx.fillText('Điện thoại:',pad,y);ctx.font='28px '+F;ctx.fillText(fit(ctx,sdt,W-2*pad-190),pad+190,y)}
  y+=48;ctx.font='bold 28px '+F;ctx.fillText('Địa chỉ:',pad,y);ctx.font='28px '+F;
  if(addrLines.length)addrLines.forEach(function(l,i){ctx.fillText(l,pad+150,y+i*36)});else ctx.fillText('………………',pad+150,y);
  y=top;var x0=pad,tw=W-2*pad,sc=tw/cols.reduce(function(s,c){return s+c.w},0),xs=[],x=x0;
  cols.forEach(function(c){c.W=c.w*sc;xs.push(x);x+=c.W});
  function cell(i,txt,yc){var a=cols[i].a;ctx.textAlign=a==='c'?'center':a==='r'?'right':'left';ctx.fillText(txt,a==='c'?xs[i]+cols[i].W/2:a==='r'?xs[i]+cols[i].W-12:xs[i]+12,yc)}
  ctx.fillStyle='#d61e28';ctx.fillRect(x0,y,tw,56);ctx.fillStyle='#fff';ctx.font='bold 26px '+F;
  cols.forEach(function(c,i){cell(i,c.h,y+28)});y+=56;
  data.forEach(function(r,i){
    ctx.fillStyle=i%2?'#f6f7fa':'#fff';ctx.fillRect(x0,y,tw,RH);
    ctx.fillStyle='#1d1d22';ctx.font='26px '+F;cell(0,String(i+1),y+RH/2);
    ctx.font='bold 28px '+F;ctx.textAlign='left';ctx.fillText(fit(ctx,r.c||'',cols[1].W-20),xs[1]+12,y+28);
    ctx.font='21px '+F;ctx.fillStyle='#6b6b76';var nl=wrap(ctx,r.n||'',cols[1].W-20,1);ctx.fillText(nl[0]||'',xs[1]+12,y+60);
    ctx.fillStyle='#1d1d22';
    var ki=kmInfo(r);
    if(!NOKM){ctx.font='bold 26px '+F;ctx.fillStyle='#d61e28';var kl=wrap(ctx,ki.txt,cols[K].W-16,2);
    kl.forEach(function(l,q){cell(K,l,y+RH/2+(q-(kl.length-1)/2)*30)})}
    ctx.fillStyle='#1d1d22';ctx.font='bold 30px '+F;
    if(ki.gift){cell(Q,(r.sl||0)+' '+unitOf(r),y+RH/2-16);ctx.font='bold 24px '+F;ctx.fillStyle='#d61e28';cell(Q,'+ tặng '+ki.gift+' '+unitOf(r),y+RH/2+18)}
    else cell(Q,(r.sl||0)+' '+unitOf(r),y+RH/2);
    ctx.fillStyle='#e6e7ec';ctx.fillRect(x0,y+RH-1,tw,1);y+=RH;
  });
  if(noteLines.length){y+=30;ctx.textAlign='left';ctx.fillStyle='#1d1d22';ctx.font='bold 28px '+F;ctx.fillText('Ghi chú:',x0,y+14);ctx.font='26px '+F;noteLines.forEach(function(l,q){ctx.fillText(l,x0+10,y+54+q*36)});y+=30+noteLines.length*36}
  y+=34;ctx.fillStyle='#6b6b76';ctx.font='22px '+F;ctx.textAlign='center';ctx.fillText('Cảm ơn quý khách',W/2,y);
  return cv;
}
$('sdDl').onclick=function(){
  if(!rows.some(function(r){return r.c||r.g})){alert('Chưa có mặt hàng nào trong đơn.');return}
  var cv=draw(),nm=fold(kh.ten||'don-hang').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'don-hang';
  var d=new Date(),ds=d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2);
  cv.toBlob(function(b){
    var u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='don-'+nm+'-'+ds+'.png';document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(u)},4000);
  },'image/png');
};
if(window.SDrefresh)window.SDrefresh();
})();
