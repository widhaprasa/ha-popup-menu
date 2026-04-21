import { html, css } from 'lit';

function inactiveClass(isInactive) {
  return isInactive ? 'inactive-state' : '';
}

function renderClimateChipSection(host, section, label, value, options, isAvailable, isInactive) {
  if (!options.length) {
    return '';
  }

  return html`
    <div class="climate-section ${inactiveClass(isInactive)}">
      <div class="climate-section-label">${label}</div>
      <div class="climate-chip-grid">
        ${options.map((option) => html`
          <button
            class="climate-chip ${value === option.value ? 'selected' : ''} ${inactiveClass(isInactive)}"
            type="button"
            ?disabled=${!isAvailable}
            @click=${(event) => host.handleClimateModeSelect(event, section, option.value)}
          >
            ${option.label}
          </button>
        `)}
      </div>
    </div>
  `;
}

export function renderClimatePopup(host) {
  const stateObj = host.getState(host.config.entity);

  if (!stateObj) {
    return html`<div class="empty">Entity not available.</div>`;
  }

  const attributes = stateObj.attributes;
  const isAvailable = host.isClimateAvailable(stateObj);
  const isActive = host.isClimateActive(stateObj);
  const accentStyle = host.getClimateAccentStyle(stateObj);
  const hasTargetRange = host.supportsClimateTargetTemperatureRange(stateObj);
  const hasTargetTemperature = host.supportsClimateTargetTemperature(stateObj);
  const currentTemperature = host.getClimateCurrentTemperature(stateObj);
  const humidity = host.getClimateCurrentHumidity(stateObj);
  const temperatureUnit = host.getClimateTemperatureUnit(stateObj);
  const currentTemperatureText = currentTemperature !== null
    ? host.formatClimateTemperature(currentTemperature, temperatureUnit)
    : null;
  const selectedTarget = host.getClimateSelectedTarget(stateObj);
  const sliderMode = host.getClimateSliderMode(stateObj);
  const stateLabel = host.getClimateStateLabel(stateObj);
  const targetRange = host.getClimateTargetTemperatureRange(stateObj);
  const targetTemperature = host.getClimateTargetTemperature(stateObj);
  const temperatureConfig = host.getClimateTemperatureConfig(stateObj);
  const temperatureName = host.getClimateAttributeName(stateObj, 'current_temperature', 'Current temperature');
  const humidityName = host.getClimateAttributeName(stateObj, 'current_humidity', 'Current humidity');
  const sections = [
    {
      key: 'hvac',
      label: host.getClimateModeLabel(),
      value: stateObj.state,
      options: host.getClimateHvacModeOptions(stateObj),
    },
    {
      key: 'fan',
      label: host.getClimateAttributeName(stateObj, 'fan_mode', 'Fan'),
      value: attributes.fan_mode,
      options: host.getClimateAttributeOptions(stateObj, 'fan_mode', host.getClimateFanModes(stateObj)),
    },
    {
      key: 'preset',
      label: host.getClimateAttributeName(stateObj, 'preset_mode', 'Preset'),
      value: attributes.preset_mode,
      options: host.getClimateAttributeOptions(stateObj, 'preset_mode', host.getClimatePresetModes(stateObj)),
    },
    {
      key: 'swing',
      label: host.getClimateAttributeName(stateObj, 'swing_mode', 'Swing mode'),
      value: attributes.swing_mode,
      options: host.getClimateAttributeOptions(stateObj, 'swing_mode', host.getClimateSwingModes(stateObj)),
    },
    {
      key: 'swing_horizontal',
      label: host.getClimateAttributeName(stateObj, 'swing_horizontal_mode', 'Horizontal swing'),
      value: attributes.swing_horizontal_mode,
      options: host.getClimateAttributeOptions(stateObj, 'swing_horizontal_mode', host.getClimateSwingHorizontalModes(stateObj)),
    },
  ];

  return html`
    <div class="controls">
      <div class="control active climate-control" style=${accentStyle}>
        ${currentTemperatureText || humidity !== null
          ? html`
              <div class="climate-current">
                ${currentTemperatureText
                  ? html`
                      <div class="climate-current-item">
                        <div class="climate-current-label">${temperatureName}</div>
                        <div class="climate-current-value">${currentTemperatureText}</div>
                      </div>
                    `
                  : ''}
                ${humidity !== null
                  ? html`
                      <div class="climate-current-item">
                        <div class="climate-current-label">${humidityName}</div>
                        <div class="climate-current-value">${humidity}%</div>
                      </div>
                    `
                  : ''}
              </div>
            `
          : ''}

        ${(hasTargetTemperature || hasTargetRange || currentTemperatureText)
          ? html`
              <div class="climate-temperature-panel">
                <div class="climate-circle-wrap">
                  <ha-control-circular-slider
                    class="climate-temp-slider ${inactiveClass(!isActive)}"
                    .label=${host.config.title || host.config.entity}
                    .inactive=${!isActive}
                    .mode=${sliderMode}
                    .value=${hasTargetTemperature ? targetTemperature : undefined}
                    .low=${hasTargetRange ? targetRange.low : undefined}
                    .high=${hasTargetRange ? targetRange.high : undefined}
                    .current=${currentTemperature !== null ? currentTemperature : undefined}
                    .min=${temperatureConfig.min}
                    .max=${temperatureConfig.max}
                    .step=${temperatureConfig.step}
                    ?dual=${hasTargetRange}
                    ?readonly=${!hasTargetTemperature && !hasTargetRange}
                    ?disabled=${!isAvailable}
                    @value-changing=${host.handleClimateTemperatureInput}
                    @value-changed=${host.handleClimateTemperatureChange}
                    @low-changing=${host.handleClimateTemperatureInput}
                    @low-changed=${host.handleClimateTemperatureChange}
                    @high-changing=${host.handleClimateTemperatureInput}
                    @high-changed=${host.handleClimateTemperatureChange}
                  ></ha-control-circular-slider>

                  <div class="climate-temp-info ${inactiveClass(!isActive)}">
                    <div class="climate-state-line">${stateLabel}</div>
                    ${hasTargetRange
                      ? html`
                          <div class="climate-dual-values">
                            <button
                              class="climate-target-button ${selectedTarget === 'low' ? 'selected' : ''} ${inactiveClass(!isActive)}"
                              type="button"
                              @click=${(event) => host.handleClimateSelectTarget(event, 'low')}
                            >
                              ${host.formatClimateTemperature(targetRange.low, temperatureUnit)}
                            </button>
                            <button
                              class="climate-target-button ${selectedTarget === 'high' ? 'selected' : ''} ${inactiveClass(!isActive)}"
                              type="button"
                              @click=${(event) => host.handleClimateSelectTarget(event, 'high')}
                            >
                              ${host.formatClimateTemperature(targetRange.high, temperatureUnit)}
                            </button>
                          </div>
                        `
                      : html`
                          <div class="climate-primary-value">
                            ${hasTargetTemperature
                              ? host.formatClimateTemperature(targetTemperature, temperatureUnit)
                              : currentTemperatureText || 'Unavailable'}
                          </div>
                        `}
                  </div>
                </div>

                ${(hasTargetTemperature || hasTargetRange) && isAvailable
                  ? html`
                      <div class="climate-step-buttons">
                        <button
                          class="climate-step-button ${inactiveClass(!isActive)}"
                          type="button"
                          @click=${(event) => host.handleClimateStepAdjust(event, 1)}
                        >
                          +
                        </button>
                        <button
                          class="climate-step-button ${inactiveClass(!isActive)}"
                          type="button"
                          @click=${(event) => host.handleClimateStepAdjust(event, -1)}
                        >
                          -
                        </button>
                      </div>
                    `
                  : ''}
              </div>
            `
          : html`
                <div class="climate-range-readout">
                  No temperature target available.
                </div>
              `
          }

        ${sections.map((section) => renderClimateChipSection(
          host,
          section.key,
          section.label,
          section.value,
          section.options,
          isAvailable,
          !isActive && section.key !== 'hvac',
        ))}
      </div>
    </div>
  `;
}

