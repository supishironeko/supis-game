/* Sambungan langsung antarperangkat (WebRTC) untuk Lawan Teman: pesan cepat, gambar layar, dan suara mic.
   Kontraknya ada di docs/V8.md. Tawaran dan jawaban dititipkan lewat slot battle, dan hanya sinyal terakhir yang ada
   di sana, jadi alamat jaringan dikumpulkan dulu lalu dikirim sekaligus dalam satu sinyal.

   Tuan rumah selalu yang menawarkan. Sinyal: { type: 'offer' | 'answer', from, to, n, sdp }
     from, to : tanda pengenal halaman (peer), berganti bila halamannya dimuat ulang
     n        : nomor percobaan dari tuan rumah, jawaban memakai nomor tawarannya
   Pesan di saluran data: { app: pesan milik battle.js } atau { state: { mic, video } }. */
(function () {
  'use strict';

  const Supis = window.Supis;
  if (Supis.bot) return;

  const SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const GATHER = 2500; // menunggu alamat jaringan terkumpul
  const ANSWER_WAIT = 30000; // jawaban menumpang lewat server, jadi bisa lama
  const CONNECT_WAIT = 15000;
  const LOST_WAIT = 5000; // sambungan yang goyah sering pulih sendiri
  const STEADY = 30000; // setelah bertahan selama ini, hitungan percobaan mulai dari awal
  const DELAYS = [1500, 4000, 10000, 25000];
  const MAX_MESSAGE = 65536;
  const MAX_BUFFER = 1048576;
  const VIDEO_SIDE = 720; // sisi terpanjang gambar layar yang dikirim
  const VIDEO_BITRATE = 700000;

  const TEXT = {
    closed: 'Sambungan langsungnya sudah ditutup.',
    unsupported: 'Browser ini tidak bisa memakai mic di sini.',
    denied: 'Izin mic ditolak. Izinkan mic untuk situs ini di pengaturan browser.',
    missing: 'Mic tidak ditemukan di perangkat ini.',
    busy: 'Mic tidak bisa dinyalakan. Mungkin sedang dipakai aplikasi lain.',
  };

  const Peer = window.RTCPeerConnection;
  const supported = Boolean(Peer && Peer.prototype.addTransceiver && Peer.prototype.createDataChannel && window.MediaStream);

  const validPeer = (value) => typeof value === 'string' && value.length > 0 && value.length <= 64;

  /** Sisakan codec yang pasti ada di semua browser, supaya sinyalnya kecil dan muat di slot. */
  function trimCodecs(transceiver, kind) {
    try {
      const { codecs } = window.RTCRtpReceiver.getCapabilities(kind);
      const keep = codecs.filter(({ mimeType, sdpFmtpLine = '' }) => /^(audio\/opus|video\/(VP8|rtx))$/i.test(mimeType)
        || (/^video\/H264$/i.test(mimeType) && /packetization-mode=1/.test(sdpFmtpLine) && /profile-level-id=42e0/i.test(sdpFmtpLine)));
      if (keep.some(({ mimeType }) => !/rtx$/i.test(mimeType))) transceiver.setCodecPreferences(keep);
    } catch (err) {
      /* browser tanpa pilihan codec memakai semuanya */
    }
  }

  function open({ host, peer, onSignal, onOpen, onClose, onMessage, onVideo, onVoice }) {
    let foe = ''; // peer lawan
    let n = 0; // tuan rumah: nomor percobaan terakhir. Tamu: nomor tawaran terakhir yang diterima
    let tries = 0;
    let timer = 0; // batas waktu atau percobaan berikutnya, hanya milik tuan rumah
    let lostTimer = 0;
    let steadyTimer = 0;
    let line = null; // sambungan yang sedang dipakai: { pc, channel, audio, video, answered, open }
    let closed = false;
    let micTrack = null;
    let micWish = 0; // nomor permintaan mic terakhir
    let videoTrack = null;
    let sound = null; // <audio> untuk suara teman
    let voice = false;
    let videoTimer = 0;
    let videoShown = false;

    const call = (fn, ...args) => {
      if (fn) fn(...args);
    };
    const linked = () => Boolean(line && line.channel.readyState === 'open');

    /* ---------- Membuka dan menutup satu percobaan ---------- */

    function create() {
      const pc = new Peer({ iceServers: SERVERS, bundlePolicy: 'max-bundle' });
      // Nomor salurannya sudah disepakati, jadi kedua sisi membuatnya sendiri.
      const channel = pc.createDataChannel('game', { ordered: true, negotiated: true, id: 0 });
      const mine = { pc, channel, audio: null, video: null, answered: false, open: false };
      line = mine;
      channel.addEventListener('open', () => {
        if (line === mine) opened(mine);
      });
      channel.addEventListener('close', () => {
        if (line === mine) lost();
      });
      channel.addEventListener('message', (event) => {
        if (line === mine) received(event.data);
      });
      pc.addEventListener('connectionstatechange', () => {
        if (line !== mine) return;
        clearTimeout(lostTimer);
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost();
        else if (pc.connectionState === 'disconnected') lostTimer = setTimeout(lost, LOST_WAIT);
      });
      return mine;
    }

    /** Tutup percobaan sekarang tanpa menjadwalkan yang baru. */
    function drop() {
      clearTimeout(timer);
      clearTimeout(lostTimer);
      clearTimeout(steadyTimer);
      const old = line;
      line = null;
      if (!old) return;
      hideVideo();
      setVoice(false);
      old.pc.close();
      if (old.open) call(onClose);
    }

    /** Sambungan putus atau gagal. Tamu cukup menunggu tawaran berikutnya. */
    function lost() {
      drop();
      retry();
    }

    function retry() {
      clearTimeout(timer);
      if (closed || !host || !foe || tries > DELAYS.length) return;
      timer = setTimeout(offer, tries ? DELAYS[tries - 1] : 0);
    }

    function opened(mine) {
      clearTimeout(timer);
      mine.open = true;
      steadyTimer = setTimeout(() => {
        tries = 0;
      }, STEADY);
      tellState();
      tune(mine);
      call(onOpen);
    }

    /** Tunggu semua alamat jaringan terkumpul, paling lama GATHER. */
    function gathered(pc) {
      return new Promise((done) => {
        if (pc.iceGatheringState === 'complete') {
          done();
          return;
        }
        const limit = setTimeout(done, GATHER);
        pc.addEventListener('icegatheringstatechange', () => {
          if (pc.iceGatheringState !== 'complete') return;
          clearTimeout(limit);
          done();
        });
      });
    }

    const signalOf = (pc, number) => ({ type: pc.localDescription.type, from: peer, to: foe, n: number, sdp: pc.localDescription.sdp });

    /* ---------- Tuan rumah menawarkan, tamu menjawab ---------- */

    async function offer() {
      drop();
      if (closed) return;
      tries += 1;
      n += 1;
      const number = n;
      let mine = null;
      try {
        mine = create();
        mine.audio = mine.pc.addTransceiver('audio', { direction: 'sendrecv' });
        mine.video = mine.pc.addTransceiver('video', { direction: 'sendrecv' });
        trimCodecs(mine.audio, 'audio');
        trimCodecs(mine.video, 'video');
        attachTracks(mine);
        await mine.pc.setLocalDescription(await mine.pc.createOffer());
        await gathered(mine.pc);
        if (line !== mine) return;
        timer = setTimeout(lost, ANSWER_WAIT);
        call(onSignal, signalOf(mine.pc, number));
      } catch (err) {
        if (line === mine) lost();
      }
    }

    async function answer(signal) {
      drop();
      n = signal.n;
      let mine = null;
      try {
        mine = create();
        await mine.pc.setRemoteDescription({ type: 'offer', sdp: signal.sdp });
        if (line !== mine) return;
        for (const item of mine.pc.getTransceivers()) {
          const { kind } = item.receiver.track;
          if (mine[kind]) continue;
          mine[kind] = item;
          item.direction = 'sendrecv'; // supaya mic dan gambar layar nanti tinggal dipasang, tanpa tawar-menawar lagi
        }
        attachTracks(mine);
        await mine.pc.setLocalDescription(await mine.pc.createAnswer());
        await gathered(mine.pc);
        if (line === mine) call(onSignal, signalOf(mine.pc, signal.n));
      } catch (err) {
        if (line === mine) drop();
      }
    }

    async function accept(signal) {
      const mine = line;
      mine.answered = true; // jawaban yang sama terbaca berulang di slot
      try {
        await mine.pc.setRemoteDescription({ type: 'answer', sdp: signal.sdp });
        if (line !== mine || mine.open) return;
        clearTimeout(timer);
        timer = setTimeout(lost, CONNECT_WAIT);
      } catch (err) {
        if (line === mine) lost();
      }
    }

    function meet(next) {
      if (closed || !validPeer(next) || next === foe) return;
      foe = next; // teman baru datang, atau halamannya dimuat ulang
      tries = 0;
      if (!host) n = 0;
      drop();
      retry();
    }

    function signal(sig) {
      if (closed || !sig || typeof sig !== 'object' || sig.to !== peer || sig.from !== foe || !foe) return;
      if (!Number.isInteger(sig.n) || typeof sig.sdp !== 'string') return;
      if (host && sig.type === 'answer' && line && sig.n === n && !line.answered && line.pc.signalingState === 'have-local-offer') accept(sig);
      if (!host && sig.type === 'offer' && sig.n > n) answer(sig);
    }

    /* ---------- Pesan ---------- */

    function post(message) {
      if (!linked() || line.channel.bufferedAmount > MAX_BUFFER) return false;
      try {
        line.channel.send(JSON.stringify(message));
        return true;
      } catch (err) {
        return false;
      }
    }

    function received(data) {
      if (typeof data !== 'string' || data.length > MAX_MESSAGE) return;
      let message = null;
      try {
        message = JSON.parse(data);
      } catch (err) {
        return;
      }
      if (!message || typeof message !== 'object') return;
      if (message.app && typeof message.app === 'object') call(onMessage, message.app);
      else if (message.state && typeof message.state === 'object') {
        setVoice(message.state.mic === true);
        if (message.state.video === true) watchVideo();
        else hideVideo();
      }
    }

    const tellState = () => post({ state: { mic: Boolean(micTrack), video: Boolean(videoTrack) } });

    /* ---------- Suara dan gambar ---------- */

    function attachTracks(mine) {
      if (mine.audio) mine.audio.sender.replaceTrack(micTrack).catch(() => {});
      if (mine.video) mine.video.sender.replaceTrack(videoTrack).catch(() => {});
    }

    /** Gambar layar tidak perlu setajam aslinya, supaya kuota dan baterai HP hemat. */
    function tune(mine) {
      if (!videoTrack || !mine.video) return;
      try {
        const { sender } = mine.video;
        const { width = 0, height = 0 } = videoTrack.getSettings();
        const settings = sender.getParameters();
        if (!settings.encodings || !settings.encodings.length) return;
        settings.encodings[0].maxBitrate = VIDEO_BITRATE;
        settings.encodings[0].scaleResolutionDownBy = Math.max(1, Math.max(width, height) / VIDEO_SIDE);
        sender.setParameters(settings).catch(() => {});
      } catch (err) {
        /* tetap terkirim dengan ukuran aslinya */
      }
    }

    /** Suara teman hanya diputar selama micnya menyala. */
    function setVoice(on) {
      if (on === voice) return;
      voice = on;
      if (on && line && line.audio) {
        if (!sound) {
          sound = document.createElement('audio');
          sound.autoplay = true;
          sound.hidden = true;
          document.body.append(sound);
        }
        sound.srcObject = new MediaStream([line.audio.receiver.track]);
        playSound();
      } else if (sound) {
        sound.srcObject = null;
      }
      call(onVoice, on);
    }

    function playSound() {
      if (!sound || !sound.srcObject) return;
      const started = sound.play();
      if (started) started.catch(() => {
        // Browser menunggu sentuhan pemain sebelum boleh bersuara.
        const again = () => {
          window.removeEventListener('pointerdown', again);
          window.removeEventListener('keydown', again);
          playSound();
        };
        window.addEventListener('pointerdown', again);
        window.addEventListener('keydown', again);
      });
    }

    /** Laporkan gambar teman setelah gambarnya benar-benar datang. Event track saja belum menjamin itu. */
    function watchVideo() {
      const mine = line;
      if (videoTimer || videoShown || !mine || !mine.video) return;
      videoTimer = setInterval(async () => {
        let frames = 0;
        try {
          (await mine.video.receiver.getStats()).forEach((item) => {
            if (item.type === 'inbound-rtp') frames = item.framesDecoded || item.framesReceived || 0;
          });
        } catch (err) {
          return;
        }
        if (!frames || !videoTimer || line !== mine) return;
        clearInterval(videoTimer);
        videoTimer = 0;
        videoShown = true;
        call(onVideo, new MediaStream([mine.video.receiver.track]));
      }, 300);
    }

    function hideVideo() {
      clearInterval(videoTimer);
      videoTimer = 0;
      if (!videoShown) return;
      videoShown = false;
      call(onVideo, null);
    }

    function setVideo(track) {
      if (closed) return;
      videoTrack = track || null;
      if (line) {
        attachTracks(line);
        tune(line);
      }
      tellState();
    }

    function releaseMic() {
      if (!micTrack) return;
      micTrack.onended = null;
      micTrack.stop();
      micTrack = null;
    }

    async function setMic(on) {
      micWish += 1;
      const wish = micWish;
      if (!on) {
        releaseMic();
        if (line) attachTracks(line);
        tellState();
        return { ok: true };
      }
      if (closed) return { ok: false, error: TEXT.closed };
      if (micTrack) return { ok: true };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { ok: false, error: TEXT.unsupported };
      let track = null;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        [track] = stream.getAudioTracks();
      } catch (err) {
        const name = err && err.name;
        return { ok: false, error: name === 'NotAllowedError' || name === 'SecurityError' ? TEXT.denied : name === 'NotFoundError' ? TEXT.missing : TEXT.busy };
      }
      if (closed || wish !== micWish) {
        track.stop(); // sudah dimatikan lagi, atau battle ditutup, selagi izinnya ditanyakan
        return closed ? { ok: false, error: TEXT.closed } : { ok: true };
      }
      micTrack = track;
      track.onended = () => setMic(false); // mic dicabut
      if (line) attachTracks(line);
      tellState();
      return { ok: true };
    }

    /* ---------- Halaman ditutup atau internet kembali ---------- */

    const leaving = () => {
      if (line) lost(); // teman langsung tahu, tidak menunggu sambungannya habis waktu
    };
    const online = () => {
      if (!host || linked()) return;
      tries = 0;
      if (!line) retry();
    };
    window.addEventListener('pagehide', leaving);
    window.addEventListener('online', online);

    function close() {
      if (closed) return;
      closed = true;
      micWish += 1;
      window.removeEventListener('pagehide', leaving);
      window.removeEventListener('online', online);
      releaseMic();
      drop();
      videoTrack = null;
      if (sound) sound.remove();
      sound = null;
    }

    return {
      meet,
      signal,
      send: (message) => post({ app: message }),
      setMic,
      setVideo,
      close,
      get connected() { return linked(); },
      get mic() { return Boolean(micTrack); },
    };
  }

  Supis.rtc = { supported, open };
})();
