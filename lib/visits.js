// Counts visits with Vercel Web Analytics: no cookies, and the part of the address after ? or # is never sent.
// The same two script tags are written out in index.html. InstantFlow is private and is not counted.
export const VISITS = `<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};va('beforeSend',function(e){return Object.assign({},e,{url:e.url.split(/[?#]/)[0]})})</script><script defer src="/_vercel/insights/script.js"></script>`;