export const climatePopupStyles = css`
  .climate-control {
    gap: 10px;
    padding: 10px;
    --climate-state-color: var(--popup-accent);
  }

  .climate-current {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .climate-current-item {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  .climate-current-label {
    color: var(--popup-muted);
    font-size: 0.68rem;
    line-height: 1.1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .climate-current-value {
    color: var(--popup-text);
    font-size: 0.98rem;
    font-weight: 600;
    line-height: 1.1;
  }

  .climate-temp-slider {
    width: 148px;
    --control-circular-slider-color: var(--climate-state-color);
    --control-circular-slider-background: var(--popup-track);
    --control-circular-slider-background-opacity: 0.28;
    --control-circular-slider-interaction-margin: 8px;
  }

  .climate-temp-slider.inactive-state {
    --control-circular-slider-color: var(--popup-muted);
    --control-circular-slider-background: color-mix(in srgb, var(--popup-track) 78%, transparent);
    --control-circular-slider-background-opacity: 0.18;
    opacity: 0.68;
  }

  .climate-temperature-panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
  }

  .climate-circle-wrap {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 0;
  }

  .climate-temp-info {
    position: absolute;
    inset: 0;
    display: grid;
    gap: 6px;
    align-content: center;
    justify-items: center;
    padding: 34px 24px;
    text-align: center;
    z-index: 1;
    pointer-events: none;
  }

  .climate-temp-info.inactive-state {
    opacity: 0.72;
  }

  .climate-state-line {
    color: var(--popup-muted);
    font-size: 0.69rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .climate-primary-value {
    font-size: 1.28rem;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .climate-dual-values {
    display: grid;
    gap: 4px;
    justify-items: center;
  }

  .climate-target-button {
    appearance: none;
    border: none;
    background: none;
    padding: 0;
    color: var(--popup-text);
    font: inherit;
    font-size: 1.02rem;
    font-weight: 700;
    line-height: 1;
    opacity: 0.56;
    cursor: pointer;
    pointer-events: auto;
    transition: opacity 120ms ease, transform 120ms ease;
  }

  .climate-target-button.selected {
    opacity: 1;
  }

  .climate-target-button.inactive-state {
    color: var(--popup-muted);
  }

  .climate-target-button.inactive-state.selected {
    opacity: 0.78;
  }

  .climate-target-button:focus-visible,
  .climate-target-button:hover {
    opacity: 1;
    transform: scale(1.03);
  }

  .climate-target-button.inactive-state:focus-visible,
  .climate-target-button.inactive-state:hover {
    opacity: 0.78;
    transform: none;
  }

  .climate-step-buttons {
    display: grid;
    gap: 6px;
    align-content: center;
  }

  .climate-step-button {
    appearance: none;
    width: 28px;
    height: 28px;
    border: 1px solid var(--popup-row-border);
    border-radius: 999px;
    background: var(--popup-row-bg);
    color: var(--popup-text);
    font: inherit;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
    transition: background 120ms ease, transform 120ms ease;
  }

  .climate-step-button:hover {
    background: var(--popup-row-active-bg);
    transform: translateY(-1px);
  }

  .climate-step-button:active {
    transform: translateY(0);
  }

  .climate-step-button.inactive-state {
    border-color: color-mix(in srgb, var(--popup-row-border) 65%, transparent);
    background: color-mix(in srgb, var(--popup-row-bg) 70%, transparent);
    color: var(--popup-muted);
    opacity: 0.72;
  }

  .climate-step-button.inactive-state:hover {
    background: color-mix(in srgb, var(--popup-row-bg) 70%, transparent);
    transform: none;
  }

  .climate-range-readout {
    color: var(--popup-muted);
    font-size: 0.75rem;
    line-height: 1.2;
  }

  .climate-section {
    display: grid;
    gap: 6px;
  }

  .climate-section-label {
    color: var(--popup-muted);
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .climate-section.inactive-state .climate-section-label {
    opacity: 0.72;
  }

  .climate-chip-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .climate-chip {
    appearance: none;
    min-height: 28px;
    padding: 6px 10px;
    border: 1px solid var(--popup-row-border);
    border-radius: 999px;
    background: var(--popup-row-bg);
    color: var(--popup-text);
    font: inherit;
    font-size: 0.77rem;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    transition: background 120ms ease, border-color 120ms ease, color 120ms ease, transform 120ms ease, opacity 120ms ease;
  }

  .climate-chip:hover:not(:disabled) {
    background: var(--popup-row-active-bg);
    transform: translateY(-1px);
  }

  .climate-chip.selected {
    border-color: var(--climate-state-color);
    background: color-mix(in srgb, var(--climate-state-color) 16%, var(--popup-row-bg));
    color: var(--popup-text);
  }

  .climate-chip.inactive-state {
    border-color: color-mix(in srgb, var(--popup-row-border) 65%, transparent);
    background: color-mix(in srgb, var(--popup-row-bg) 72%, transparent);
    color: var(--popup-muted);
    opacity: 0.72;
  }

  .climate-chip.inactive-state:hover:not(:disabled) {
    background: color-mix(in srgb, var(--popup-row-bg) 72%, transparent);
    transform: none;
  }

  .climate-chip.inactive-state.selected {
    border-color: color-mix(in srgb, var(--popup-muted) 45%, transparent);
    background: color-mix(in srgb, var(--popup-track) 55%, transparent);
    color: var(--popup-text);
    opacity: 0.82;
  }

  .climate-chip:disabled {
    cursor: default;
    opacity: 0.5;
  }
`;