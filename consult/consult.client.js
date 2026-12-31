(function(){
var $=function(s,r){return[].slice.call((r||document).querySelectorAll(s))},f=$('form')[0],steps=$('.step'),dots=$('.dots i'),goal='',at=0;
// Phone's own Back button goes one question back
function show(n,quiet){at=n;steps.forEach(function(s,i){s.hidden=i!==n});dots.forEach(function(d,i){d.classList.toggle('on',i<=n)});$('.dots')[0].hidden=n>2;if(!quiet){scrollTo(0,0);$('h2',steps[n])[0].focus({preventScroll:true})}}
function go(n){history.pushState({n:n},'');show(n)}
addEventListener('popstate',function(e){if(at===3)return;show((e.state&&e.state.n)||0)});
function choose(g){goal=g;$('.goals button').forEach(function(b){b.setAttribute('aria-pressed',b.value===g)});$('[data-for]').forEach(function(x){var on=x.dataset.for.split(' ').indexOf(g)>=0;x.hidden=!on;$('input',x).forEach(function(i){i.disabled=!on})});$('#s2')[0].textContent=g==='sell'?'Tell me about your home':'What are you looking for?'}
$('.goals button').forEach(function(b){b.onclick=function(){choose(b.value);go(1)}});
$('.next')[0].onclick=function(){go(2)};$('.back').forEach(function(b){b.onclick=function(){history.back()}});
function val(n){var x=$('[name='+n+']:checked:enabled',f)[0];return x?x.value:''}
function err(n,t){var i=f.elements[n],e=$('#e-'+n)[0];e.textContent=t||'';e.hidden=!t;i.setAttribute('aria-invalid',!!t);return t?i:null}
['name','phone','email'].forEach(function(n){f.elements[n].oninput=function(){err(n)}});
f.onsubmit=function(ev){ev.preventDefault();var E=f.elements,digits=E.phone.value.replace(/\D/g,'').length;
var bad=[err('name',E.name.value.trim()?'':'Please enter your name.'),err('phone',digits>=10&&digits<=15?'':'Please enter your phone number with the area code.'),err('email',/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(E.email.value.trim())?'':'Please enter an email like name@example.com.')].filter(Boolean);
if(bad.length){bad[0].focus();return}
var b=$('.send')[0],m=$('#e-send')[0];b.disabled=true;b.textContent='Sending…';m.hidden=true;
fetch('/api/consult',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:goal,budget:val('budget'),areas:$('[name=areas]:checked:enabled',f).map(function(x){return x.value}),when:val('when'),first:val('first'),approved:val('approved'),name:E.name.value,phone:E.phone.value,email:E.email.value,contact:val('contact'),time:val('time'),note:E.note.value,marketing:E.marketing.checked,tour_check:E.tour_check.value})})
.then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok||!j.success)throw new Error(r.status===400&&j.error||'')})})
.then(function(){$('#thanks')[0].textContent='Thank you, '+E.name.value.trim().split(/\s+/)[0]+'.';show(3)})
.catch(function(x){m.firstChild.textContent=(x.message&&!/fetch|network|load/i.test(x.message)?x.message:'It did not send. Please try again, or message me on WhatsApp.')+' ';m.hidden=false;b.disabled=false;b.textContent='Send to Anirudha'})};
history.replaceState({n:0},'');show(0,true);
})();
