// GOBBLE RUSH — HUD and screens. One job: everything drawn on top of the
// 3D view — hearts, score, distance-to-freedom bar, stamina, SPOTTED/HIDDEN,
// stage name, messages, title screen and both end screens. All DOM, no canvas.
export const Hud = {
  _els: {},
  _last: {},

  init() {
    const ids = ['stage', 'score', 'hearts', 'distFill', 'distText', 'stamFill',
      'status', 'message', 'title', 'end', 'endTitle', 'endStats', 'muteBtn'];
    for (const id of ids) this._els[id] = document.getElementById(id);
    this._els.muteBtn.addEventListener('click', () => {
      this.onMuteToggle && this.onMuteToggle();
    });
    document.getElementById('startBtn').addEventListener('click', () => {
      this.onStart && this.onStart();
    });
    document.getElementById('restartBtn').addEventListener('click', () => {
      this.onRestart && this.onRestart();
    });
  },

  _set(key, value) {
    if (this._last[key] === value) return;
    this._last[key] = value;
    const el = this._els[key];
    if (el) el.textContent = value;
  },

  showPlay() {
    this._els.title.classList.add('hidden');
    this._els.end.classList.add('hidden');
    this._els.status.style.display = '';
  },

  showTitle() {
    this._els.title.classList.remove('hidden');
    this._els.end.classList.add('hidden');
    this._els.status.style.display = '';
  },

  showEnd(escaped, stats) {
    this._els.end.classList.remove('hidden');
    this._els.title.classList.add('hidden');
    // The end screen speaks for itself; the SPOTTED/HIDDEN badge would lie.
    this._els.status.style.display = 'none';
    this._els.endTitle.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
    this._els.endTitle.className = escaped ? 'escaped' : 'caught';
    this._els.endStats.textContent = stats;
  },

  update({ stage, score, hearts, metresLeft, progress, stamina, spotted, inKitchen }) {
    this._set('stage', stage);
    this._set('score', `SCORE ${score}`);
    const heartStr = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, 3 - hearts));
    this._set('hearts', heartStr);
    this._els.distFill.style.width = `${Math.round(progress * 100)}%`;
    this._set('distText', `${metresLeft} m TO FREEDOM`);
    this._els.stamFill.style.width = `${Math.round(stamina)}%`;
    this._els.stamFill.classList.toggle('low', stamina < 25);
    const status = spotted ? 'SPOTTED!' : 'HIDDEN';
    this._set('status', status);
    this._els.status.className = spotted ? 'spotted' : 'hidden-state';
    this._els.status.classList.toggle('kitchen', inKitchen);
  },

  flash(message, seconds = 2.2) {
    this._els.message.textContent = message;
    this._els.message.classList.add('show');
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => this._els.message.classList.remove('show'), seconds * 1000);
  },

  setMute(muted) {
    this._els.muteBtn.textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  },
};
