(function(){
  'use strict';
  function sphere(x,y,r,color){
    return `<circle cx="${x+1}" cy="${y+3}" r="${r}" fill="#04242e" opacity=".55"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x-r*.3}" cy="${y-r*.45}" r="${r*.23}" fill="#fff" opacity=".84"/>`;
  }
  Supis.scenes.define('biliar-malam',{
    screen:()=>`<rect width="200" height="150" fill="#190f19"/><rect x="3" y="7" width="194" height="136" rx="17" stroke="#fed478" stroke-width="3" fill="#803b28"/><rect x="13" y="17" width="174" height="116" rx="8" fill="#0d825c"/>${[13,100,187].map(x=>[17,133].map(y=>`<circle cx="${x}" cy="${y}" r="8" fill="#0e101c" stroke="#dcae55"/>`).join('')).join('')}<path d="M-7 137L60 92" stroke="#ffc678" stroke-width="6"/><path d="M65 89L169 25" stroke="white" stroke-dasharray="5 4"/>${sphere(66,88,12,'#fffee8')}${sphere(136,47,13,'#ffc127')}${sphere(147,88,13,'#e53143')}${sphere(119,84,13,'#111522')}<circle cx="119" cy="84" r="7" fill="white"/><text x="119" y="88" font-size="11" text-anchor="middle">8</text>`,
    panel:`<path d="M0 13H65" stroke="#edbf80" stroke-width="5"/>${sphere(78,13,9,'white')}${sphere(127,13,9,'#ffd248')}${sphere(147,13,9,'#f1324d')}`
  });
})();
