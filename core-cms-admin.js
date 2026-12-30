/* Core CMS admin extension — settings (logo/address/phone) + checkout payment methods.
   Loaded after the site admin script; wraps renderTabs/render. No third-party CMS. */
(function(){
'use strict';
if(typeof CFG==='undefined'||typeof render!=='function')return;
var MODE=CFG.mode||'order';
try{var _t=load('cms_type',null);if(_t)CFG.type=_t}catch(e){}
window.CMS_CFG={slug:CFG.slug,type:CFG.type,mode:MODE,biz:CFG.biz,delivery:CFG.delivery};
var origTabs=renderTabs,origRender=render;
function cmsFeatures(){
 if(window.CoreCMSModules)return CoreCMSModules.resolveFeatures(CFG.type||MODE,load('features',{})||{});
 return{type:MODE,state:{checkout:true},on:['checkout']};
}
renderTabs=function(){origTabs();
 var nav=document.getElementById('tabs');if(!nav)return;
 var feats=cmsFeatures();
 /* admin tab of an OFF module disappears (matched by tab label) */
 if(window.CoreCMSModules){
  var offTabs={};
  CoreCMSModules.MODULES.forEach(function(m){
   if(m.adminTab&&!feats.state[m.id])offTabs[m.adminTab.toLowerCase()]=1});
  [].slice.call(nav.querySelectorAll('button')).forEach(function(b){
   var label=b.textContent.replace(/[^\p{L}\p{N} ]/gu,'').trim().toLowerCase();
   if(offTabs[label])b.style.display='none'});
 }
 if(feats.state.checkout){
  var b=document.createElement('button');b.textContent='💳 Checkout';
  if(tab==='checkout')b.className='on';
  b.onclick=function(){tab='checkout';renderTabs();render()};nav.appendChild(b);}
 if(window.CoreCMSModules){
  var f=document.createElement('button');f.textContent='🧩 Features';
  if(tab==='features')f.className='on';
  f.onclick=function(){tab='features';renderTabs();render()};nav.appendChild(f);}
};
function payCfg(){var s=CoreCMS.settings();return s}
function field(id,label,val,ph){return '<label>'+label+'</label><input id="'+id+'" value="'+esc(val||'')+'" placeholder="'+(ph||'')+'">'}
render=function(){
 if(tab==='checkout'){renderCheckout();return}
 if(tab==='features'){renderFeatures();return}
 origRender();
 if(tab==='set')renderSettingsExtra();
};
function renderFeatures(){
 var v=document.getElementById('view'),R=CoreCMSModules,feats=cmsFeatures();
 var h='<div class="card"><h3>🧩 Features — কোন system চালু থাকবে</h3>'
  +'<p><small>সব system build করা আছে; website-এর requirement অনুযায়ী যেগুলো লাগবে ON, বাকিগুলো OFF থাকবে। OFF module-এর admin tab ও website section দেখাবে না।</small></p>'
  +'<label>Website type preset</label><select id="cmsPreset">'
  +Object.keys(R.PRESETS).map(function(t){
    return '<option value="'+t+'"'+(feats.type===t?' selected':'')+'>'+t+' ('+R.PRESETS[t].length+' features)</option>'}).join('')
  +'</select><button class="btn2" onclick="cmsApplyPreset()" style="margin-left:8px">Preset apply</button>'
  +'<p><small>এখন চালু: <b>'+feats.on.length+' / '+R.MODULES.length+'</b> features · type: '+esc(feats.type)+'</small></p></div>';
 R.GROUPS.forEach(function(g){
  var mods=R.MODULES.filter(function(m){return m.group===g.id});
  h+='<div class="card"><h3>'+esc(g.labelBn)+' · '+esc(g.label)+'</h3>'
   +mods.map(function(m){
     return '<div class="item"><div><b>'+esc(m.labelBn)+'</b> <small>'+esc(m.label)+'</small>'
      +'<br><small>'+esc(m.desc)+(m.requires.length?' · লাগবে: '+m.requires.join(', '):'')+'</small></div>'
      +'<label style="font-size:14px"><input type="checkbox" id="feat_'+m.id+'" '+(feats.state[m.id]?'checked':'')
      +' style="width:auto"> '+(feats.state[m.id]?'ON':'OFF')+'</label></div>'}).join('')
   +'</div>';
 });
 h+='<button class="btn" onclick="cmsSaveFeatures()" style="margin:6px 0 16px">Save features</button>';
 v.innerHTML=h;
}
window.cmsApplyPreset=function(){
 var t=document.getElementById('cmsPreset').value;
 if(!confirm(t+' preset apply করলে feature ON/OFF preset অনুযায়ী হয়ে যাবে। চলবে?'))return;
 var on=CoreCMSModules.PRESETS[t],over={};
 CoreCMSModules.MODULES.forEach(function(m){over[m.id]=on.indexOf(m.id)>=0});
 save('features',over);save('cms_type',t);CFG.type=t;
 alert('Preset applied: '+t);renderTabs();render();
};
window.cmsSaveFeatures=function(){
 var over={};
 CoreCMSModules.MODULES.forEach(function(m){
  var el=document.getElementById('feat_'+m.id);over[m.id]=!!(el&&el.checked)});
 var resolved=CoreCMSModules.resolveFeatures(CFG.type||MODE,over);
 save('features',resolved.state);
 alert('Features saved — চালু '+resolved.on.length+'টা');renderTabs();render();
};
function renderSettingsExtra(){
 var v=document.getElementById('view'),s=payCfg();
 var d=document.createElement('div');d.className='card';
 d.innerHTML='<h3>🏪 Core CMS — Logo / Address / Phone</h3>'
  +(s.logo?'<img src="'+esc(s.logo)+'" style="height:56px;border-radius:10px;background:#fff;padding:4px;margin-bottom:8px">':'')
  +field('cmsLogo','Logo URL',s.logo,'https://…/logo.png')
  +'<label>অথবা logo upload</label><input type="file" accept="image/*" id="cmsLogoFile">'
  +field('cmsAddress','Address (ঠিকানা)',s.address,'Shop address, area, city')
  +field('cmsPhone','Phone (সব জায়গায় দেখাবে)',s.phone,'01XXXXXXXXX')
  +field('cmsEmail','Email',s.email,'shop@example.com')
  +'<button class="btn" onclick="cmsSaveSettings()">Save Core CMS settings</button>'
  +'<p><small>Logo, ঠিকানা আর phone website-এর সব জায়গায় (header/footer/WhatsApp/call button) নিজে নিজে বদলে যাবে।</small></p>';
 v.appendChild(d);
 var f=document.getElementById('cmsLogoFile');
 if(f)f.onchange=function(){var file=f.files[0];if(!file)return;
  if(file.size>400*1024){alert('Logo 400KB-এর মধ্যে রাখুন');return}
  var r=new FileReader();r.onload=function(){document.getElementById('cmsLogo').value=r.result};r.readAsDataURL(file)};
}
window.cmsSaveSettings=function(){
 var s=payCfg();
 s.logo=document.getElementById('cmsLogo').value.trim();
 s.address=document.getElementById('cmsAddress').value.trim();
 s.phone=document.getElementById('cmsPhone').value.trim();
 s.email=document.getElementById('cmsEmail').value.trim();
 var wa=document.getElementById('swa');if(wa)s.wa=wa.value.replace(/\D/g,'');
 var biz=document.getElementById('sbiz');if(biz)s.biz=biz.value;
 settings=s;save('settings',settings);alert('Saved — website-এ apply হবে');render();
};
function methodCard(m,s){
 var c=s.pay[m.id]||{};
 var h='<div class="card"><label style="font-size:15px;color:#eee"><input type="checkbox" id="pay_'+m.id+'_on" '+(c.on?'checked':'')+' style="width:auto"> <b>'+esc(m.labelBn)+'</b> <small>'+esc(m.label)+'</small></label>';
 if(m.kind==='manual'){
  h+=field('pay_'+m.id+'_number',m.brand+' '+m.acct+' number (customer এই নম্বরে Send Money করবে)',c.number,'01XXXXXXXXX')
   +field('pay_'+m.id+'_name','Account name (ঐচ্ছিক)',c.name,'');
  h+='<p><small>Checkout-এ উপরে মোট টাকা + এই নম্বর দেখাবে। Customer sender number + Transaction ID দিলে তবেই order place হবে; order আসবে “payment_pending_verification” অবস্থায় — যাচাই করে confirm করবেন।</small></p>';
 }
 if(m.kind==='merchant'){
  h+=field('pay_'+m.id+'_number',m.brand+' merchant number',c.number,'01XXXXXXXXX')
   +field('pay_'+m.id+'_merchant','Merchant ID',c.merchant_id,'')
   +field('pay_'+m.id+'_key','Gateway key (server deploy-এর পর live হবে)',c.gateway_key,'');
  h+='<p><small>⚠️ Merchant gateway live হতে merchant account + server deploy লাগবে। ততদিন checkout-এ সৎভাবে “gateway setup প্রয়োজন” দেখাবে — ভুয়া success নয়।</small></p>';
 }
 if(m.id==='card'){
  h+=field('pay_card_gateway','Card gateway (SSLCommerz / aamarPay / Stripe…)',c.gateway,'')
   +field('pay_card_key','Gateway store/key ID',c.gateway_key,'');
  h+='<p><small>⚠️ Card payment-এ gateway account লাগে (সাধারণত setup/transaction fee থাকে)। Server deploy ছাড়া live হবে না।</small></p>';
 }
 if(m.kind==='cod')h+='<p><small>পণ্য পেয়ে টাকা — বাংলাদেশে সবচেয়ে বেশি ব্যবহৃত মাধ্যম।</small></p>';
 return h+'</div>';
}
function renderCheckout(){
 var v=document.getElementById('view'),s=payCfg();
 var note={order:'Ordering site — checkout-এ সব enabled মাধ্যম prominent দেখাবে।',
  booking:'Booking site — pay-at-visit প্রধান, advance payment ঐচ্ছিক secondary option হিসেবে দেখাবে।',
  donation:'NGO site — donation মাধ্যম (bKash/Nagad) প্রধান।',
  inquiry:'Inquiry-first site — checkout UI website-এ দেখাবে না, মাধ্যম শুধু admin-এ ready থাকবে।'}[MODE]||'';
 var pending=(typeof orders!=='undefined'?orders:[]).filter(function(o){return o.payment_status==='payment_pending_verification'});
 var h='<div class="card"><h3>💳 Checkout / Payment Methods</h3><p><small>'+note+' কোন মাধ্যম চালু থাকবে তা এখান থেকে enable/disable করুন।</small></p></div>';
 h+=CoreCMS.METHODS.map(function(m){return methodCard(m,s)}).join('');
 h+='<button class="btn" onclick="cmsSaveCheckout()" style="margin:6px 0 16px">Save checkout settings</button>';
 h+='<div class="card"><h3>🔎 Manual payment verification ('+pending.length+')</h3>'
  +(pending.length?pending.map(function(o){var i=orders.indexOf(o);
    return '<div class="item"><div><b>'+esc(o.payment_method||'')+'</b> · '+CoreCMS.money(o.amount||0)
     +'<br><small>Sender: '+esc(o.sender_phone||'')+' · TrxID: <b>'+esc(o.txn_id||'')+'</b> · '+esc(o.time||'')+'</small></div>'
     +'<span class="row"><button class="btn2" onclick="cmsVerify('+i+',true)">✅ Verified</button>'
     +'<button class="btn2 danger" onclick="cmsVerify('+i+',false)">Reject</button></span></div>'}).join('')
   :'<p><small>যাচাই বাকি কোনো manual payment নেই।</small></p>')+'</div>';
 v.innerHTML=h;
}
window.cmsSaveCheckout=function(){
 var s=payCfg();
 CoreCMS.METHODS.forEach(function(m){
  var on=document.getElementById('pay_'+m.id+'_on');s.pay[m.id].on=!!(on&&on.checked);
  var num=document.getElementById('pay_'+m.id+'_number');if(num)s.pay[m.id].number=num.value.trim();
  var nm=document.getElementById('pay_'+m.id+'_name');if(nm)s.pay[m.id].name=nm.value.trim();
  var mid=document.getElementById('pay_'+m.id+'_merchant');if(mid)s.pay[m.id].merchant_id=mid.value.trim();
  var key=document.getElementById('pay_'+m.id+'_key');if(key)s.pay[m.id].gateway_key=key.value.trim();
 });
 var gw=document.getElementById('pay_card_gateway');if(gw)s.pay.card.gateway=gw.value.trim();
 settings=s;save('settings',settings);alert('Checkout settings saved');render();
};
window.cmsVerify=function(i,ok){
 orders[i].payment_status=ok?'verified':'rejected';
 orders[i].status=ok?'confirmed':'cancelled';
 save('orders',orders);render();
};
if(sessionStorage.getItem(K+'auth')){renderTabs();render()}
})();
