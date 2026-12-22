import { TOOLS } from './tools.js';

const get = (id) => document.getElementById(id);

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Everything drawn over the game with HTML. Only touches the page when a value changes. */
export class Hud {
  constructor() {
    this.shown = {};
    this.slots = TOOLS.map((tool, index) => {
      const slot = document.createElement('li');
      slot.innerHTML = `<kbd>${index + 1}</kbd><span class="tool"></span><span class="left"></span>`;
      slot.querySelector('.tool').textContent = tool.name;
      get('tools').append(slot);
      return slot;
    });
  }

  #changed(key, value) {
    if (this.shown[key] === value) return false;
    this.shown[key] = value;
    return true;
  }

  setStains(stains) {
    const left = stains.filter((stain) => !stain.done);
    if (!this.#changed('left', left.map((stain) => stains.indexOf(stain)).join())) return;
    get('stains-left').textContent = left.length;
    get('stains-label').textContent = left.length === 1 ? 'stain left' : 'stains left';
    get('progress-fill').style.transform = `scaleX(${1 - left.length / stains.length})`;
    get('progress').setAttribute('aria-valuemax', stains.length);
    get('progress').setAttribute('aria-valuenow', stains.length - left.length);
    TOOLS.forEach((tool, index) => {
      const count = left.filter((stain) => stain.kind === tool.cleans).length;
      this.slots[index].querySelector('.left').textContent = count ? `${tool.dirt}: ${count} left` : `${tool.dirt}: all clean`;
      this.slots[index].classList.toggle('clear', count === 0);
    });
  }

  setTool(index) {
    if (!this.#changed('tool', index)) return;
    this.slots.forEach((slot, i) => slot.classList.toggle('selected', i === index));
  }

  /** The line under the crosshair, and how clean the stain being aimed at is. */
  setAim(hint, progress) {
    if (this.#changed('hint', hint)) get('hint').textContent = hint;
    const percent = progress === null ? null : Math.floor(progress * 100);
    if (this.#changed('percent', percent)) {
      get('aim').hidden = percent === null;
      get('aim-fill').style.transform = `scaleX(${(percent ?? 0) / 100})`;
    }
  }

  /** @param screen 'start', 'paused', 'won', or null while playing */
  showScreen(screen) {
    document.body.classList.toggle('playing', screen === null);
    for (const name of ['start', 'paused', 'won']) get(name).hidden = name !== screen;
    this.setNotice('');
  }

  setNotice(text) {
    for (const element of document.querySelectorAll('.notice')) element.textContent = text;
  }

  setFinishTime(seconds) {
    get('finish-time').textContent = formatTime(seconds);
  }
}
