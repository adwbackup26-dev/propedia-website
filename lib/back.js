// The Back button of the plain pages (about, questions, consult, card, privacy, terms). The same rule as src/components/BackButton.jsx:
// one step back when the visitor came from inside Propedia, else the page in href.
export const backLink = (href = '/') => `<a class="go-back" href="${href}"><span aria-hidden="true">←</span>Back</a>`;
export const BACK_JS = "(function(){var b=document.querySelector('.go-back'),h=false;if(!b)return;try{h=history.length>1&&new URL(document.referrer).host===location.host}catch(e){}if(h)b.hidden=false;b.addEventListener('click',function(e){if(h&&!document.querySelector('.done:not([hidden])')){e.preventDefault();history.back()}})})();";
export const BACK_CSS = '.go-back{display:inline-flex;align-items:center;gap:8px;min-height:44px;color:#fff;font-size:17px;font-weight:600;text-decoration:none}.go-back[hidden]{display:none}.go-back:hover{text-decoration:underline;text-underline-offset:5px}';
