import { html } from 'lit';
import { entityLabel } from '../helpers.js';

export function renderToggleListPopup(host) {
  const entities = Array.isArray(host.config.entities) ? host.config.entities : [];

  if (!entities.length) {
    return html`<div class="empty">No entities configured.</div>`;
  }

  return html`
    <div class="rows">
      ${entities.map((rowConfig) => {
        const stateObj = host.getState(rowConfig.entity);
        const isOn = stateObj ? stateObj.state === 'on' : false;
        const label = entityLabel(rowConfig, stateObj);

        return html`
          <div class="row toggle-row ${isOn ? 'active' : ''}">
            <div class="row-main">
              <div class="row-label">${label}</div>
            </div>
            <ha-control-switch
              class="row-switch"
              touch-action="none"
              .checked=${isOn}
              .label=${label}
              .disabled=${!stateObj}
              @change=${(event) => host.handleToggleChange(event, rowConfig)}
            >
              ${stateObj
                ? html`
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
                  `
                : ''}
            </ha-control-switch>
          </div>
        `;
      })}
    </div>
  `;
}
