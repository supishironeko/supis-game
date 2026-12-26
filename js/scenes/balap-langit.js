(function(){
  'use strict';
  Supis.scenes.define('balap-langit',{
    screen:()=>`<defs><linearGradient id="balapSky" x2="0" y2="1"><stop stop-color="#2364e4"/><stop offset="1" stop-color="#9bfaff"/></linearGradient></defs>
      <path fill="url(#balapSky)" d="M0 0H200V150H0Z"/>
      <circle cx="142" cy="33" r="21" fill="#fffab2"/>
      <g fill="#fff"><ellipse cx="25" cy="55" rx="42" ry="17"/><circle cx="35" cy="42" r="19"/><ellipse cx="179" cy="86" rx="52" ry="25"/><circle cx="158" cy="65" r="18"/></g>
      <path d="M-40 159C3 78 158 81 84 51L97 51Q161 62 144 85L248 158Z" fill="#334563" stroke="#30f7ff" stroke-width="5"/>
      <path d="M4 150Q22 108 110 79M194 150L134 81" fill="none" stroke="#ff7041" stroke-width="6" stroke-dasharray="12 6"/>
      <g transform="translate(93 112) rotate(-7)"><rect x="-39" y="4" width="78" height="22" rx="6" fill="#131f31"/>
      <path d="M-38 15L-37 0L-21 -23H21L37 0L38 15Z" fill="#ff462e"/><path d="M-28 -4L-18 -19H18L28 -4Z" fill="#17254c"/>
      <path d="M-43 -3H43M-29 7H-15M29 7H15" stroke="#fff6ab" stroke-width="6"/>
      <path d="M-18 18L-23 36M18 18L23 36" stroke="#5fffff" stroke-width="7"/></g>`,
    panel:'<path fill="#fff" d="M0 4h12v10H0zm12 10h12v10H12zM176 4h12v10h-12zm12 10h12v10h-12z"/><path d="M33 14H167" stroke="#55ffff" stroke-width="3" stroke-dasharray="16 9"/>'
  });
})();
