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
$('.words,.tours,.leased').forEach(function(sec){var r=$('.rail',sec)[0],b=$('.arrows [data-by]',sec);function set(){b[0].disabled=r.scrollLeft<8;b[1].disabled=r.scrollLeft+r.clientWidth>r.scrollWidth-8}b.forEach(function(x){x.onclick=function(){r.scrollBy({left:x.dataset.by*Math.max(280,r.clientWidth*.7),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}});r.addEventListener('scroll',set,{passive:true});addEventListener('resize',set);set()});
// On a phone each chapter draws its own small picture as it arrives
if(window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.6});$('.ch .art').forEach(function(a){io.observe(a)})}else $('.ch .art').forEach(function(a){a.classList.add('on')});
// Leased homes move on by themselves, one every 3.5 seconds, only while on screen. A touch, the arrows or the pause button stops them.
(function(){var r=$('.homes')[0],h=$('.hold')[0],seen=false,over=false,stop=matchMedia('(prefers-reduced-motion:reduce)').matches;
function show(){h.setAttribute('aria-pressed',stop);h.setAttribute('aria-label',stop?'Play the slideshow':'Pause the slideshow');$('path',h)[0].setAttribute('d',stop?'M8 5l11 7-11 7z':'M9 6v12M15 6v12')}
function halt(){stop=true;show()}h.onclick=function(){stop=!stop;show()};show();
['pointerdown','wheel','keydown'].forEach(function(n){r.addEventListener(n,function(e){if(n!=='wheel'||Math.abs(e.deltaX)>Math.abs(e.deltaY))halt()},{passive:true})});$('.leased [data-by]').forEach(function(b){b.addEventListener('click',halt)});
r.addEventListener('mouseenter',function(){over=true});r.addEventListener('mouseleave',function(){over=false});
if(window.IntersectionObserver)new IntersectionObserver(function(e){seen=e[0].isIntersecting},{threshold:.5}).observe(r);
setInterval(function(){if(stop||over||!seen||document.hidden)return;var w=r.children[1].offsetLeft-r.children[0].offsetLeft,end=r.scrollLeft+r.clientWidth>r.scrollWidth-8;r.scrollTo({left:end?0:r.scrollLeft+w,behavior:'smooth'})},3500)})();
// Videos play on the page
var d=$('.play')[0],box=$('.play div')[0];
$('[data-v]').forEach(function(a){a.addEventListener('click',function(e){if(!d.showModal||e.metaKey||e.ctrlKey)return;e.preventDefault();var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+a.dataset.v+'?autoplay=1&playsinline=1&rel=0';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.title=a.textContent;box.replaceChildren(f);d.showModal()})});
$('.play button')[0].onclick=function(){d.close()};d.onclick=function(e){if(e.target===d)d.close()};d.addEventListener('close',function(){box.replaceChildren()});
// Live number of homes, the same search the link opens
$('[data-count]').forEach(function(b){fetch('/api/listings?'+new URLSearchParams({transactionType:b.dataset.count,propertyType:'Residential',limit:1})).then(function(r){return r.json()}).then(function(x){if(x.total>0)b.textContent=x.total.toLocaleString('en-CA')}).catch(function(){})});
})();
