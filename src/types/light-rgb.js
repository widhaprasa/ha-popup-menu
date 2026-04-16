import { html } from 'lit';

export function renderLightRgbPopup(host) {
  const stateObj = host.getState(host.config.entity);

  if (!stateObj) {
    return html`<div class="empty">Entity not available.</div>`;
  }

  const brightness = host.getCurrentBrightnessPercent(stateObj);
  const hsColor = host.getCurrentHsColor(stateObj);

  return html`
    <div class="controls">
      <div class="control compact-light active color-control">
        <div class="slider-row">
          <div class="slider-value">${brightness}%</div>
        </div>
        <ha-control-slider
          class="brightness-slider"
          style=${host.getRgbBrightnessSliderStyle(stateObj)}
          touch-action="none"
          show-handle
          mode="start"
          .value=${brightness}
          .min=${1}
          .max=${100}
          .step=${1}
          @slider-moved=${host.handleBrightnessSliderMove}
          @value-changed=${host.handleBrightnessSliderChange}
        ></ha-control-slider>
        <ha-hs-color-picker
          class="color-wheel"
          .value=${hsColor}
          @cursor-moved=${host.handleHsColorCursorMove}
          @value-changed=${host.handleHsColorChange}
        ></ha-hs-color-picker>
        <ha-control-switch
          class="row-switch"
          style=${host.getRgbToggleStyle(stateObj)}
          touch-action="none"
          .checked=${stateObj.state === 'on'}
          .label=${host.config.title || host.config.entity}
          .disabled=${!stateObj}
          @change=${host.handlePopupToggle}
        >
          <ha-state-icon
            slot="icon-on"
            .hass=${host.hass}
            .stateObj=${stateObj}
            stateValue="on"
          ></ha-state-icon>
          <ha-state-icon
            slot="icon-off"
            .hass=${host.hass}
            .stateObj=${stateObj}
            stateValue="off"
          ></ha-state-icon>
        </ha-control-switch>
      </div>
    </div>
  `;
}
