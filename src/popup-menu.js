import { LitElement, html, css } from 'lit';
import {
  brightnessPercentToValue,
  brightnessValueToPercent,
  callService,
  brightnessGradientFromRgb,
  clamp,
  fireEvent,
  hsColorToRgb,
  hsvToRgb,
  rgbArrayToHex,
  rgbArrayToHsv,
  stateHsColor,
  stateRgbColor,
  toggleEntity,
} from './helpers.js';
import { renderToggleListPopup } from './types/toggle-list.js';
import { renderLightBrightnessPopup } from './types/light-brightness.js';
import { renderLightRgbPopup } from './types/light-rgb.js';

class PopupMenu extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      config: { type: Object },
      position: { type: Object },
      closing: { type: Boolean, reflect: true },
    };
  }

  static get styles() {
    return css`
    @keyframes popup-in {
      from {
        opacity: 0;
        transform: translateY(6px) scale(0.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @keyframes popup-out {
      from {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      to {
        opacity: 0;
        transform: translateY(4px) scale(0.98);
      }
    }

    :host {
      position: fixed;
      inset: 0;
      z-index: 999;
      pointer-events: none;
      --popup-radius: 16px;
      --popup-padding: 8px;
      --popup-gap: 3px;
      --popup-bg: var(--ha-card-background, var(--card-background-color));
      --popup-border: rgba(var(--rgb-primary-text-color), 0.08);
      --popup-text: var(--primary-text-color);
      --popup-muted: var(--secondary-text-color);
      --popup-accent: rgb(var(--rgb-state-light, var(--rgb-primary-color)));
      --popup-shadow: 0 18px 48px rgba(0, 0, 0, 0.2);
      --popup-row-bg: rgba(var(--rgb-primary-text-color), 0.035);
      --popup-row-active-bg: rgba(var(--rgb-primary-text-color), 0.055);
      --popup-row-border: transparent;
      --popup-track: rgba(var(--rgb-primary-text-color), 0.14);
      font-family: inherit;
    }

    :host([closing]) {
      pointer-events: none;
    }

    :host([closing]) .panel {
      animation: popup-out 120ms ease-in forwards;
    }

    .shade {
      position: fixed;
      inset: 0;
      pointer-events: auto;
      background: transparent;
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      padding: 4px 8px 8px;
    }

    .title {
      margin: 0;
      font-size: 0.9rem;
      font-weight: 600;
    }

    .panel {
      position: fixed;
      --popup-pointer-x: 50%;
      width: min(calc(100vw - 24px), 280px);
      min-width: 220px;
      max-width: min(280px, calc(100vw - 24px));
      display: grid;
      gap: var(--popup-gap);
      pointer-events: auto;
      padding: var(--popup-padding);
      color: var(--popup-text);
      background: var(--popup-bg);
      border: 1px solid var(--popup-border);
      border-radius: var(--popup-radius);
      box-shadow: var(--popup-shadow);
      animation: popup-in 140ms ease-out;
    }

    .panel.auto-width {
      width: fit-content;
      min-width: 0;
      max-width: min(calc(100vw - 20px), 320px);
    }

    .panel.theme-light {
      --popup-bg: #ffffff;
      --popup-border: rgba(15, 23, 42, 0.1);
      --popup-text: rgb(15, 23, 42);
      --popup-muted: rgba(15, 23, 42, 0.68);
      --popup-accent: rgb(59, 130, 246);
      --popup-shadow: 0 18px 48px rgba(15, 23, 42, 0.18);
      --popup-row-bg: rgba(15, 23, 42, 0.04);
      --popup-row-active-bg: rgba(15, 23, 42, 0.08);
      --popup-track: rgba(15, 23, 42, 0.16);
    }

    .panel.theme-dark {
      --popup-bg: rgb(24, 28, 36);
      --popup-border: rgba(255, 255, 255, 0.08);
      --popup-text: rgb(255, 255, 255);
      --popup-muted: rgba(255, 255, 255, 0.78);
      --popup-accent: rgb(125, 211, 252);
      --popup-shadow: 0 18px 48px rgba(0, 0, 0, 0.36);
      --popup-row-bg: rgba(255, 255, 255, 0.05);
      --popup-row-active-bg: rgba(255, 255, 255, 0.1);
      --popup-track: rgba(255, 255, 255, 0.16);
    }

    .panel.theme-transparent {
      --popup-bg: transparent;
      --popup-border: transparent;
      --popup-text: rgb(255, 255, 255);
      --popup-muted: rgba(255, 255, 255, 0.78);
      --popup-accent: rgb(125, 211, 252);
      --popup-shadow: none;
      --popup-row-bg: transparent;
      --popup-row-active-bg: transparent;
      --popup-row-border: transparent;
      --popup-track: rgba(255, 255, 255, 0.18);
    }

    .panel.theme-transparent::before,
    .panel.theme-transparent::after {
      display: none;
    }

    .panel.position-bottom-left,
    .panel.position-top-left {
      --popup-pointer-x: calc(100% - 22px);
    }

    .panel.position-bottom-right,
    .panel.position-top-right {
      --popup-pointer-x: 22px;
    }

    .panel::before,
    .panel::after {
      content: '';
      position: absolute;
      left: var(--popup-pointer-x);
      width: 14px;
      height: 14px;
      border-radius: 2px;
      transform: translateX(-50%) rotate(45deg);
      pointer-events: none;
    }

    .panel::before {
      top: -8px;
      z-index: 0;
      background: var(--popup-bg);
      border-left: 1px solid var(--popup-border);
      border-top: 1px solid var(--popup-border);
    }

    .panel::after {
      top: -7px;
      z-index: 1;
      background: var(--popup-bg);
    }

    .panel.position-top-center::before,
    .panel.position-top-left::before,
    .panel.position-top-right::before {
      top: auto;
      bottom: -8px;
      border-top: none;
      border-left: none;
      border-right: 1px solid var(--popup-border);
      border-bottom: 1px solid var(--popup-border);
    }

    .panel.position-top-center::after,
    .panel.position-top-left::after,
    .panel.position-top-right::after {
      top: auto;
      bottom: -7px;
    }

    .rows,
    .controls {
      display: grid;
      gap: 4px;
    }

    .row,
    .control {
      display: grid;
      gap: 4px;
      padding: 9px 10px;
      border-radius: 12px;
      background: var(--popup-row-bg);
      border: 1px solid var(--popup-row-border);
    }

    .row.active,
    .control.active {
      background: var(--popup-row-active-bg);
    }

    .panel.theme-transparent .row,
    .panel.theme-transparent .control {
      box-shadow: none;
    }

    .control.compact-light {
      padding: 8px 9px;
    }

    .row {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 10px;
    }

    .row-main {
      min-width: 0;
    }

    .row-label {
      overflow: hidden;
      font-size: 0.95rem;
      font-weight: 600;
      line-height: 1.2;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .panel.auto-width .row {
      grid-template-columns: max-content auto;
    }

    .panel.auto-width .row-main {
      min-width: 0;
      max-width: 100%;
    }

    .panel.auto-width .row-label {
      max-width: min(220px, calc(100vw - 100px));
    }

    .slider-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .slider-value {
      margin-left: auto;
      flex: none;
      color: var(--popup-muted);
      font-size: 0.72rem;
      line-height: 1;
      text-align: right;
    }

    .brightness-slider {
      inline-size: 100%;
      min-inline-size: 180px;
      --control-slider-color: var(--popup-accent);
      --control-slider-background: var(--popup-accent);
      --control-slider-background-opacity: 0.18;
      --control-slider-thickness: 28px;
      --control-slider-border-radius: 999px;
      --control-slider-tooltip-font-size: 0.75rem;
    }

    .control.color-control,
    .control.brigthness-control {
      gap: 8px;
    }

    .control.color-control .brightness-slider,
    .control.color-control .color-wheel {
      inline-size: min(220px, calc(100vw - 80px));
      justify-self: center;
    }

    .color-wheel {
      display: block;
      min-block-size: 180px;
      max-block-size: 220px;
      aspect-ratio: 1;
    }

    .toggle-row {
      padding: 7px 8px;
      border-radius: 10px;
      gap: 8px;
    }

    .toggle-row .row-label {
      font-size: 0.9rem;
      line-height: 1.1;
    }

    .row-switch {
      flex: none;
      justify-self: end;
      inline-size: 46px;
      --control-switch-thickness: 24px;
      --control-switch-border-radius: 999px;
      --control-switch-padding: 2px;
      --control-switch-on-color: var(--popup-accent);
      --control-switch-off-color: var(--popup-track);
      --control-switch-background-opacity: 0.24;
      --mdc-icon-size: 14px;
    }

    .empty {
      padding: 8px;
      border-radius: 10px;
      border: 1px dashed var(--popup-row-border);
      color: var(--popup-muted);
      font-size: 0.75rem;
      text-align: center;
    }
    `;
  }

  constructor() {
    super();
    this.hass = null;
    this.config = {};
    this.position = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this.closing = false;
    this._brightnessDraft = null;
    this._hsColorDraft = null;
    this._lightUpdateTimer = null;
    this._onKeyDown = this._handleKeyDown.bind(this);
    this.close = this.close.bind(this);
    this.handleBrightnessSliderMove = this.handleBrightnessSliderMove.bind(this);
    this.handleBrightnessSliderChange = this.handleBrightnessSliderChange.bind(this);
    this.handleHsColorChange = this.handleHsColorChange.bind(this);
    this.handleHsColorCursorMove = this.handleHsColorCursorMove.bind(this);
    this.handlePopupToggle = this.handlePopupToggle.bind(this);
    this.handleToggleChange = this.handleToggleChange.bind(this);
    this._stopPropagation = this._stopPropagation.bind(this);
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('keydown', this._onKeyDown);
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this._onKeyDown);
    if (this._lightUpdateTimer) {
      clearTimeout(this._lightUpdateTimer);
      this._lightUpdateTimer = null;
    }
    super.disconnectedCallback();
  }

  updated(changedProperties) {
    if (changedProperties.has('position') || changedProperties.has('config')) {
      this.updateComplete.then(() => this._setPosition());
    }
  }

  render() {
    const theme = this.getPopupTheme();
    const popupPosition = this.getPopupPosition();
    const widthMode = this.getWidthMode();
    const panelStyle = this.getPanelStyle();

    return html`
      <div class="shade" @click=${this.close}></div>
      <div class="panel position-${popupPosition} ${widthMode === 'auto' ? 'auto-width' : ''} ${theme !== 'auto' ? `theme-${theme}` : ''}" style=${panelStyle} @click=${this._stopPropagation}>
        ${this._renderHeader()}
        ${this._renderBody()}
      </div>
    `;
  }

  display(view, x, y) {
    this.position = { x, y };
    (view || document.body).append(this);
  }

  close() {
    if (this.closing) {
      return;
    }

    this.closing = true;
    fireEvent(this, 'closing');
    window.setTimeout(() => {
      this.remove();
      fireEvent(this, 'closed');
    }, 130);
  }

  _renderHeader() {
    if (!this.config.title) {
      return null;
    }

    return html`
      <div class="header">
        <div>
          <p class="title">${this.config.title}</p>
        </div>
      </div>
    `;
  }

  _renderBody() {
    switch (this.config.type) {
      case 'toggle-list':
        return renderToggleListPopup(this);
      case 'light-brightness':
        return renderLightBrightnessPopup(this);
      case 'light-rgb':
        return renderLightRgbPopup(this);
      default:
        return html`<div class="empty">Unsupported popup type.</div>`;
    }
  }

  getPopupTheme() {
    const theme = this.config && this.config.theme;
    if (theme === 'light' || theme === 'dark' || theme === 'transparent') {
      return theme;
    }

    return 'auto';
  }

  getPopupPosition() {
    const popupPosition = this.config && this.config.position;
    const allowed = [
      'bottom-center',
      'bottom-left',
      'bottom-right',
      'top-center',
      'top-left',
      'top-right',
    ];

    if (allowed.includes(popupPosition)) {
      return popupPosition;
    }

    return 'bottom-center';
  }

  getWidthMode() {
    if (!this.config || this.config.width === undefined || this.config.width === null) {
      return 'auto';
    }

    if (this.config.width === 'auto') {
      return 'auto';
    }

    return 'fixed';
  }

  getPanelStyle() {
    const widthValue = this.getCustomWidth();
    return widthValue ? `width: min(calc(100vw - 20px), ${widthValue}); min-width: ${widthValue}; max-width: min(calc(100vw - 20px), ${widthValue});` : '';
  }

  getCustomWidth() {
    if (!this.config || this.config.width === undefined || this.config.width === null) {
      return null;
    }

    if (this.config.width === 'auto') {
      return null;
    }

    if (typeof this.config.width === 'number' && Number.isFinite(this.config.width)) {
      return `${Math.max(120, this.config.width)}px`;
    }

    if (typeof this.config.width === 'string') {
      const trimmed = this.config.width.trim();
      if (/^\d+$/.test(trimmed)) {
        return `${Math.max(120, Number(trimmed))}px`;
      }

      if (/^\d+px$/.test(trimmed)) {
        return `${Math.max(120, Number(trimmed.replace('px', '')))}px`;
      }
    }

    return null;
  }

  getState(entityId) {
    return this.hass && this.hass.states ? this.hass.states[entityId] : null;
  }

  getCurrentBrightnessPercent(stateObj) {
    if (this._brightnessDraft !== null) {
      return this._brightnessDraft;
    }

    return brightnessValueToPercent(stateObj.attributes.brightness || 255);
  }

  getCurrentHsColor(stateObj) {
    if (this._hsColorDraft) {
      return this._hsColorDraft;
    }

    return stateHsColor(stateObj);
  }

  getRgbBrightnessSliderStyle(stateObj) {
    const sliderRgb = this._hsColorDraft ? hsColorToRgb(this._hsColorDraft) : stateRgbColor(stateObj);
    const sliderColor = rgbArrayToHex(sliderRgb);
    const gradient = brightnessGradientFromRgb(sliderRgb);
    return `--control-slider-color: ${sliderColor}; --control-slider-background: ${sliderColor}; --gradient: ${gradient};`;
  }

  getRgbToggleStyle(stateObj) {
    const toggleColor = rgbArrayToHex(hsColorToRgb(this.getCurrentHsColor(stateObj)));
    return `--control-switch-on-color: ${toggleColor};`;
  }

  getBrightnessOnlySliderStyle() {
    return '--control-slider-color: var(--state-light-on-color, var(--state-light-active-color, var(--state-active-color))); --control-slider-background: var(--state-light-on-color, var(--state-light-active-color, var(--state-active-color)));';
  }

  getHaBrightnessToggleStyle(stateObj) {
    const rgbColor = stateObj && stateObj.attributes ? stateObj.attributes.rgb_color : null;

    if (Array.isArray(rgbColor) && rgbColor.length >= 3) {
      const hsvColor = rgbArrayToHsv(rgbColor);

      if (hsvColor[1] < 0.4) {
        if (hsvColor[1] < 0.1) {
          hsvColor[2] = 225;
        } else {
          hsvColor[1] = 0.4;
        }
      }

      const color = rgbArrayToHex(hsvToRgb(hsvColor));
      return `--control-switch-on-color: ${color};`;
    }

    return '--control-switch-on-color: var(--state-light-on-color, var(--state-light-active-color, var(--state-active-color)));';
  }

  getHaBrightnessSliderStyle(stateObj) {
    const rgbColor = stateObj && stateObj.attributes ? stateObj.attributes.rgb_color : null;

    if (Array.isArray(rgbColor) && rgbColor.length >= 3) {
      const hsvColor = rgbArrayToHsv(rgbColor);

      if (hsvColor[1] < 0.4) {
        if (hsvColor[1] < 0.1) {
          hsvColor[2] = 225;
        } else {
          hsvColor[1] = 0.4;
        }
      }

      const color = rgbArrayToHex(hsvToRgb(hsvColor));
      return `--control-slider-color: ${color}; --control-slider-background: ${color};`;
    }

    return this.getBrightnessOnlySliderStyle();
  }

  handleToggleChange(event, rowConfig) {
    event.stopPropagation();
    toggleEntity(this.hass, rowConfig.entity, rowConfig);
  }

  handlePopupToggle(event) {
    event.stopPropagation();
    if (!this.config || !this.config.entity) {
      return;
    }

    toggleEntity(this.hass, this.config.entity);
  }

  handleBrightnessSliderMove(event) {
    event.stopPropagation();
    const brightnessPercent = clamp(Number(event.detail && event.detail.value), 1, 100);
    if (Number.isNaN(brightnessPercent)) {
      return;
    }

    this._brightnessDraft = brightnessPercent;
    this.requestUpdate();
    this._scheduleLightUpdate({ brightness: brightnessPercentToValue(brightnessPercent) });
  }

  handleBrightnessSliderChange(event) {
    event.stopPropagation();
    const brightnessPercent = clamp(Number(event.detail && event.detail.value), 1, 100);
    if (Number.isNaN(brightnessPercent)) {
      return;
    }

    this._brightnessDraft = brightnessPercent;
    this.requestUpdate();
    this._scheduleLightUpdate({ brightness: brightnessPercentToValue(brightnessPercent) }, 0);
  }

  handleHsColorCursorMove(event) {
    event.stopPropagation();
    const value = event.detail && event.detail.value;
    if (!value) {
      return;
    }

    this._hsColorDraft = value;
    this.requestUpdate();
    this._scheduleLightUpdate({ hs_color: [value[0], Math.round(value[1] * 100)] });
  }

  handleHsColorChange(event) {
    event.stopPropagation();
    const value = event.detail && event.detail.value;
    if (!value) {
      return;
    }

    this._hsColorDraft = value;
    this.requestUpdate();
    this._scheduleLightUpdate({ hs_color: [value[0], Math.round(value[1] * 100)] }, 0);
  }

  _scheduleLightUpdate(update, delay = 120) {
    if (!this.config.entity || !this.hass) {
      return;
    }

    if (this._lightUpdateTimer) {
      clearTimeout(this._lightUpdateTimer);
    }

    this._lightUpdateTimer = window.setTimeout(() => {
      callService(this.hass, 'light.turn_on', {
        entity_id: this.config.entity,
        ...update,
      });
      this._lightUpdateTimer = null;
    }, delay);
  }

  _setPosition() {
    const panel = this.renderRoot && this.renderRoot.querySelector('.panel');
    if (!panel) {
      return;
    }

    const rect = panel.getBoundingClientRect();
    const popupPosition = this.getPopupPosition();
    const margin = 10;
    const pointerInset = 22;
    let left;
    let top;

    if (popupPosition.endsWith('left')) {
      left = this.position.x - rect.width + pointerInset;
    } else if (popupPosition.endsWith('right')) {
      left = this.position.x - pointerInset;
    } else {
      left = this.position.x - rect.width / 2;
    }

    if (popupPosition.startsWith('top')) {
      top = this.position.y - rect.height - 14;
    } else {
      top = this.position.y + 14;
    }

    left = clamp(left, margin, window.innerWidth - rect.width - margin);
    top = clamp(top, margin + 6, window.innerHeight - rect.height - margin);

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  _handleKeyDown(event) {
    if (event.key === 'Escape') {
      this.close();
    }
  }

  _stopPropagation(event) {
    event.stopPropagation();
  }
}

customElements.define('popup-menu', PopupMenu);
