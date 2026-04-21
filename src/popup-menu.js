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
import { renderTogglesPopup, togglesPopupStyles } from './types/toggles.js';
import { renderEntitiesPopup, entitiesPopupStyles } from './types/entities.js';
import { renderLightPopup, lightPopupStyles } from './types/light.js';
import { renderClimatePopup, climatePopupStyles } from './types/climate.js';

const LIGHT_COLOR_MODES = new Set(['hs', 'rgb', 'rgbw', 'rgbww', 'xy']);
const LIGHT_BRIGHTNESSLESS_MODES = new Set(['onoff']);
const CLIMATE_HVAC_ACTION_TO_MODE = {
  cooling: 'cool',
  defrosting: 'heat',
  drying: 'dry',
  fan: 'fan_only',
  heating: 'heat',
  idle: 'off',
  off: 'off',
  preheating: 'heat',
};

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
    return [css`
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
      width: 12px;
      height: 12px;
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
    `, togglesPopupStyles, entitiesPopupStyles, lightPopupStyles, climatePopupStyles];
  }

  constructor() {
    super();
    this.hass = null;
    this.config = {};
    this.position = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this.closing = false;
    this._brightnessDraft = null;
    this._hsColorDraft = null;
    this._climateTemperatureDraft = {};
    this._climateSelectedTarget = 'value';
    this._lightUpdateTimer = null;
    this._climateUpdateTimer = null;
    this._onKeyDown = this._handleKeyDown.bind(this);
    this.close = this.close.bind(this);
    this.handleBrightnessSliderMove = this.handleBrightnessSliderMove.bind(this);
    this.handleBrightnessSliderChange = this.handleBrightnessSliderChange.bind(this);
    this.handleHsColorChange = this.handleHsColorChange.bind(this);
    this.handleHsColorCursorMove = this.handleHsColorCursorMove.bind(this);
    this.handleClimateTemperatureInput = this.handleClimateTemperatureInput.bind(this);
    this.handleClimateTemperatureChange = this.handleClimateTemperatureChange.bind(this);
    this.handleClimateSelectTarget = this.handleClimateSelectTarget.bind(this);
    this.handleClimateStepAdjust = this.handleClimateStepAdjust.bind(this);
    this.handleClimateModeSelect = this.handleClimateModeSelect.bind(this);
    this.handlePopupToggle = this.handlePopupToggle.bind(this);
    this.handleEntityToggle = this.handleEntityToggle.bind(this);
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
    if (this._climateUpdateTimer) {
      clearTimeout(this._climateUpdateTimer);
      this._climateUpdateTimer = null;
    }
    super.disconnectedCallback();
  }

  updated(changedProperties) {
    if (changedProperties.has('position') || changedProperties.has('config')) {
      this.updateComplete.then(() => this._setPosition());
    }

    if (changedProperties.has('config')) {
      const previousConfig = changedProperties.get('config');
      const previousEntity = previousConfig && previousConfig.entity;
      const nextEntity = this.config && this.config.entity;

      if (previousEntity !== nextEntity) {
        this._clearLightDrafts();
        this._climateTemperatureDraft = {};
        this._climateSelectedTarget = 'value';
      }
    }

    if (changedProperties.has('hass')) {
      this._syncLightDrafts();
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
      case 'toggles':
        return renderTogglesPopup(this);
      case 'entities':
        return renderEntitiesPopup(this);
      case 'light':
        return renderLightPopup(this);
      case 'climate':
        return renderClimatePopup(this);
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

  _clearLightDrafts() {
    this._brightnessDraft = null;
    this._hsColorDraft = null;
  }

  _isLightPopup() {
    return this.config && this.config.type === 'light';
  }

  getLightColorModes(stateObj) {
    const attributes = (stateObj && stateObj.attributes) || {};
    const supportedModes = Array.isArray(attributes.supported_color_modes)
      ? attributes.supported_color_modes.filter((mode) => typeof mode === 'string' && mode)
      : [];
    const currentMode = typeof attributes.color_mode === 'string' && attributes.color_mode
      ? [attributes.color_mode]
      : [];

    return Array.from(new Set([...supportedModes, ...currentMode]));
  }

  supportsLightColor(stateObj) {
    return this.getLightColorModes(stateObj).some((mode) => LIGHT_COLOR_MODES.has(mode));
  }

  supportsLightBrightness(stateObj) {
    if (!stateObj) {
      return false;
    }

    const attributes = stateObj.attributes || {};
    if (attributes.brightness !== undefined && attributes.brightness !== null) {
      return true;
    }

    if (Array.isArray(attributes.hs_color) || Array.isArray(attributes.rgb_color)) {
      return true;
    }

    return this.getLightColorModes(stateObj).some((mode) => !LIGHT_BRIGHTNESSLESS_MODES.has(mode));
  }

  _sameHsColor(left, right) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length < 2 || right.length < 2) {
      return false;
    }

    return Math.abs(Number(left[0]) - Number(right[0])) < 1
      && Math.abs(Number(left[1]) - Number(right[1])) < 0.01;
  }

  _syncLightDrafts() {
    if (!this._isLightPopup() || !this.config || !this.config.entity) {
      return;
    }

    const nextStateObj = this.getState(this.config.entity);
    if (!nextStateObj || nextStateObj.state !== 'on') {
      this._clearLightDrafts();
      return;
    }

    const currentBrightness = brightnessValueToPercent((nextStateObj.attributes && nextStateObj.attributes.brightness) || 255);
    if (this._brightnessDraft !== null && this._brightnessDraft === currentBrightness) {
      this._brightnessDraft = null;
    }

    const currentHsColor = stateHsColor(nextStateObj);
    if (this._hsColorDraft && this._sameHsColor(this._hsColorDraft, currentHsColor)) {
      this._hsColorDraft = null;
    }
  }

  getCurrentBrightnessPercent(stateObj) {
    if (!stateObj) {
      return 0;
    }

    if (this._brightnessDraft !== null) {
      return this._brightnessDraft;
    }

    const brightness = stateObj.attributes && stateObj.attributes.brightness;
    if (brightness !== undefined && brightness !== null) {
      return brightnessValueToPercent(brightness);
    }

    return stateObj.state === 'on' ? 100 : 0;
  }

  getCurrentHsColor(stateObj) {
    if (!stateObj) {
      return [0, 0];
    }

    if (!this.supportsLightColor(stateObj)) {
      return [0, 0];
    }

    if (this._hsColorDraft) {
      return this._hsColorDraft;
    }

    return stateHsColor(stateObj);
  }

  getClimateTemperatureUnit(stateObj) {
    return (stateObj && stateObj.attributes && stateObj.attributes.temperature_unit)
      || (this.hass && this.hass.config && this.hass.config.unit_system && this.hass.config.unit_system.temperature)
      || '°C';
  }

  getClimateTemperatureConfig(stateObj) {
    const attributes = (stateObj && stateObj.attributes) || {};
    const min = Number(attributes.min_temp);
    const max = Number(attributes.max_temp);
    const step = Number(attributes.target_temp_step);

    return {
      min: Number.isFinite(min) ? min : 7,
      max: Number.isFinite(max) ? max : 35,
      step: Number.isFinite(step) && step > 0 ? step : 0.5,
    };
  }

  getClimateTargetTemperature(stateObj) {
    const value = this._getClimateDraftValue(stateObj, 'value', stateObj && stateObj.attributes && stateObj.attributes.temperature);
    return Number.isFinite(value) ? value : null;
  }

  getClimateTargetTemperatureRange(stateObj) {
    const low = this._getClimateDraftValue(stateObj, 'low', stateObj && stateObj.attributes && stateObj.attributes.target_temp_low);
    const high = this._getClimateDraftValue(stateObj, 'high', stateObj && stateObj.attributes && stateObj.attributes.target_temp_high);

    if (!Number.isFinite(low) || !Number.isFinite(high)) {
      return null;
    }

    return { low, high };
  }

  getClimateCurrentTemperature(stateObj) {
    const value = Number(stateObj && stateObj.attributes && stateObj.attributes.current_temperature);
    return Number.isFinite(value) ? value : null;
  }

  getClimateCurrentHumidity(stateObj) {
    const value = Number(stateObj && stateObj.attributes && stateObj.attributes.current_humidity);
    return Number.isFinite(value) ? Math.round(value) : null;
  }

  getClimateHvacModes(stateObj) {
    const modes = stateObj && stateObj.attributes && stateObj.attributes.hvac_modes;
    return Array.isArray(modes) ? modes.filter((mode) => typeof mode === 'string' && mode) : [];
  }

  getClimateFanModes(stateObj) {
    const modes = stateObj && stateObj.attributes && stateObj.attributes.fan_modes;
    return Array.isArray(modes) ? modes.filter((mode) => typeof mode === 'string' && mode) : [];
  }

  getClimatePresetModes(stateObj) {
    const modes = stateObj && stateObj.attributes && stateObj.attributes.preset_modes;
    return Array.isArray(modes) ? modes.filter((mode) => typeof mode === 'string' && mode) : [];
  }

  getClimateSwingModes(stateObj) {
    const modes = stateObj && stateObj.attributes && stateObj.attributes.swing_modes;
    return Array.isArray(modes) ? modes.filter((mode) => typeof mode === 'string' && mode) : [];
  }

  getClimateSwingHorizontalModes(stateObj) {
    const modes = stateObj && stateObj.attributes && stateObj.attributes.swing_horizontal_modes;
    return Array.isArray(modes) ? modes.filter((mode) => typeof mode === 'string' && mode) : [];
  }

  getClimateModeLabel() {
    if (this.hass && typeof this.hass.localize === 'function') {
      return this.hass.localize('ui.card.climate.mode') || 'Mode';
    }

    return 'Mode';
  }

  getClimateHvacModeOptions(stateObj) {
    const sortOrder = ['auto', 'heat_cool', 'heat', 'cool', 'dry', 'fan_only', 'off'];
    return this.getClimateHvacModes(stateObj)
      .slice()
      .sort((left, right) => sortOrder.indexOf(left) - sortOrder.indexOf(right))
      .map((mode) => ({
        value: mode,
        label: this.formatClimateStateOption(stateObj, mode),
      }));
  }

  getClimateAttributeOptions(stateObj, attribute, values) {
    return values.map((value) => ({
      value,
      label: this.formatClimateAttributeOption(stateObj, attribute, value),
    }));
  }

  formatClimateStateOption(stateObj, value) {
    if (this.hass && typeof this.hass.formatEntityState === 'function') {
      return this.hass.formatEntityState(stateObj, value);
    }

    return this.formatClimateOptionLabel(value);
  }

  formatClimateAttributeOption(stateObj, attribute, value) {
    if (this.hass && typeof this.hass.formatEntityAttributeValue === 'function') {
      return this.hass.formatEntityAttributeValue(stateObj, attribute, value);
    }

    return this.formatClimateOptionLabel(value);
  }

  supportsClimateTargetTemperature(stateObj) {
    return this.getClimateTargetTemperature(stateObj) !== null;
  }

  supportsClimateTargetTemperatureRange(stateObj) {
    return this.getClimateTargetTemperatureRange(stateObj) !== null;
  }

  isClimateAvailable(stateObj) {
    return Boolean(stateObj) && stateObj.state !== 'unavailable';
  }

  isClimateActive(stateObj) {
    return this.isClimateAvailable(stateObj) && stateObj.state !== 'off';
  }

  getClimateAccentColor(stateObj) {
    if (!stateObj) {
      return 'var(--popup-accent)';
    }

    const action = stateObj.attributes && stateObj.attributes.hvac_action;
    const mappedAction = action ? CLIMATE_HVAC_ACTION_TO_MODE[action] : null;
    const colorMode = this.isClimateActive(stateObj) && mappedAction && mappedAction !== 'off'
      ? mappedAction
      : stateObj.state;

    switch (colorMode) {
      case 'auto':
        return 'var(--state-climate-auto-color, var(--popup-accent))';
      case 'cool':
        return 'var(--state-climate-cool-color, var(--popup-accent))';
      case 'dry':
        return 'var(--state-climate-dry-color, var(--popup-accent))';
      case 'fan_only':
        return 'var(--state-climate-fan_only-color, var(--state-fan-active-color, var(--popup-accent)))';
      case 'heat':
        return 'var(--state-climate-heat-color, var(--popup-accent))';
      case 'heat_cool':
        return 'var(--state-climate-heat_cool-color, var(--state-climate-heat-cool-color, var(--popup-accent)))';
      default:
        return 'var(--popup-accent)';
    }
  }

  getClimateAccentStyle(stateObj) {
    return `--climate-state-color: ${this.getClimateAccentColor(stateObj)};`;
  }

  getClimateSliderMode(stateObj) {
    const state = stateObj && stateObj.state;
    const hvacModes = this.getClimateHvacModes(stateObj);
    const directionalModes = hvacModes.filter((mode) => ['heat', 'cool', 'heat_cool'].includes(mode));
    const resolvedState = directionalModes.length === 1 && ['off', 'auto'].includes(state)
      ? directionalModes[0]
      : state;

    switch (resolvedState) {
      case 'heat':
        return 'start';
      case 'cool':
        return 'end';
      default:
        return 'full';
    }
  }

  getClimateSelectedTarget(stateObj) {
    if (this.supportsClimateTargetTemperatureRange(stateObj)) {
      return this._climateSelectedTarget === 'high' ? 'high' : 'low';
    }

    return 'value';
  }

  getClimateStateLabel(stateObj) {
    const action = stateObj && stateObj.attributes && stateObj.attributes.hvac_action;
    return this.formatClimateOptionLabel(action || stateObj.state);
  }

  getClimateAttributeName(stateObj, attribute, fallbackLabel) {
    if (this.hass && typeof this.hass.formatEntityAttributeName === 'function') {
      return this.hass.formatEntityAttributeName(stateObj, attribute);
    }

    return fallbackLabel;
  }

  formatClimateTemperature(value, unit) {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) {
      return `--${unit || ''}`;
    }

    const rounded = Math.round(numericValue * 10) / 10;
    const displayValue = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return `${displayValue}${unit || ''}`;
  }

  formatClimateOptionLabel(value) {
    if (!value || typeof value !== 'string') {
      return '';
    }

    return value
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (match) => match.toUpperCase());
  }

  _getClimateDraftValue(stateObj, target, fallbackValue) {
    const draftValue = this._climateTemperatureDraft && this._climateTemperatureDraft[target];
    if (draftValue !== undefined && draftValue !== null) {
      return Number(draftValue);
    }

    return Number(fallbackValue);
  }

  getRgbBrightnessSliderStyle(stateObj) {
    if (!stateObj) {
      return this.getBrightnessOnlySliderStyle();
    }

    if (stateObj.state !== 'on') {
      return this.getOffLightSliderStyle();
    }

    const sliderRgb = this._hsColorDraft ? hsColorToRgb(this._hsColorDraft) : stateRgbColor(stateObj);
    const sliderColor = rgbArrayToHex(sliderRgb);
    const gradient = brightnessGradientFromRgb(sliderRgb);
    return `--control-slider-color: ${sliderColor}; --control-slider-background: ${sliderColor}; --gradient: ${gradient};`;
  }

  getRgbToggleStyle(stateObj) {
    const toggleColor = rgbArrayToHex(hsColorToRgb(this.getCurrentHsColor(stateObj)));
    return `--control-switch-on-color: ${toggleColor};`;
  }

  getLightBrightnessSliderStyle(stateObj) {
    return this.supportsLightColor(stateObj)
      ? this.getRgbBrightnessSliderStyle(stateObj)
      : this.getHaBrightnessSliderStyle(stateObj);
  }

  getLightToggleStyle(stateObj) {
    return this.supportsLightColor(stateObj)
      ? this.getRgbToggleStyle(stateObj)
      : this.getHaBrightnessToggleStyle(stateObj);
  }

  getBrightnessOnlySliderStyle() {
    return '--control-slider-color: var(--state-light-on-color, var(--state-light-active-color, var(--state-active-color))); --control-slider-background: var(--state-light-on-color, var(--state-light-active-color, var(--state-active-color)));';
  }

  getOffLightSliderStyle() {
    return '--control-slider-color: #ffffff; --control-slider-background: #ffffff; --gradient: linear-gradient(90deg, #000000 0%, #ffffff 100%);';
  }

  _getLightAccentColor(rgbColor) {
    if (!Array.isArray(rgbColor) || rgbColor.length < 3) {
      return null;
    }

    const hsvColor = rgbArrayToHsv(rgbColor);

    if (hsvColor[1] < 0.4) {
      if (hsvColor[1] < 0.1) {
        hsvColor[2] = 225;
      } else {
        hsvColor[1] = 0.4;
      }
    }

    return rgbArrayToHex(hsvToRgb(hsvColor));
  }

  getHaBrightnessToggleStyle(stateObj) {
    const rgbColor = stateObj && stateObj.attributes ? stateObj.attributes.rgb_color : null;

    const color = this._getLightAccentColor(rgbColor);
    if (color) {
      return `--control-switch-on-color: ${color};`;
    }

    return '--control-switch-on-color: var(--state-light-on-color, var(--state-light-active-color, var(--state-active-color)));';
  }

  getHaBrightnessSliderStyle(stateObj) {
    if (!stateObj || stateObj.state !== 'on') {
      return this.getOffLightSliderStyle();
    }

    const rgbColor = stateObj && stateObj.attributes ? stateObj.attributes.rgb_color : null;

    const color = this._getLightAccentColor(rgbColor);
    if (color) {
      return `--control-slider-color: ${color}; --control-slider-background: ${color};`;
    }

    return this.getBrightnessOnlySliderStyle();
  }

  handleEntityToggle(event, rowConfig) {
    event.stopPropagation();

    if (!rowConfig || !rowConfig.entity) {
      return;
    }

    toggleEntity(this.hass, rowConfig.entity, rowConfig);
  }

  getEntitiesCardRowAction(rowConfig) {
    const action = rowConfig && rowConfig.action;
    if (action === 'toggle' || action === 'none') {
      return action;
    }

    return 'more-info';
  }

  isEntitiesCardRowToggleable(rowConfig, stateObj) {
    if (!rowConfig || !stateObj) {
      return false;
    }

    if (rowConfig.toggle === false) {
      return false;
    }

    if (rowConfig.toggle === true || rowConfig.service) {
      return true;
    }

    return stateObj.state === 'on' || stateObj.state === 'off';
  }

  getEntitiesCardRowSecondaryText(rowConfig) {
    if (!rowConfig || rowConfig.secondary_text === undefined || rowConfig.secondary_text === null) {
      return '';
    }

    return String(rowConfig.secondary_text);
  }

  getEntitiesCardRowStateText(rowConfig, stateObj) {
    if (rowConfig && rowConfig.state_text !== undefined && rowConfig.state_text !== null) {
      return String(rowConfig.state_text);
    }

    if (!stateObj) {
      return 'Unavailable';
    }

    const unit = stateObj.attributes && stateObj.attributes.unit_of_measurement;
    const state = stateObj.state;

    if (unit && state !== 'unknown' && state !== 'unavailable') {
      return `${state} ${unit}`;
    }

    return String(state || 'unknown')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (character) => character.toUpperCase());
  }

  handleEntitiesCardRowClick(event, rowConfig) {
    event.stopPropagation();

    if (!rowConfig || !rowConfig.entity) {
      return;
    }

    const action = this.getEntitiesCardRowAction(rowConfig);

    if (action === 'toggle') {
      toggleEntity(this.hass, rowConfig.entity, rowConfig);
      return;
    }

    if (action === 'more-info') {
      fireEvent(this, 'hass-more-info', { entityId: rowConfig.entity });
    }
  }

  handlePopupToggle(event) {
    event.stopPropagation();
    if (!this.config || !this.config.entity) {
      return;
    }

    const stateObj = this.getState(this.config.entity);
    const nextChecked = event.target && typeof event.target.checked === 'boolean'
      ? event.target.checked
      : !(stateObj && stateObj.state === 'on');

    if (!nextChecked) {
      if (this._lightUpdateTimer) {
        clearTimeout(this._lightUpdateTimer);
        this._lightUpdateTimer = null;
      }

      this._clearLightDrafts();
      this.requestUpdate();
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

  handleClimateTemperatureInput(event) {
    event.stopPropagation();
    const nextTemperature = Number(event.detail && event.detail.value);
    if (!Number.isFinite(nextTemperature)) {
      return;
    }

    const target = this._getClimateTemperatureTargetFromEvent(event);
    this._climateTemperatureDraft = {
      ...this._climateTemperatureDraft,
      [target]: nextTemperature,
    };
    this._climateSelectedTarget = target;
    this.requestUpdate();
  }

  handleClimateTemperatureChange(event) {
    event.stopPropagation();
    const nextTemperature = Number(event.detail && event.detail.value);
    if (!Number.isFinite(nextTemperature)) {
      return;
    }

    const target = this._getClimateTemperatureTargetFromEvent(event);
    this._climateTemperatureDraft = {
      ...this._climateTemperatureDraft,
      [target]: nextTemperature,
    };
    this._climateSelectedTarget = target;
    this.requestUpdate();
    this._scheduleClimateTemperatureUpdate(target, 0);
  }

  handleClimateSelectTarget(event, target) {
    event.stopPropagation();
    this._climateSelectedTarget = target;
    this.requestUpdate();
  }

  handleClimateStepAdjust(event, direction) {
    event.stopPropagation();

    const stateObj = this.getState(this.config.entity);
    if (!stateObj) {
      return;
    }

    const target = this.getClimateSelectedTarget(stateObj);
    const { min, max, step } = this.getClimateTemperatureConfig(stateObj);
    const range = this.getClimateTargetTemperatureRange(stateObj);
    const singleValue = this.getClimateTargetTemperature(stateObj);
    const fallbackValue = target === 'high' ? max : min;
    const currentValue = target === 'value'
      ? singleValue
      : range && target === 'low'
        ? range.low
        : range && target === 'high'
          ? range.high
          : null;
    let nextValue = Number.isFinite(currentValue) ? currentValue : fallbackValue;
    nextValue += step * Number(direction || 0);

    if (target === 'high' && range) {
      nextValue = clamp(nextValue, range.low, max);
    } else if (target === 'low' && range) {
      nextValue = clamp(nextValue, min, range.high);
    } else {
      nextValue = clamp(nextValue, min, max);
    }

    this._climateTemperatureDraft = {
      ...this._climateTemperatureDraft,
      [target]: nextValue,
    };
    this._climateSelectedTarget = target;
    this.requestUpdate();
    this._scheduleClimateTemperatureUpdate(target, 1000);
  }

  handleClimateModeSelect(event, section, value) {
    event.stopPropagation();

    if (!this.config.entity || !this.hass) {
      return;
    }

    if (section === 'hvac') {
      callService(this.hass, 'climate.set_hvac_mode', {
        entity_id: this.config.entity,
        hvac_mode: value,
      });
      return;
    }

    if (section === 'fan') {
      callService(this.hass, 'climate.set_fan_mode', {
        entity_id: this.config.entity,
        fan_mode: value,
      });
      return;
    }

    if (section === 'preset') {
      callService(this.hass, 'climate.set_preset_mode', {
        entity_id: this.config.entity,
        preset_mode: value,
      });
      return;
    }

    if (section === 'swing') {
      callService(this.hass, 'climate.set_swing_mode', {
        entity_id: this.config.entity,
        swing_mode: value,
      });
      return;
    }

    if (section === 'swing_horizontal') {
      callService(this.hass, 'climate.set_swing_horizontal_mode', {
        entity_id: this.config.entity,
        swing_horizontal_mode: value,
      });
    }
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

  _getClimateTemperatureTargetFromEvent(event) {
    return String((event && event.type) || '').replace('-changing', '').replace('-changed', '') || 'value';
  }

  _scheduleClimateTemperatureUpdate(target, delay = 120) {
    if (!this.config.entity || !this.hass) {
      return;
    }

    if (this._climateUpdateTimer) {
      clearTimeout(this._climateUpdateTimer);
    }

    this._climateUpdateTimer = window.setTimeout(() => {
      const stateObj = this.getState(this.config.entity);
      if (!stateObj) {
        this._climateUpdateTimer = null;
        return;
      }

      const serviceData = {
        entity_id: this.config.entity,
      };
      const range = this.getClimateTargetTemperatureRange(stateObj);
      const value = this.getClimateTargetTemperature(stateObj);

      if ((target === 'low' || target === 'high') && range) {
        serviceData.target_temp_low = range.low;
        serviceData.target_temp_high = range.high;
      } else if (value !== null) {
        serviceData.temperature = value;
      } else {
        this._climateUpdateTimer = null;
        return;
      }

      callService(this.hass, 'climate.set_temperature', serviceData);
      this._climateUpdateTimer = null;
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
