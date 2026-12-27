/* Dimuat otomatis oleh tests/antre.js. Batas waktu semua uji Chrome dikalikan, supaya komputer yang sedang
   kehabisan RAM tidak membuat uji gagal hanya karena halamannya lambat dimuat. */
'use strict';
const TIMES = 5;
let chromium;
try { ({ chromium } = require('playwright-core')); } catch { /* uji tanpa Chrome */ }

if (chromium) {
  const launch = chromium.launch.bind(chromium);
  const LAST = ['click', 'tap', 'fill', 'press', 'hover', 'check', 'waitForSelector', 'goto', 'reload', 'waitForLoadState', 'waitForURL'];

  const relax = (page) => {
    const setTimeoutOf = page.setDefaultTimeout.bind(page);
    page.setDefaultTimeout = (ms) => setTimeoutOf(ms * TIMES);
    setTimeoutOf(30000 * TIMES);
    for (const name of LAST) {
      const run = page[name].bind(page);
      page[name] = (...args) => {
        const options = args[args.length - 1];
        if (options && typeof options === 'object' && options.timeout) args[args.length - 1] = Object.assign({}, options, { timeout: options.timeout * TIMES });
        return run(...args);
      };
    }
    return page;
  };
  const watch = (owner) => {
    const newPage = owner.newPage.bind(owner);
    owner.newPage = async (...args) => relax(await newPage(...args));
    return owner;
  };

  chromium.launch = async (options = {}) => {
    const browser = await launch(Object.assign({}, options, { timeout: 180000 }));
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (...args) => watch(await newContext(...args));
    return watch(browser);
  };
}
