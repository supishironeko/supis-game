(function(){
  'use strict';
  Supis.scenes.define('petualang-gua',{
    screen:()=>`<defs><radialGradient id="guaAir"><stop stop-color="#5beccc"/><stop offset="1" stop-color="#121231"/></radialGradient><radialGradient id="guaLentera"><stop stop-color="#ffdf86"/><stop offset="1" stop-color="#ffac3d" stop-opacity="0"/></radialGradient></defs>
    <path d="M0 0H200V150H0Z" fill="url(#guaAir)"/>
    <path fill="#10233f" d="M0 0H200V52L182 22L166 62L148 16L132 37L92 18L67 52L54 29L37 77L20 24L0 43Z"/>
    <path d="M0 107H89V150H0ZM136 81H200V150H136Z" fill="#13102b"/>
    <path d="M0 107H89M136 81H200" stroke-width="7" stroke="#78f8ad"/>
    <path d="M11 105L6 85L19 65L26 93L20 105Z M28 105L29 83L39 75L41 94Z" fill="#57ffe7"/>
    <circle cx="92" cy="72" r="47" fill="url(#guaLentera)"/>
    <g transform="translate(67 71) rotate(11)"><path d="M-6 12L-13 31M5 10L16 29" stroke="#251930" stroke-width="9"/>
    <rect x="-13" y="-3" width="25" height="22" rx="5" fill="#ef4e2b"/>
    <rect x="-15" y="-21" width="33" height="21" rx="8" fill="#ffbb76"/>
    <path d="M0 -14V-7M11 -14V-7" stroke="#170e2a" stroke-width="4"/>
    <rect x="-16" y="-33" width="33" height="15" rx="6" fill="#ffb923"/>
    <path stroke="#fff27f" stroke-width="5" d="M-20 -19H23"/>
    <rect x="17" y="3" width="13" height="17" rx="4" fill="#fffdad" stroke="#ffa325" stroke-width="3"/></g>
    <g stroke="#ffdb44" stroke-width="6" fill="none"><circle cx="151" cy="54" r="9"/><path d="M160 54H185V62M174 54V62"/></g>`,
    panel:'<path d="M0 18H76M124 18H200" stroke="#67fbd3" stroke-width="5"/><circle cx="91" cy="11" r="7" fill="none" stroke="#ffd455" stroke-width="4"/><path d="M97 11H116V18" stroke="#ffd455" stroke-width="5" fill="none"/>'
  });
})();
