import { html, css } from 'lit';
import { entityLabel } from '../helpers.js';

export function renderTogglesPopup(host) {
  const entities = Array.isArray(host.config.entities) ? host.config.entities : [];

  if (!entities.length) {
    return html`<div class="empty">No entities configured.</div>`;
  }

  return html`
    <div class="controls">
      <div class="control active toggles-control">
        <div class="rows">
          ${entities.map((rowConfig) => {
            const stateObj = host.getState(rowConfig.entity);
            const isOn = stateObj ? stateObj.state === 'on' : false;
            const label = entityLabel(rowConfig, stateObj);

            return html`
              <div class="row toggle-row">
                <div class="row-main">
                  <div class="row-label">${label}</div>
                </div>
                <ha-control-switch
                  class="row-switch toggle-row-switch"
                  touch-action="none"
                  .checked=${isOn}
                  .label=${label}
                  .disabled=${!stateObj}
                  @change=${(event) => host.handleEntityToggle(event, rowConfig)}
                ></ha-control-switch>
              </div>
            `;
          })}
        </div>
      </div>
    </div>
  `;
}

export const togglesPopupStyles = css`
  .toggle-row {
    background: transparent;
    border: 0;
    border-radius: 0;
    gap: 8px;
    padding: 2px 2px;
  }

  .toggle-row .row-label {
    font-size: 0.88rem;
    font-weight: 500;
    line-height: 1.1;
  }

  .toggle-row-switch {
    inline-size: 38px;
    --control-switch-padding: 1px;
    --control-switch-thickness: 20px;
    --mdc-icon-size: 0;
  }

  .toggles-control {
    padding: 0 4px;
  }

  .toggles-control .rows {
    gap: 4px;
  }
`;