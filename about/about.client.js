(function(){
var $=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
// The drawing that belongs to the chapter in the middle of the screen
var art=$('.stage svg'),chs=$('.ch'),now=0;
function pick(){var m=innerWidth>820?innerHeight*.5:innerHeight*.72,k=0;chs.forEach(function(c,i){if(c.getBoundingClientRect().top<m)k=i});if(k!==now){now=k;art.forEach(function(a,i){a.classList.toggle('on',i===k)})}}
addEventListener('scroll',pick,{passive:true});addEventListener('resize',pick);pick();
// PREVIEW-START: quotes still waiting for the client's yes come in through the preview link and are never saved in the code
if(/\.vercel\.app$|^127\./.test(location.hostname)&&location.hash.indexOf('#q=')===0)try{var L=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(3))))),U=$('.msgs')[0];L.forEach(function(r){var li=document.createElement('li'),b=document.createElement('blockquote'),p=document.createElement('p'),n=document.createElement('b'),s=document.createElement('span');li.className='msg';b.textContent=r.text;n.textContent=r.name;s.textContent=r.note||'';p.append(n,r.where?', '+r.where:'',s);li.append(b,p);U.append(li)});U.hidden=false;$('.words .arrows')[0].hidden=false;$('#words-h')[0].textContent='What my clients say';$('.words .sub')[0].textContent='Google reviews and messages, in their own words.'}catch(e){}
// PREVIEW-END
// Arrows for the two rows
$('.words,.tours').forEach(function(sec){var r=$('.rail',sec)[0],b=$('.arrows button',sec);function set(){b[0].disabled=r.scrollLeft<8;b[1].disabled=r.scrollLeft+r.clientWidth>r.scrollWidth-8}b.forEach(function(x){x.onclick=function(){r.scrollBy({left:x.dataset.by*Math.max(280,r.clientWidth*.7),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}});r.addEventListener('scroll',set,{passive:true});addEventListener('resize',set);set()});
// Videos play on the page
var d=$('.play')[0],box=$('.play div')[0];
$('[data-v]').forEach(function(a){a.addEventListener('click',function(e){if(!d.showModal||e.metaKey||e.ctrlKey)return;e.preventDefault();var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+a.dataset.v+'?autoplay=1&playsinline=1&rel=0';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.title=a.textContent;box.replaceChildren(f);d.showModal()})});
$('.play button')[0].onclick=function(){d.close()};d.onclick=function(e){if(e.target===d)d.close()};d.addEventListener('close',function(){box.replaceChildren()});
// Live number of homes, the same search the link opens
$('[data-count]').forEach(function(b){fetch('/api/listings?'+new URLSearchParams({transactionType:b.dataset.count,propertyType:'Residential',limit:1})).then(function(r){return r.json()}).then(function(x){if(x.total>0)b.textContent=x.total.toLocaleString('en-CA')}).catch(function(){})});
})();
