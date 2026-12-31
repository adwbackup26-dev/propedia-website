// The word Propedia, letter by letter, for the pages and for the plain pages made by qna/build.js and about/build.js. Its movement is in src/styles/wordmark.css.
export const WORDMARK = `<span class="pw" role="img" aria-label="Propedia">${[...'Propedıa'].map((c, n) => (c === 'ı' ? `<span class="pw-l pw-i" style="--n:${n}" aria-hidden="true">ı<span class="pw-x"><span class="pw-d"></span></span></span>` : `<span class="pw-l" style="--n:${n}" aria-hidden="true">${c}</span>`)).join('')}</span>`;
// For the plain pages: the big movement plays once per visit
export const FIRST_JS = "try{if(!sessionStorage.getItem('pw')){sessionStorage.setItem('pw',1);document.querySelector('.pw').classList.add('is-first')}}catch(e){}";
