/* Gambar kabinet Gabung Mahkota: papan bengkel 4x4 mewah, permata berfaset, kutukan berantai, dan Mahkota Raja. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { WIDE, STICK, at, buttons } = Supis.scenes.kit;

  const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff9c7"/>';

  function cell(x, y, fill, stroke, inner) {
    return (
      '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect x="-13" y="-13" width="26" height="26" rx="4.5" fill="#3a2215" stroke="' + stroke + '" stroke-width="1.8"/>' +
      inner +
      '</g>'
    );
  }

  function screen() {
    const emerald = '<rect x="-7" y="-8" width="14" height="16" rx="3" fill="#22c57b" stroke="#084a2b" stroke-width="1.4"/><rect x="-4" y="-4" width="8" height="8" fill="#a7ffcf" opacity=".5"/>';
    const sapphire = '<polygon points="0,-9 8,-4 8,4 0,9 -8,4 -8,-4" fill="#3682f6" stroke="#0c266b" stroke-width="1.4"/><polygon points="0,-5 4,-2 4,2 0,5 -4,2 -4,-2" fill="#b5dcff" opacity=".45"/>';
    const ruby = '<polygon points="0,-9 9,0 0,9 -9,0" fill="#ef3850" stroke="#610817" stroke-width="1.4"/><polygon points="0,-4 4,0 0,4 -4,0" fill="#ffb8c4" opacity=".6"/>';
    const topaz = '<polygon points="0,-8 7,0 0,8 -7,0" fill="#ffc837" stroke="#804800" stroke-width="1.4"/>';
    const diamond = '<polygon points="-5,-7 5,-7 9,-1 0,9 -9,-1" fill="#4de4f2" stroke="#064e63" stroke-width="1.4"/><path d="M-8-1H8" stroke="#fff" stroke-width="1.1"/>';
    const curse =
      '<rect x="-13" y="-13" width="26" height="26" rx="4.5" fill="#261238" stroke="#a855f7" stroke-width="1.8"/>' +
      '<path d="M-9-9L9 9M9-9L-9 9" stroke="#7c688f" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle r="5.5" fill="#1b0b29" stroke="#d896ff" stroke-width="1.4"/>';

    const crown =
      '<rect x="-16" y="-16" width="32" height="32" rx="6" fill="#472814" stroke="#ffd447" stroke-width="2.4"/>' +
      '<polygon points="-11,8 -12,-5 -5,1 0,-10 5,1 12,-5 11,8" fill="#ffcb2b" stroke="#784200" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<circle cy="3" r="2.4" fill="#ef3850"/><circle cx="-6" cy="3.5" r="1.8" fill="#3682f6"/><circle cx="6" cy="3.5" r="1.8" fill="#3682f6"/>';

    let slots = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const x = 52 + c * 32;
        const y = 30 + r * 30;
        slots += '<rect x="' + (x - 13) + '" y="' + (y - 13) + '" width="26" height="26" rx="4.5" fill="#2c190f" stroke="#573520" stroke-width="1.2"/>';
      }
    }

    return (
      '<rect ' + WIDE + ' fill="#1e120c"/>' +
      '<path d="M-120 20H320M-120 60H320M-120 100H320M-120 140H320" stroke="#362115" stroke-width="2"/>' +
      '<circle cx="100" cy="75" r="76" fill="#f2c230" opacity=".12"/>' +
      '<rect x="32" y="10" width="136" height="130" rx="11" fill="#422616" stroke="#f2c230" stroke-width="3"/>' +
      slots +
      cell(52, 30, '#3a2215', '#ffc837', topaz) +
      cell(84, 30, '#3a2215', '#22c57b', emerald) +
      cell(148, 30, '#3a2215', '#3682f6', sapphire) +
      cell(52, 60, '#3a2215', '#ef3850', ruby) +
      cell(148, 60, '#3a2215', '#4de4f2', diamond) +
      '<g transform="translate(148 90)">' + curse + '</g>' +
      cell(52, 120, '#3a2215', '#22c57b', emerald) +
      cell(116, 120, '#3a2215', '#ef3850', ruby) +
      // Mahkota Raja bersinar di tengah papan dengan animasi .mv
      '<g transform="translate(100 76)"><g class="mv">' +
      '<circle r="24" fill="#ffd447" opacity=".24"/>' +
      crown +
      '</g></g>' +
      at([[36, 18], [164, 18], [80, 56], [122, 98]], glint)
    );
  }

  const panel = STICK + buttons([[134, '#f2c230'], [166, '#ff6552']]);

  Supis.scenes.define('gabung-mahkota', { screen, panel });
})();
