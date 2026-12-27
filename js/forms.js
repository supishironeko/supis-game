/* Form yang dipakai halaman masuk dan halaman akun: kolom isian, validasi, keadaan sibuk, dan pesan server.
   Semua teks dari pengguna atau server ditulis sebagai teks biasa (lewat el), tidak pernah sebagai HTML. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el } = Supis;
  const FAILED = 'Gagal terhubung. Coba lagi sebentar lagi.';
  const SLOW_AFTER = 5000;

  /** Tiap pemeriksaan mengembalikan pesan salah, atau '' bila isinya sudah benar. */
  const CHECKS = {
    username(value) {
      const name = value.trim();
      if (!name) return 'Isi username dulu.';
      if (name.includes('@')) return 'Jangan pakai email. Cukup username bebas, misalnya user123.';
      if (!/^[a-z0-9._]*$/i.test(name)) return 'Hanya huruf, angka, titik, dan garis bawah, tanpa spasi.';
      if (name.length < 3) return 'Username minimal 3 karakter.';
      return name.length > 20 ? 'Username paling panjang 20 karakter.' : '';
    },
    login: (value) => (value.trim() ? '' : 'Isi username dulu.'),
    password: (value) => (value ? '' : 'Isi password.'),
    newPassword(value) {
      if (value.length < 8) return 'Password minimal 8 karakter.';
      if (value.length > 128) return 'Password paling panjang 128 karakter.';
      return /\p{L}/u.test(value) && /\d/.test(value) ? '' : 'Pakai minimal satu huruf dan satu angka.';
    },
  };

  let fieldCount = 0;

  /** Satu kolom isian: label, input, petunjuk, pesan salah, dan tombol lihat untuk password.
      action: tombol kecil di dalam kolom, { label, title, run(input) }.
      tip(value): saran untuk isian yang boleh dikirim tapi mungkin keliru, atau ''. */
  function field({ name, label, check, hint, attrs, action, tip }) {
    const id = 'field-' + name + '-' + (fieldCount += 1);
    const input = el('input', Object.assign({ id, name, required: true, 'aria-describedby': id + '-note' }, attrs));
    const note = el('p', { class: 'field-note', id: id + '-note' }, hint || '');
    const row = el('div', { class: 'field-input' }, input);
    let touched = false;

    function show(problem) {
      const advice = !problem && tip ? tip(input.value) : '';
      note.textContent = problem || advice || hint || '';
      note.classList.toggle('is-bad', Boolean(problem));
      note.classList.toggle('is-tip', Boolean(advice));
      input.setAttribute('aria-invalid', String(Boolean(problem)));
    }

    function validate() {
      touched = true;
      const problem = CHECKS[check](input.value);
      show(problem);
      return !problem;
    }

    if (attrs.type === 'password') {
      const peek = el('button', { class: 'field-action', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Lihat password' }, 'Lihat');
      peek.addEventListener('click', () => {
        const open = input.type === 'password';
        input.type = open ? 'text' : 'password';
        peek.textContent = open ? 'Tutup' : 'Lihat';
        peek.setAttribute('aria-pressed', String(open));
      });
      row.append(peek);
    } else if (action) {
      const button = el('button', { class: 'field-action', type: 'button', 'aria-label': action.title }, action.label);
      button.addEventListener('click', () => {
        action.run(input);
        validate();
      });
      row.append(button);
    }

    input.addEventListener('blur', () => {
      if (input.value) validate();
    });
    input.addEventListener('input', () => {
      if (touched) validate();
      else if (tip) show('');
    });

    return { name, input, validate, show, node: el('div', { class: 'field' }, [el('label', { for: id }, label), row, note]) };
  }

  /** Form dengan validasi, keadaan sibuk, dan pesan server di dekat tombol.
      send(values)  : Promise<{ ok, error? }>
      done(message) : setelah berhasil, message adalah baris pesan di bawah tombol
      blame(error)  : nama kolom yang menyebabkan error server, supaya pesannya muncul di kolom itu */
  function form({ fields, submit, busy, send, done, blame, before, after }) {
    const button = el('button', { class: 'btn btn-primary', type: 'submit' }, submit);
    const message = el('p', { class: 'form-message', role: 'status' });
    const node = el('form', { class: 'form', novalidate: true }, [...(before || []), ...fields.map((item) => item.node), button, message, ...(after || [])]);
    let waiting = false;

    node.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (waiting) return;
      const wrong = fields.filter((item) => !item.validate());
      if (wrong.length) {
        wrong[0].input.focus();
        return;
      }

      waiting = true;
      const values = Object.fromEntries(fields.map((item) => [item.name, item.input.value]));
      fields.forEach((item) => { item.input.readOnly = true; });
      button.setAttribute('aria-disabled', 'true');
      button.textContent = busy;
      message.classList.remove('is-bad');
      message.textContent = '';
      const slow = setTimeout(() => { message.textContent = 'Servernya sedang bangun, tunggu beberapa detik lagi.'; }, SLOW_AFTER);

      let answer;
      try {
        answer = await send(values);
      } catch (err) {
        answer = { ok: false };
      }

      clearTimeout(slow);
      waiting = false;
      fields.forEach((item) => { item.input.readOnly = false; });
      button.removeAttribute('aria-disabled');
      button.textContent = submit;
      message.textContent = '';
      if (answer.ok) {
        Supis.sound.play('coin');
        done(message);
        return;
      }
      const error = answer.error || FAILED;
      const culprit = blame && fields.find((item) => item.name === blame(error));
      if (culprit) {
        culprit.show(error);
        culprit.input.focus();
        return;
      }
      message.classList.add('is-bad');
      message.textContent = error;
    });
    return node;
  }

  /** Tombol untuk aksi yang butuh server: berganti teks selama menunggu, dan error tampil di bawahnya. */
  function serverButton(label, busy, action, className) {
    const button = el('button', { class: className || 'btn', type: 'button' }, label);
    const message = el('p', { class: 'form-message is-bad', role: 'status' });
    button.addEventListener('click', async () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      button.setAttribute('aria-disabled', 'true');
      button.textContent = busy;
      message.textContent = '';
      let answer;
      try {
        answer = await action();
      } catch (err) {
        answer = { ok: false };
      }
      button.removeAttribute('aria-disabled');
      button.textContent = label;
      if (answer && !answer.ok) message.textContent = answer.error || FAILED;
    });
    return { button, message };
  }

  Supis.forms = { field, form, serverButton };
})();
