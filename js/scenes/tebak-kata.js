/* Tebak Kata • gambar kabinet: burung hantu pustakawan di atas buku raksasa, ubin huruf melayang di langit senja. */
(function () {
  'use strict';

  const { scenes } = window.Supis;
  const { WIDE, at, buttons } = scenes.kit;

  const BINTANG = '<path d="M0-3.4l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z"/>';
  const ISI = { hijau: ['#6fd189', '#2f8a4a', '#17532a', '#fff'], kuning: ['#ffe07a', '#eda81f', '#8d5a06', '#3b2500'], abu: ['#a2abb5', '#646d78', '#3b424b', '#fff'] };

  function ubin(x, y, s, putar, huruf, warna) {
    const [, , tepi, teks] = ISI[warna];
    const lambang = warna === 'hijau' ? '<path d="M' + s * 0.17 + ' ' + -s * 0.31 + 'l' + s * 0.06 + ' ' + s * 0.07 + ' ' + s * 0.12 + ' ' + -s * 0.14 + '" fill="none" stroke="#fff" stroke-width="' + s * 0.055 + '" stroke-linecap="round"/>' : '';
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + putar + ')">' +
      '<rect x="' + -s / 2 + '" y="' + (-s / 2 + s * 0.09) + '" width="' + s + '" height="' + s + '" rx="' + s * 0.16 + '" fill="' + tepi + '"/>' +
      '<rect x="' + -s / 2 + '" y="' + -s / 2 + '" width="' + s + '" height="' + s + '" rx="' + s * 0.16 + '" fill="url(#tk-' + warna + ')" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>' +
      '<path d="M' + -s * 0.42 + ' ' + -s * 0.36 + 'h' + s * 0.5 + 'l' + -s * 0.42 + ' ' + s * 0.6 + 'z" fill="#fff" opacity=".18"/>' +
      '<text y="' + s * 0.24 + '" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="800" font-size="' + s * 0.66 + '" fill="' + teks + '">' + huruf + '</text>' + lambang + '</g>';
  }

  function screen() {
    const gradien = Object.keys(ISI).map((n) => '<linearGradient id="tk-' + n + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ISI[n][0] + '"/><stop offset="1" stop-color="' + ISI[n][1] + '"/></linearGradient>').join('');
    return (
      '<defs><linearGradient id="tk-langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123b4a"/><stop offset=".55" stop-color="#3f8f7c"/><stop offset="1" stop-color="#ffd98a"/></linearGradient>' + gradien + '</defs>' +
      '<rect ' + WIDE + ' fill="url(#tk-langit)"/>' +
      '<g fill="#fff6cf" opacity=".85">' + at([[22, 20], [58, 10], [112, 14], [176, 24], [188, 62], [12, 66], [-40, 30], [240, 34], [-70, 70], [268, 80]], BINTANG) + '</g>' +
      '<circle cx="100" cy="86" r="50" fill="#fff0b8" opacity=".55"/>' +
      '<path d="M-120 116q40-22 90-8t100-6 110 6 140-10v70h-440z" fill="#2c6b52"/><path d="M-120 130q60-14 120-4t110-4 210 2v44h-440z" fill="#1c4a3a"/>' +
      // buku raksasa
      '<g><path d="M30 148q34-16 70-4 36-12 70 4v-16q-34-16-70-4-36-12-70 4z" fill="#8c2f24"/><path d="M36 140q32-14 64-3 32-11 64 3v-12q-32-14-64-3-32-11-64 3z" fill="#fff7e2" stroke="#d8bf8e" stroke-width="1.5"/><path d="M100 126v11M48 133q22-6 44 0M108 133q22-6 44 0" fill="none" stroke="#c8ab74" stroke-width="1.5"/></g>' +
      // burung hantu
      '<g transform="translate(100 128)" stroke-linejoin="round">' +
      '<g fill="#7a4a26"><ellipse cx="-25" cy="-26" rx="9" ry="20" transform="rotate(14 -25 -26)"/><ellipse cx="25" cy="-26" rx="9" ry="20" transform="rotate(-14 25 -26)"/></g>' +
      '<g fill="#f2a83b"><ellipse cx="-10" cy="0" rx="7" ry="3.5"/><ellipse cx="10" cy="0" rx="7" ry="3.5"/></g>' +
      '<path d="M-25-50l2-19 16 8h14l16-8 2 19q4 50-25 51-29-1-25-51z" fill="#9a6236"/><ellipse cy="-22" rx="17" ry="20" fill="#f4dcb0"/>' +
      '<path d="M-9-28q4 5 8 0m2 0q4 5 8 0M-14-20q4 5 8 0m2 0q4 5 8 0m2 0q4 5 8 0M-9-12q4 5 8 0m2 0q4 5 8 0" fill="none" stroke="#c9985c" stroke-width="2" stroke-linecap="round"/>' +
      '<g fill="#fff4d6" stroke="#e0a63f" stroke-width="2.4"><circle cx="-11" cy="-48" r="11.5"/><circle cx="11" cy="-48" r="11.5"/></g>' +
      '<g class="mv" fill="#33200f"><circle cx="-10" cy="-49" r="6.4"/><circle cx="12" cy="-49" r="6.4"/><g fill="#fff"><circle cx="-12" cy="-51.5" r="2.2"/><circle cx="10" cy="-51.5" r="2.2"/></g></g>' +
      '<path d="M-4-43h8l-4 8z" fill="#f2a83b"/>' +
      '<path d="M-14-66h28l-2-8h-24z" fill="#22314f"/><path d="M0-84l26 9-26 9-26-9z" fill="#2f4470"/><path d="M0-75l20 2v10" fill="none" stroke="#ffd35c" stroke-width="2"/><circle cx="20" cy="-61" r="2.6" fill="#ffd35c"/></g>' +
      ubin(30, 50, 32, -10, 'K', 'hijau') + ubin(64, 26, 28, 7, 'A', 'kuning') + ubin(136, 26, 28, -7, 'T', 'abu') + ubin(170, 50, 32, 10, 'A', 'hijau')
    );
  }

  scenes.define('tebak-kata', { screen, panel: buttons([[60, '#57b26c'], [92, '#ffd35c'], [124, '#8b939c'], [156, 'var(--surface)']]) });
})();
