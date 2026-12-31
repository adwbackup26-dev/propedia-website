(function () {
  var card = { title: 'Anirudha Warhadpande, REALTOR®', text: 'Meet Anirudha Warhadpande, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage. Buying, selling or renting in the GTA? Tell him I sent you.', url: 'https://propedia.ca/businesscard' };
  var said = document.querySelector('.said'), panel = document.querySelector('.panel'), timer;
  function say(text) { clearTimeout(timer); (panel.open ? panel : document.body).appendChild(said); said.textContent = text; timer = setTimeout(function () { said.textContent = ''; }, 5000); }
  function copy() {
    var all = card.text + ' ' + card.url;
    if (!navigator.clipboard) return say('Share this link: propedia.ca/businesscard');
    navigator.clipboard.writeText(all).then(function () { say('Copied. Paste it to your friend.'); }, function () { say('Share this link: propedia.ca/businesscard'); });
  }
  document.querySelectorAll('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!navigator.share) return copy();
      navigator.share(card).catch(function (e) { if (e.name !== 'AbortError') copy(); });
    });
  });
  document.querySelector('[data-refer]').addEventListener('click', function () { panel.showModal(); });
  panel.addEventListener('click', function (e) { if (e.target === panel) panel.close(); });
})();
