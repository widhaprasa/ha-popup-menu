import { html, css } from 'lit';
import { entityLabel } from '../helpers.js';

function renderRowMain(host, rowConfig, stateObj, label, secondaryText, isClickable, isCompact) {
  return html`
    <button
      class="entities-card-main ${isClickable ? 'clickable' : ''} ${isCompact ? 'compact' : ''}"
      type="button"
      ?disabled=${!isClickable}
      @click=${(event) => host.handleEntitiesCardRowClick(event, rowConfig)}
    >
      ${isCompact
        ? ''
        : html`
            <div class="entities-card-icon">
              ${rowConfig.icon
                ? html`<ha-icon .icon=${rowConfig.icon}></ha-icon>`
                : html`
                    <ha-state-icon
                      .hass=${host.hass}
                      .stateObj=${stateObj}
                    ></ha-state-icon>
                  `}
            </div>
          `}
      <div class="entities-card-info ${isCompact ? 'compact' : ''}">
        <div class="entities-card-label ${isCompact ? 'compact' : ''}">${label}</div>
        ${secondaryText
          ? html`<div class="entities-card-secondary ${isCompact ? 'compact' : ''}">${secondaryText}</div>`
          : ''}
      </div>
    </button>
  `;
}

export function renderEntitiesPopup(host) {
  const entities = Array.isArray(host.config.entities) ? host.config.entities : [];
  const isCompact = Boolean(host.config && host.config.compact);

  if (!entities.length) {
    return html`<div class="empty">No entities configured.</div>`;
  }

  return html`
    <div class="controls">
      <div class="control active entities-card-control ${isCompact ? 'compact' : ''}">
        <div class="entities-card-list ${isCompact ? 'compact' : ''}">
          ${entities.map((rowConfig) => {
            const stateObj = host.getState(rowConfig.entity);
            const label = entityLabel(rowConfig, stateObj);
            const secondaryText = host.getEntitiesCardRowSecondaryText(rowConfig);
            const isToggleable = host.isEntitiesCardRowToggleable(rowConfig, stateObj);
            const rowAction = host.getEntitiesCardRowAction(rowConfig);
            const isClickable = Boolean(rowConfig && rowConfig.entity && rowAction !== 'none');

            return html`
              <div class="entities-card-row ${isCompact ? 'compact' : ''}">
                ${renderRowMain(host, rowConfig, stateObj, label, secondaryText, isClickable, isCompact)}
                ${isToggleable
                  ? html`
                      <ha-control-switch
                        class="entities-card-switch ${isCompact ? 'compact' : ''}"
                        touch-action="none"
                        .checked=${Boolean(stateObj && stateObj.state === 'on')}
                        .label=${label}
                        .disabled=${!stateObj}
                        @change=${(event) => host.handleEntityToggle(event, rowConfig)}
                      ></ha-control-switch>
                    `
                  : html`
                      <div class="entities-card-state ${isCompact ? 'compact' : ''}">${host.getEntitiesCardRowStateText(rowConfig, stateObj)}</div>
                    `}
              </div>
            `;
          })}
        </div>
      </div>
    </div>
  `;
}

export const entitiesPopupStyles = css`
  .entities-card-control {
    gap: 0;
    overflow: hidden;
    padding: 0;
  }

  .entities-card-control.compact {
    padding: 0 4px;
  }

  .entities-card-icon {
    color: var(--state-icon-color, var(--popup-muted));
    display: grid;
    height: 40px;
    place-items: center;
    width: 40px;
  }

  .entities-card-icon ha-state-icon,
  .entities-card-icon ha-icon {
    --mdc-icon-size: 24px;
  }

  .entities-card-main.compact .entities-card-icon {
    height: 24px;
    width: 24px;
  }

  .entities-card-main.compact .entities-card-icon ha-state-icon,
  .entities-card-main.compact .entities-card-icon ha-icon {
    --mdc-icon-size: 20px;
  }

  .entities-card-info {
    display: grid;
    gap: 2px;
    min-width: 0;
    transition: opacity 120ms ease;
  }

  .entities-card-info.compact {
    gap: 0;
  }

  .entities-card-label {
    color: var(--popup-text);
    font-size: 0.95rem;
    font-weight: 500;
    line-height: 1.3;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .entities-card-label.compact {
    font-size: 0.88rem;
    line-height: 1.1;
  }

  .entities-card-list {
    display: grid;
    gap: 0;
  }

  .entities-card-list.compact {
    gap: 4px;
  }

  .entities-card-main {
    align-items: center;
    appearance: none;
    background: none;
    border: none;
    color: inherit;
    cursor: default;
    display: grid;
    font: inherit;
    gap: 12px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
    padding: 10px 0;
    text-align: left;
    width: 100%;
  }

  .entities-card-main.compact {
    gap: 8px;
    grid-template-columns: minmax(0, 1fr);
    padding: 2px 0;
  }

  .entities-card-main.clickable {
    cursor: pointer;
  }

  .entities-card-main:focus-visible {
    outline: none;
  }

  .entities-card-main.clickable:focus-visible .entities-card-info,
  .entities-card-main.clickable:hover .entities-card-info {
    opacity: 0.88;
  }

  .entities-card-row {
    align-items: center;
    background: transparent;
    border-bottom: 1px solid rgba(var(--rgb-primary-text-color), 0.08);
    display: grid;
    gap: 10px;
    grid-template-columns: minmax(0, 1fr) auto;
    min-height: 56px;
    padding: 0 8px 0 10px;
  }

  .entities-card-row.compact {
    border-bottom: none;
    gap: 8px;
    min-height: 0;
    padding: 2px 2px;
  }

  .entities-card-row:last-child {
    border-bottom: none;
  }

  .panel.theme-dark .entities-card-row {
    border-bottom-color: rgba(255, 255, 255, 0.08);
  }

  .panel.theme-light .entities-card-row {
    border-bottom-color: rgba(15, 23, 42, 0.08);
  }

  .entities-card-secondary {
    color: var(--popup-muted);
    font-size: 0.78rem;
    line-height: 1.25;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .entities-card-secondary.compact {
    display: none;
  }

  .entities-card-state {
    color: var(--popup-muted);
    font-size: 0.85rem;
    line-height: 1.2;
    min-width: 0;
    overflow: hidden;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .entities-card-state.compact {
    font-size: 0.8rem;
    line-height: 1.1;
  }

  .entities-card-switch {
    flex: none;
    inline-size: 46px;
    justify-self: end;
    --control-switch-background-opacity: 0.24;
    --control-switch-border-radius: 999px;
    --control-switch-off-color: var(--popup-track);
    --control-switch-on-color: var(--popup-accent);
    --control-switch-padding: 2px;
    --control-switch-thickness: 24px;
    --mdc-icon-size: 14px;
  }

  .entities-card-switch.compact {
    inline-size: 38px;
    --control-switch-padding: 1px;
    --control-switch-thickness: 20px;
    --mdc-icon-size: 0;
  }
`;