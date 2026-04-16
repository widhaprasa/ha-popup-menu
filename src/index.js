import './popup-menu.js';
import { getHass, lovelaceView, provideHass } from './helpers.js';

const state = {
  popup: null,
  position: { x: 0, y: 0 },
};

function trackPointer(event) {
  state.position.x = event.type === 'touchstart' ? event.touches[0].clientX : event.clientX;
  state.position.y = event.type === 'touchstart' ? event.touches[0].clientY : event.clientY;
}

function clearPopup(popup) {
  if (state.popup === popup) {
    state.popup = null;
  }
}

document.addEventListener('touchstart', trackPointer, false);
document.addEventListener('mousedown', trackPointer, false);

document.body.addEventListener('ll-custom', (event) => {
  if (!event.detail || !event.detail.popup_menu) {
    return;
  }

  window.popup_menu(event.detail.popup_menu);
});

window.popup_menu = (config) => {
  if (!config || typeof config !== 'object') {
    return;
  }

  if (state.popup) {
    state.popup.close();
  }

  const popup = document.createElement('popup-menu');
  const view = lovelaceView();

  popup.hass = getHass();
  popup.config = config;
  popup.position = { ...state.position };

  provideHass(popup);
  popup.display(view, state.position.x, state.position.y);
  popup.addEventListener('closing', () => clearPopup(popup));
  popup.addEventListener('closed', () => clearPopup(popup));

  state.popup = popup;
  return popup;
};
