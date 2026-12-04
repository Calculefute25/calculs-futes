/* =====================================================================
   CALCULS FUTÉS — RÉGLAGES DE MONÉTISATION
   C'est le SEUL endroit à remplir. Laissez une valeur vide ('') pour
   désactiver la fonction correspondante : rien ne s'affiche alors.
   ===================================================================== */
window.CF_CONFIG = {
  /* Google AdSense : votre identifiant éditeur, ex. 'ca-pub-1234567890123456'.
     Active les « annonces automatiques » de Google sur toutes les pages. */
  adsense: '',

  /* Bouton de don : l'adresse de votre page Ko-fi, Buy Me a Coffee ou PayPal.me,
     ex. 'https://ko-fi.com/calculsfutes' */
  don: 'https://ko-fi.com/calculefute',

  /* Liens d'affiliation : chaque offre s'affiche sous les calculateurs concernés.
     outils : 'hypotheque', 'epargne', 'dette', 'budget' (un ou plusieurs).
     Exemple :
     { titre: 'Livre : Le petit guide du budget', texte: 'Pour aller plus loin.',
       url: 'https://www.amazon.ca/dp/XXXXXXXX?tag=votretag-20', outils: ['budget'] } */
  offres: []
};

/* ---- Ne rien modifier sous cette ligne ---- */
(function () {
  var C = window.CF_CONFIG || {};
  var EN = /^en/i.test(document.documentElement.lang || '');
  var L = EN
    ? { soutien: 'This tool is free and needs no account. If it helped you, you can support the site.', bouton: 'Buy me a coffee', plus: 'Go further', mention: 'Affiliate links: the site may earn a commission at no cost to you.' }
    : { soutien: 'Cet outil est gratuit et sans compte. S’il vous a été utile, vous pouvez soutenir le site.', bouton: 'Offrir un café', plus: 'Pour aller plus loin', mention: 'Liens affiliés : le site peut toucher une commission, sans frais pour vous.' };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var safeUrl = function (u) { return /^https:\/\//.test(u) ? esc(u) : '#'; };

  if (/^ca-pub-\d{10,20}$/.test(C.adsense || '')) {
    var s = document.createElement('script');
    s.async = true; s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.adsense;
    document.head.appendChild(s);
  }

  function render() {
    document.querySelectorAll('[data-soutien]').forEach(function (el) {
      if (!C.don) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = '<p>' + esc(L.soutien) + '</p>' +
        '<a class="cf-btn" href="' + safeUrl(C.don) + '" target="_blank" rel="noopener">' + esc(L.bouton) + '</a>';
    });
    document.querySelectorAll('[data-offres]').forEach(function (el) {
      var outil = el.getAttribute('data-offres');
      var list = (C.offres || []).filter(function (o) { return !outil || (o.outils || []).indexOf(outil) > -1; });
      if (!list.length) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = '<h3>' + esc(L.plus) + '</h3>' + list.map(function (o) {
        return '<a class="cf-offre" href="' + safeUrl(o.url) + '" target="_blank" rel="sponsored noopener"><b>' + esc(o.titre) + '</b><span>' + esc(o.texte || '') + '</span></a>';
      }).join('') + '<p class="cf-mention">' + esc(L.mention) + '</p>';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
