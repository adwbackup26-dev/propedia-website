(function(){
var $=function(s,r){return[].slice.call((r||document).querySelectorAll(s))},f=$('form')[0],steps=$('.step'),dots=$('.dots i'),at=0,E=f.elements,H=window.HOME||{state:'none'},MAX=3;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
// The home on top, or a kind word when it is gone
(function(){var b=$('#home')[0],askHome=E.home.closest('label');
if(H.state==='open'){askHome.hidden=true;var a=el('a');a.href='/listing/'+encodeURIComponent(H.key);a.target='_blank';
if(H.photo){var i=el('img');i.src=H.photo;i.alt='';a.append(i)}
var t=el('span');if(H.rent){var r=el('b','',H.rent+' ');r.append(el('small','','a month'));t.append(r)}
t.append(el('span','ad',H.address));if(H.facts)t.append(el('span','',H.facts));if(H.office)t.append(el('span','',H.office));a.append(t);b.append(a);b.hidden=false}
else if(H.state==='unknown'){askHome.hidden=true}
else if(H.state==='gone'){var p=el('p','','This home is no longer available, I am sorry. Tell me about another home you like, or '),l=el('a','','see what is available now');l.href='/?pt=res-rent';p.append(l,'.');b.append(p);b.hidden=false}})();
// The next 10 days, in Toronto time. Today only while there is still time to arrange it.
(function(){var z={timeZone:'America/Toronto'},now=new Date(),hour=+now.toLocaleString('en-CA',{timeZone:z.timeZone,hour:'numeric',hour12:false}),today=now.toLocaleDateString('en-CA',z),p=today.split('-').map(Number),box=$('.days')[0];
for(var i=hour<14?0:1,n=0;n<10;i++,n++){var d=new Date(Date.UTC(p[0],p[1]-1,p[2]+i,12)),v=d.toISOString().slice(0,10),l=el('label'),c=el('input');c.type='checkbox';c.name='days';c.value=v;
var s=el('span','',i===0?'Today':i===1?'Tomorrow':d.toLocaleDateString('en-CA',{weekday:'short',timeZone:'UTC'}).replace('.',''));s.append(el('small','',d.toLocaleDateString('en-CA',{month:'short',day:'numeric',timeZone:'UTC'}).replace('.','')));l.append(c,s);box.append(l)}
E.move.min=today})();
// Phone's own Back button goes one question back
function show(n,quiet){at=n;steps.forEach(function(s,i){s.hidden=i!==n});dots.forEach(function(d,i){d.classList.toggle('on',i<=n)});$('.dots')[0].hidden=n>2;if(!quiet){scrollTo(0,0);$('h2',steps[n])[0].focus({preventScroll:true})}}
function go(n){history.pushState({n:n},'');show(n)}
addEventListener('popstate',function(e){if(at===3)return;show((e.state&&e.state.n)||0)});
function val(n){return $('[name='+n+']:checked',f).map(function(x){return x.value})}
function err(n,t){var e=$('#e-'+n)[0],i=$('#g-'+n)[0]?$('#g-'+n+' input')[0]:E[n];e.textContent=t||'';e.hidden=!t;if(!$('#g-'+n)[0])i.setAttribute('aria-invalid',!!t);return t?i:null}
function stop(list){var b=list.filter(Boolean);if(b.length){b[0].focus({preventScroll:true});b[0].closest('fieldset,label.f').scrollIntoView({block:'center'});}return b.length>0}
function income(){var d=E.income.value.replace(/[^\d.]/g,'');return d===''?null:Math.round(+d)}
var CHECK=[function(){return[!E.home.closest('label').hidden&&err('home',E.home.value.trim()?'':'Please tell me which home you would like to see.'),err('days',val('days').length?'':'Please choose at least one day.'),err('times',val('times').length?'':'Please choose at least one time.')]},
function(){var m=E.move.value,n=income();return[err('people',val('people').length?'':'Please choose how many people.'),err('move',m?(m<E.move.min?'Please choose a date from today on.':''):'Please choose a date. Your best guess is fine.'),err('income',n==null||!(n<1e6)?'Please enter an amount, such as 6000.':''),err('credit',val('credit').length?'':'Please choose one. “I am not sure” is fine.'),err('rented',val('rented').length?'':'Please choose one.')]}];
$('.next').forEach(function(b,i){b.onclick=function(){if(!stop(CHECK[i]()))go(i+1)}});$('.back').forEach(function(b){b.onclick=function(){history.back()}});
f.addEventListener('change',function(e){var n=e.target.name;if(n==='days'){var full=val('days').length>=MAX;$('[name=days]').forEach(function(x){x.disabled=full&&!x.checked})}if($('#e-'+n)[0]&&n!=='income')err(n)});
// "$72,000 a year": catches people who type a yearly amount
var hint=$('#year')[0].textContent;
E.income.oninput=function(){err('income');var n=income();$('#year')[0].textContent=n?'That is about $'+(n*12).toLocaleString('en-CA')+' a year.'+(n>25000?' Is this your yearly income? Please enter the amount for one month.':''):hint};
E.income.onblur=function(){var n=income();if(n!=null)E.income.value='$'+n.toLocaleString('en-CA')};
['home','name','phone','email'].forEach(function(n){E[n].oninput=function(){err(n)}});
f.onsubmit=function(ev){ev.preventDefault();if(at<2){steps[at].querySelector('.next').click();return}
var d=E.phone.value.replace(/\D/g,'').length;
if(stop([err('name',E.name.value.trim()?'':'Please enter your name.'),err('email',/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(E.email.value.trim())?'':'Please enter an email like name@example.com.'),err('phone',!d||d>=10&&d<=15?'':'Please check the number, or leave it empty.')]))return;
var b=$('.send')[0],m=$('#e-send')[0];b.disabled=true;b.textContent='Sending…';m.hidden=true;
fetch('/api/visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:H.key||'',home:E.home.value,days:val('days'),times:val('times'),people:val('people')[0],move:E.move.value,income:income(),credit:val('credit')[0],rented:val('rented')[0],name:E.name.value,email:E.email.value,phone:E.phone.value,note:E.note.value,marketing:E.marketing.checked,tour_check:E.tour_check.value,facebook:/facebook|messenger|fb\.me/.test(document.referrer)})})
.then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok||!j.success)throw new Error(r.status===400&&j.error||'')})})
.then(function(){$('#thanks')[0].textContent='Thank you, '+E.name.value.trim().split(/\s+/)[0]+'.';show(3)})
.catch(function(x){m.firstChild.textContent=(x.message&&!/fetch|network|load/i.test(x.message)?x.message:'It did not send. Please try again, or message me on WhatsApp.')+' ';m.hidden=false;b.disabled=false;b.textContent='Ask for a visit'})};
history.replaceState({n:0},'');show(0,true);
})();
