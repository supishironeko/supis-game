(function(){
  'use strict';
  Supis.scenes.define('kereta-kota',{
    screen:()=>`<rect x="-120" y="-75" width="440" height="300" fill="#7cc47e"/>
    <path d="M-8 11H72Q92 11 92 33V63Q92 85 115 85H225" stroke="#458bb8" stroke-width="17" fill="none"/>
    <path d="M-14 126H49Q78 126 78 99V79Q78 51 112 51H220" stroke="#392937" stroke-width="22" fill="none"/>
    <path d="M-14 126H49Q78 126 78 99V79Q78 51 112 51H220" stroke="#fff4bc" stroke-width="15" fill="none" stroke-dasharray="4 5"/>
    ${[[10,29],[40,68],[121,116],[162,113],[16,96],[184,15]].map(([x,y])=>`<g transform="translate(${x} ${y})"><rect y="5" width="6" height="15" fill="#775035"/><circle cx="3" r="15" fill="#21775a"/><circle cy="-6" r="12" fill="#86e25c"/></g>`).join('')}
    <g transform="translate(134 51)"><rect x="-32" y="-16" width="66" height="35" rx="9" fill="#542639"/><rect x="-32" y="-20" width="65" height="33" rx="9" fill="#ff4149"/><rect x="-30" y="-15" width="30" height="23" rx="5" fill="#fff3cd"/><path d="M-23 -12V5M-14 -12V5M-6 -12V5M17 -13V6" stroke="#143953" stroke-width="5"/><circle cx="27" cy="-9" r="3" fill="#fff178"/></g>`,
    panel:'<path d="M0 7H200M0 19H200" stroke="#332630" stroke-width="4"/><path d="M0 13H200" stroke="#efcc83" stroke-width="17" stroke-dasharray="4 7"/><rect x="74" y="2" width="52" height="22" rx="6" fill="#ff475c"/><path d="M83 6V19M91 6V19M110 6V19" stroke="#fff6b3" stroke-width="5"/>'
  });
})();
