(function(){
var $=function(s,r){return[].slice.call((r||document).querySelectorAll(s))},f=$('form')[0],steps=$('.step'),dots=$('.dots i'),at=0,E=f.elements,H=window.HOME||{state:'none'},MAX=3;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
// The home on top, or a kind word when it is gone
(function(){var b=$('#home')[0],askHome=E.home.closest('label');
if(H.state==='open'){askHome.hidden=true;var a=el('div','hm');
if(H.photo){var i=el('img');i.src=H.photo;i.alt='';a.append(i)}
var t=el('span');if(H.rent){var r=el('b','',H.rent+' ');r.append(el('small','','a month'));t.append(r)}
t.append(el('span','ad',H.address));if(H.facts)t.append(el('span','',H.facts));if(H.office)t.append(el('span','',H.office));a.append(t);b.append(a);b.hidden=false}
else if(H.state==='unknown'){askHome.hidden=true}
else if(H.state==='gone'){var p=el('p','','We are sorry, this home is no longer available. Tell us about another home you like, or '),l=el('a','','see what is available now');l.href='/?pt=res-rent';p.append(l,'.');b.append(p);b.hidden=false}})();
// The next 10 days, in Toronto time. Today only while there is still time to arrange it.
(function(){var z={timeZone:'America/Toronto'},now=new Date(),hour=+now.toLocaleString('en-CA',{timeZone:z.timeZone,hour:'numeric',hour12:false}),today=now.toLocaleDateString('en-CA',z),p=today.split('-').map(Number),box=$('.days')[0];
for(var i=hour<14?0:1,n=0;n<10;i++,n++){var d=new Date(Date.UTC(p[0],p[1]-1,p[2]+i,12)),v=d.toISOString().slice(0,10),l=el('label'),c=el('input');c.type='checkbox';c.name='days';c.value=v;
var s=el('span','',i===0?'Today':i===1?'Tomorrow':d.toLocaleDateString('en-CA',{weekday:'short',timeZone:'UTC'}).replace('.',''));s.append(el('small','',d.toLocaleDateString('en-CA',{month:'short',day:'numeric',timeZone:'UTC'}).replace('.','')));l.append(c,s);box.append(l)}
E.move.min=today})();
// Phone's own Back button goes one question back
function show(n,quiet){at=n;steps.forEach(function(s,i){s.hidden=i!==n});dots.forEach(function(d,i){d.classList.toggle('on',i<=n)});$('.dots')[0].hidden=n>3;if(!quiet){scrollTo(0,0);$('h2',steps[n])[0].focus({preventScroll:true})}}
function go(n){history.pushState({n:n},'');show(n)}
addEventListener('popstate',function(e){if(at===4)return;show((e.state&&e.state.n)||0)});
function val(n){return $('[name='+n+']:checked',f).map(function(x){return x.value})}
function err(n,t){var e=$('#e-'+n)[0],i=$('#g-'+n)[0]?$('#g-'+n+' input')[0]:E[n];e.textContent=t||'';e.hidden=!t;if(!$('#g-'+n)[0])i.setAttribute('aria-invalid',!!t);return t?i:null}
function stop(list){var b=list.filter(Boolean);if(b.length){b[0].focus({preventScroll:true});b[0].closest('fieldset,label.f').scrollIntoView({block:'center'});}return b.length>0}
function income(n){var d=E['income'+n].value.replace(/[^\d.]/g,'');return d===''?null:Math.round(+d)}
function who(){return val('signers')[0]==='2 people'?[1,2]:[1]}
var CHECK=[function(){return[!E.home.closest('label').hidden&&err('home',E.home.value.trim()?'':'Please tell us which home you would like to see.'),err('days',val('days').length?'':'Please choose at least one day.'),err('times',val('times').length?'':'Please choose at least one time.')]},
function(){var m=E.move.value,c=val('cash')[0];return[err('people',val('people').length?'':'Please choose how many people.'),err('signers',val('signers').length?'':'Please choose how many people will sign.'),err('move',m?(m<E.move.min?'Please choose a date from today on.':''):'Please choose a date. Your best guess is fine.'),err('cash',!c?'Please answer this one.':c.indexOf('Yes')===0?'We cannot go on with cash income.':'')]},
function(){var out=[];who().forEach(function(n){var i=income(n);out.push(err('income'+n,i==null||!(i<1e6)?'Please enter an amount, such as 6000.':n===1&&i===0&&who().length===1?'Please enter your income with proof.':''),err('proof'+n,i===0||val('proof'+n).length?'':'Please choose at least one.'),err('credit'+n,val('credit'+n).length?'':'Please choose one. “Not sure” is fine.'))});
if(!out.filter(Boolean).length&&who().length===2&&income(1)+income(2)===0)out.push(err('income1','Please enter the income you can prove.'));
out.push(err('rented',val('rented').length?'':'Please choose one.'));return out}];
$('.next').forEach(function(b,i){b.onclick=function(){if(!stop(CHECK[i]()))go(i+1)}});$('.back').forEach(function(b){b.onclick=function(){history.back()}});
f.addEventListener('change',function(e){var n=e.target.name;
if(n==='cash')$('#t-cash')[0].hidden=val('cash')[0].indexOf('Yes')!==0;
if(n==='signers')pair();
if(/^credit/.test(n))$('#t-'+n)[0].hidden=val(n)[0]!=='Below 600';
if(n==='days'){var full=val('days').length>=MAX;$('[name=days]').forEach(function(x){x.disabled=full&&!x.checked})}if($('#e-'+n)[0]&&!/^income/.test(n))err(n)});
function pair(){var two=who().length===2;$('#signer2')[0].hidden=!two;$('#signer1 h3')[0].hidden=!two}pair();
// "$72,000 a year": catches people who type a yearly amount
[1,2].forEach(function(n){var x=E['income'+n],y=$('#year'+n)[0],hint=y.textContent;
x.oninput=function(){err('income'+n);var v=income(n);y.textContent=v?'That is about $'+(v*12).toLocaleString('en-CA')+' a year.'+(v>25000?' Is this the yearly income? Please enter the amount for one month.':''):hint;$('#g-proof'+n)[0].hidden=v===0;if(v===0)err('proof'+n)};
x.onblur=function(){var v=income(n);if(v!=null)x.value='$'+v.toLocaleString('en-CA')}});
['home','name','phone','email'].forEach(function(n){E[n].oninput=function(){err(n);if(n==='email')$('#fix')[0].hidden=true}});
// The email is the only sure way to reach them, so a likely typing mistake is pointed out once: gmail.in, gmial.com, hotmail.con
var NAMES={gmail:/^(gmail|gmial|gamil|gnail|gmaill|gmai|gmal|gmil|ggmail|gmmail)$/,hotmail:/^(hotmial|hotmai|hotmil|hotmaill|hotmail)$/,yahoo:/^(yaho|yahooo|yhaoo)$/,outlook:/^(outlok|outloo|outlook)$/,icloud:/^(iclould|icoud|icloud)$/},asked='';
function better(v){var m=v.trim().toLowerCase().match(/^([^\s@]+)@([^\s@.]+)\.([a-z.]+)$/);if(!m)return'';
for(var k in NAMES)if(NAMES[k].test(m[2])){var ok=k==='gmail'||k==='icloud'?m[3]==='com':!/^(con|cmo|co|om|cm|comm|vom)$/.test(m[3]);return m[2]===k&&ok?'':m[1]+'@'+k+'.com'}return''}
function checkMail(){var g=better(E.email.value),x=$('#fix')[0];x.hidden=!g;if(g)x.textContent='Did you mean '+g+'? Tap to fix.';return g}
E.email.onblur=checkMail;$('#fix')[0].onclick=function(e){e.preventDefault();E.email.value=better(E.email.value)||E.email.value;this.hidden=true};
// Similar rentals for the thank-you page: same area, rent close to this home, with the real number. Fewer than 10? Then any number of bedrooms.
function similar(){var M=H.more;if(!M)return;var where=M.place,tries=M.beds?[M.beds,'']:[''];
(function next(i){var q=new URLSearchParams({minPrice:M.min,maxPrice:M.max}),beds=tries[i];if(beds)q.set('beds',beds);
var api=new URLSearchParams(q);api.set('transactionType','For Lease');api.set('propertyType','Residential');api.set('city',M.city);api.set('limit','1');
fetch('/api/listings?'+api).then(function(r){return r.json()}).then(function(d){if(!(d.total>=10)&&i+1<tries.length)return next(i+1);if(!(d.total>=2))return;
q.set('pt','res-rent');q.set(M.city===where?'place':'city',M.city);$('#see')[0].href='/?'+q;$('#see')[0].textContent='See '+d.total.toLocaleString('en-CA')+' rentals in '+where;
$('#moretext')[0].textContent='While you wait, here are rentals in the same area, from $'+M.min.toLocaleString('en-CA')+' to $'+M.max.toLocaleString('en-CA')+' a month.'}).catch(function(){})})(0)}
f.onsubmit=function(ev){ev.preventDefault();if(at<3){steps[at].querySelector('.next').click();return}
var d=E.phone.value.replace(/\D/g,'').length;
if(stop([err('name',E.name.value.trim()?'':'Please enter your name.'),err('email',/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(E.email.value.trim())?'':'Please enter an email like name@example.com.'),err('phone',!d||d>=10&&d<=15?'':'Please check the number, or leave it empty.')]))return;
var g=checkMail();if(g&&asked!==E.email.value){asked=E.email.value;E.email.focus();return}
var b=$('.send')[0],m=$('#e-send')[0];b.disabled=true;b.textContent='Sending…';m.hidden=true;
fetch('/api/visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:H.key||'',home:E.home.value,days:val('days'),times:val('times'),people:val('people')[0],move:E.move.value,cash:val('cash')[0],signers:who().map(function(n){return{income:income(n),proof:income(n)?val('proof'+n):[],credit:val('credit'+n)[0]}}),rented:val('rented')[0],name:E.name.value,email:E.email.value,phone:E.phone.value,note:E.note.value,tour_check:E.tour_check.value,facebook:/facebook|messenger|fb\.me/.test(document.referrer)})})
.then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok||!j.success)throw new Error(r.status===400&&j.error||'')})})
.then(function(){$('#thanks')[0].textContent='Thank you, '+E.name.value.trim().split(/\s+/)[0]+'.';similar();show(4)})
.catch(function(x){m.textContent=(x.message&&!/fetch|network|load/i.test(x.message)?x.message:'It did not send. Please try again in a minute.');m.hidden=false;b.disabled=false;b.textContent='Book a visit'})};
history.replaceState({n:0},'');show(0,true);
})();
