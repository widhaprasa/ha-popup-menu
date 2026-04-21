import { html, css } from 'lit';

export const lightPopupStyles = css`
  .control.compact-light {
    padding: 8px 9px;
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
  .control.brightness-control {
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
`;

export function renderLightPopup(host) {
  const stateObj = host.getState(host.config.entity);

  if (!stateObj) {
    return html`<div class="empty">Entity not available.</div>`;
  }

  const label = host.config.title || host.config.entity;
  const supportsColor = host.supportsLightColor(stateObj);
  const supportsBrightness = host.supportsLightBrightness(stateObj);
  const brightness = supportsBrightness ? host.getCurrentBrightnessPercent(stateObj) : null;
  const hsColor = supportsColor ? host.getCurrentHsColor(stateObj) : [0, 0];
  const controlClass = supportsColor ? 'color-control' : supportsBrightness ? 'brightness-control' : '';

  return html`
    <div class="controls">
      <div class="control compact-light active ${controlClass}">
        ${supportsBrightness
          ? html`
              <div class="slider-row">
                <div class="slider-value">${brightness}%</div>
              </div>
              <ha-control-slider
                class="brightness-slider"
                style=${host.getLightBrightnessSliderStyle(stateObj)}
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
            `
          : ''}
        ${supportsColor
          ? html`
              <ha-hs-color-picker
                class="color-wheel"
                .value=${hsColor}
                @cursor-moved=${host.handleHsColorCursorMove}
                @value-changed=${host.handleHsColorChange}
              ></ha-hs-color-picker>
            `
          : ''}
        <ha-control-switch
          class="row-switch"
          style=${host.getLightToggleStyle(stateObj)}
          touch-action="none"
          .checked=${stateObj.state === 'on'}
          .label=${label}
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