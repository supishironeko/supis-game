(function(){
  'use strict';
  const pin=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-4 0 Q-9 -4 -3 -15 Q-2 -18 -4 -22 A4 4 0 1 1 4 -22 Q2 -18 3 -15 Q9 -4 4 0Z" fill="white" stroke="#67448c"/><path d="M-3 -16H3" stroke="#f52d65" stroke-width="3"/></g>`;
  const ball=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/20})"><circle r="20" fill="#8027ff" stroke="#faadff"/><path d="M-18 4Q-7 -7 1 1T19 -5" stroke="#d175ff" stroke-width="5" fill="none"/><circle cx="-8" cy="-10" r="4" fill="white"/><path d="M2 -11h1m5 3h1M2 -4h1" stroke="#170939" stroke-linecap="round" stroke-width="5"/></g>`;
  Supis.scenes.define('boling-kilau',{
    screen:()=>`<rect width="200" height="150" fill="#160d40"/><circle cx="100" cy="52" r="40" fill="#ff678b"/><path d="M0 48H200M0 56H200M0 65H200" stroke="#160d40" stroke-width="3"/><path d="M62 68H138L194 151H6Z" fill="#34429a" stroke="#5affff" stroke-width="3"/><path d="M100 69V150M80 69L48 150M120 69L152 150" stroke="#6582cc"/>${[72,90,110,128].map(x=>pin(x,69,1)).join('')}${pin(86,79,1.3)}${pin(114,79,1.3)}${pin(100,87,1.5)}${ball(76,118,24)}`,
    panel:`<path d="M0 22H200" stroke="#51ffff"/>${ball(47,13,10)}${[136,151,166].map(x=>pin(x,23,.75)).join('')}`
  });
})();
