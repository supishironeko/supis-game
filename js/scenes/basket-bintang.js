(function(){
  'use strict';
  const ball=(x,y,r)=>'<g transform="translate('+x+' '+y+') scale('+r/24+')"><circle r="24" fill="#ff7730" stroke="#451132" stroke-width="2"/><path d="M-24 0H24M0-24V24M-18-16Q4 0-18 16M18-16Q-4 0 18 16" stroke="#521538" stroke-width="2" fill="none"/><circle cx="-8" cy="-10" r="5" fill="#ffc567"/></g>';
  Supis.scenes.define('basket-bintang',{
    screen:()=>'<path fill="#332469" d="M-120-75H320V225H-120Z"/><circle fill="#ff9b64" cx="70" cy="70" r="51"/>'+
      Array.from({length:21},(_,i)=>'<rect x="'+(i*14-40)+'" y="'+(69+i*31%47)+'" width="14" height="100" fill="#151639" stroke="#634191"/>').join('')+
      '<path d="M123 139V45" stroke="#70e7ff" stroke-width="7"/><rect x="75" y="13" width="99" height="69" rx="7" fill="#292765" stroke="#c9ffff" stroke-width="5"/><path d="M103 65V42H146V65" stroke="white" stroke-width="4" fill="none"/><path d="M91 68L111 110L141 68L134 110L106 68L128 110L156 68M99 89H148" fill="none" stroke="white" stroke-width="2"/><ellipse cx="124" cy="68" rx="33" ry="6" fill="none" stroke="#ff4933" stroke-width="6"/>'+ball(64,97,34),
    panel:'<path d="M0 15H200" stroke="#ff7c31" stroke-width="4"/><path d="M24 4L40 13L24 22M176 4L160 13L176 22" fill="none" stroke="#ffec6d" stroke-width="4"/>'+ball(100,13,12)
  });
})();
