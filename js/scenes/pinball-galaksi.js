(function(){
  'use strict';
  const bumper=(x,y)=>`<g transform="translate(${x} ${y})"><circle r="19" fill="#130f34" stroke="#49f9ff" stroke-width="4"/><circle r="13" fill="none" stroke="#ff5bca" stroke-width="3"/><path d="M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z" fill="#ffffad"/></g>`;
  Supis.scenes.define('pinball-galaksi',{
    screen:()=>`<rect x="-120" y="-75" width="440" height="300" fill="#211441"/><circle cx="100" cy="46" r="44" fill="#ff8f5d"/><path d="M10 103V29L38 6H162L190 29V103M12 104L57 130M188 104L143 130" fill="none" stroke="#ff5aaa" stroke-width="6"/>${bumper(58,43)}${bumper(142,43)}${bumper(100,83)}<path d="M54 125L86 140M146 125L114 140" stroke="#60fffa" stroke-linecap="round" stroke-width="12"/><circle cx="141" cy="100" r="12" fill="#bedcff"/><circle cx="138" cy="96" r="5" fill="white"/>`,
    panel:'<path d="M31 7L77 20M169 7L123 20" stroke="#ff4acd" stroke-linecap="round" stroke-width="9"/><circle cx="100" cy="12" r="10" fill="#99ffff"/>'
  });
})();
