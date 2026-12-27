(function(){
  'use strict';
  const tower=(x,y)=>`<g transform="translate(${x},${y})"><path fill="#352d57" stroke="#d48952" stroke-width="4" d="M0 104V0H33V104M0 27H33M0 55H33M0 85H33"/><path d="M8 0V-32" stroke="#5b3342" stroke-width="3"/><path fill="#ff2454" d="M8 -32H39L32 -24L39 -16H8Z"/><path fill="#ffec80" d="M21 -30L27 -24L21 -18L15 -24Z"/></g>`;
  Supis.scenes.define('katapel-raja',{
    screen:()=>`<defs><linearGradient id="krSky" x2="0" y2="1"><stop stop-color="#6244a3"/><stop offset=".54" stop-color="#ff9976"/><stop offset="1" stop-color="#ffe088"/></linearGradient></defs><rect x="-120" y="-75" width="440" height="300" fill="url(#krSky)"/><circle cx="94" cy="75" r="36" fill="#fff5b2"/><path d="M-40 138L45 67L87 105L157 48L240 127V170H-40Z" fill="#794079"/>${tower(113,89)}${tower(155,52)}<path d="M-60 125H240V180H-60Z" fill="#311f49"/><path d="M-60 125H240" stroke="#ffc95a" stroke-width="6"/><path d="M36 122V98L22 78M36 98L54 78" stroke="#492038" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M22 78L6 97L54 78" stroke="#ffca50" stroke-width="4" fill="none"/><path d="M25 83Q77 -21 153 60" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="3 5"/><circle cx="84" cy="29" r="12" fill="#322b50" stroke="#fffaad" stroke-width="3"/><circle cx="80" cy="25" r="4" fill="#badffa"/>`,
    panel:'<path d="M28 18Q100 -11 172 18" fill="none" stroke="#ffe5a5" stroke-width="3" stroke-dasharray="4 6"/><circle cx="98" cy="12" r="10" fill="#514173" stroke="#fff6db"/><path d="M154 24V2H184L176 9L184 16H154Z" fill="#ff3a5a"/>'
  });
})();
