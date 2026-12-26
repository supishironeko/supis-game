(function(){
  'use strict';
  function ball(x,y,r){
    return `<g transform="translate(${x} ${y}) scale(${r/20})"><circle r="20" fill="#fff"/><path d="M0 -9L9 -2 6 8H-6L-9 -2Z M-14 -14L-5 -19H4L-8 -13Z M16 -12L20 1 13 1Z M-19 -4L-13 1 -17 10Z M-5 19L4 13 12 15Z" fill="#10214b"/></g>`;
  }
  Supis.scenes.define('adu-penalti',{
    screen:()=>`<rect width="200" height="150" fill="#153571"/><path fill="#138957" d="M0 68H200V150H0Z"/><path stroke="#86f0ad" stroke-width="16" d="M0 102H200M0 138H200" opacity=".3"/><path stroke="white" stroke-width="4" fill="none" d="M29 72V22H171V72M6 86H194"/>${Array.from({length:13},(_,i)=>`<path d="M${40+i*10} 24V68" stroke="#a7dcff" opacity=".7"/>`).join('')}<circle cx="95" cy="41" r="7" fill="#ffa776"/><path d="M95 48V61M95 52L80 42M95 52L112 39" stroke="#ffba21" stroke-width="9"/><path d="M95 60L82 74M95 60L106 74" stroke="#132341" stroke-width="7"/><path d="M94 115Q113 68 152 41" stroke="#ffdf45" stroke-width="3" stroke-dasharray="5 5" fill="none"/>${ball(86,118,22)}`,
    panel:`<path d="M40 17H160" stroke="#ffe85c" stroke-width="2" stroke-dasharray="4 5"/>${ball(157,13,11)}`
  });
})();
