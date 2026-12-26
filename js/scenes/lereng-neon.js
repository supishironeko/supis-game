(function(){
  'use strict';
  Supis.scenes.define('lereng-neon',{
    screen:()=>`<defs>
      <linearGradient id="lnSky" x2="0" y2="1"><stop stop-color="#16073d"/><stop offset=".55" stop-color="#e3439a"/><stop offset="1" stop-color="#311955"/></linearGradient>
      <radialGradient id="lnOrb" cx=".3" cy=".24" r=".74"><stop stop-color="white"/><stop offset=".72" stop-color="#b2d5ff"/><stop offset=".92" stop-color="#535491"/><stop offset="1" stop-color="#79f8ff"/></radialGradient>
      </defs><path fill="url(#lnSky)" d="M0 0H200V150H0Z"/>
      <circle cx="109" cy="51" r="31" fill="#ffb456"/>
      <path d="M76 55H143M76 61H143M76 68H143" stroke="#f06a9a" stroke-width="3"/>
      ${Array.from({length:22},(_,i)=>`<rect x="${i*10}" y="${75+Math.sin(i*31)*13-Math.abs(10-i)*2}" width="11" height="110" fill="#291048" stroke="#672469"/>`).join('')}
      <path d="M-32 157C25 60 156 99 95 64L110 64Q159 77 146 94L226 157Z" fill="#291758" stroke="#42f5ff" stroke-width="3"/>
      <path d="M3 132H194M36 109H166M73 94H146M46 150Q71 110 107 88M145 150L126 88" fill="none" stroke="#ac5ff7"/>
      <circle cx="126" cy="79" r="12" fill="none" stroke="#ffe555" stroke-width="4"/>
      <path d="M83 91L90 79L97 91L90 102Z" fill="#50fffa"/>
      <ellipse cx="78" cy="139" rx="26" ry="7" fill="#090832"/>
      <circle cx="78" cy="119" r="21" fill="url(#lnOrb)"/>`,
    panel:'<path d="M0 21L61 5H131L200 21" fill="none" stroke="#49ffed" stroke-width="3"/><circle cx="100" cy="12" r="10" fill="#dbeaff"/><path d="M34 8L40 15L34 22L28 15Z M166 8L172 15L166 22L160 15Z" fill="#fc53bc"/>'
  });
})();
