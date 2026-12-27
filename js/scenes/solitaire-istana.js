/* Adegan kabinet beranda untuk Solitaire Istana. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function solitaireScene() {
    const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff4b8"/>';
    const backCard = (x, y, rot) =>
      '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' +
      '<rect x="-19" y="-26" width="38" height="52" rx="5" fill="#7a2229" stroke="#f2c464" stroke-width="2"/>' +
      '<rect x="-14" y="-21" width="28" height="42" rx="3" fill="none" stroke="#ebb854" stroke-width="1.2" stroke-dasharray="3 2"/>' +
      '<circle r="6" fill="#ebb854"/></g>';
    const frontCard = (x, y, rot, rank, color, sym) =>
      '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')">' +
      '<rect x="-19" y="-26" width="38" height="52" rx="5" fill="#fffdf7" stroke="#3d2712" stroke-width="2"/>' +
      '<text x="-13" y="-11" font-size="12" font-weight="800" fill="' + color + '">' + rank + '</text>' +
      sym + '</g>';

    const heart = '<path d="M0 12C-12 3-11-9 0-2C11-9 12 3 0 12Z" fill="#d61f2c"/>';
    const spade = '<path d="M0-10C12 0 10 9 2 5L5 12H-5L-2 5C-10 9-12 0 0-10Z" fill="#141923"/>';
    const diamond = '<polygon points="0,-10 9,0 0,10 -9,0" fill="#d61f2c"/>';

    return `
      <rect ${WIDE} fill="#0e2a38"/>
      <rect x="-120" y="54" width="440" height="170" fill="#12523b"/>
      <path d="M-120 56H320" stroke="#e2b046" stroke-width="3"/>
      <path d="M40 54V36L52 24L64 36V54Z" fill="#2c3e52" stroke="#ffd659" stroke-width="1.5"/>
      <path d="M136 54V36L148 24L160 36V54Z" fill="#2c3e52" stroke="#ffd659" stroke-width="1.5"/>
      <path d="M68 54V32L100 12L132 32V54Z" fill="#3a4c63" stroke="#ffd659" stroke-width="2"/>
      <path d="M90 54V38Q100 28 110 38V54Z" fill="#ffd659"/>
      <circle cx="100" cy="12" r="4" fill="#ffe47a"/>
      ${backCard(46, 102, -10)}
      ${frontCard(88, 104, -3, 'K', '#141923', spade)}
      ${frontCard(124, 108, 6, 'Q', '#d61f2c', diamond)}
      <path d="M150 96Q162 72 150 58" fill="none" stroke="#ffd859" stroke-width="2.2" stroke-dasharray="4 4"/>
      <g class="mv">${frontCard(154, 78, 8, 'A', '#d61f2c', heart)}</g>
      ${at([[26, 26], [174, 24], [100, 6], [176, 114]], glint)}`;
  }

  window.Supis.scenes.define('solitaire-istana', {
    screen: solitaireScene,
    panel: buttons([[46, '#e05246'], [82, '#ffd452'], [118, '#38bdf8'], [154, '#2ec27e']]),
  });
})();
