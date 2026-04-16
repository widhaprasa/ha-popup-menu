export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function fireEvent(node, eventName, detail = {}, options = {}) {
  const event = new Event(eventName, {
    bubbles: true,
    cancelable: false,
    composed: true,
    ...options,
  });

  event.detail = detail;
  node.dispatchEvent(event);
  return event;
}

export function domainFromEntityId(entityId) {
  return entityId ? entityId.split('.')[0] : null;
}

export function getHomeAssistant() {
  return document.querySelector('home-assistant');
}

export function getHass() {
  const homeAssistant = getHomeAssistant();
  return homeAssistant ? homeAssistant.hass : null;
}

export function provideHass(element) {
  const homeAssistant = getHomeAssistant();
  if (homeAssistant && typeof homeAssistant.provideHass === 'function') {
    homeAssistant.provideHass(element);
  }
}

export function lovelaceView() {
  let root = getHomeAssistant();
  root = root && root.shadowRoot;
  root = root && root.querySelector('home-assistant-main');
  root = root && root.shadowRoot;
  root = root && (root.querySelector('app-drawer-layout partial-panel-resolver') || root.querySelector('ha-drawer partial-panel-resolver'));
  root = (root && root.shadowRoot) || root;
  root = root && root.querySelector('ha-panel-lovelace');
  root = root && root.shadowRoot;
  root = root && root.querySelector('hui-root');
  root = root && root.shadowRoot;
  root = root && (root.querySelector('ha-app-layout') || root);
  root = root && root.querySelector('#view');
  root = root && root.querySelector('hui-view');
  return root || document.body;
}

export function parseService(service) {
  if (!service || typeof service !== 'string' || !service.includes('.')) {
    return null;
  }

  const [domain, name] = service.split('.', 2);
  return { domain, name };
}

export function brightnessValueToPercent(value) {
  return clamp(Math.round(((value || 0) / 255) * 100), 0, 100);
}

export function brightnessPercentToValue(value) {
  return clamp(Math.round((Number(value || 0) / 100) * 255), 0, 255);
}

export function rgbArrayToHex(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) {
    return '#ffffff';
  }

  return `#${rgb
    .slice(0, 3)
    .map((value) => clamp(Number(value || 0), 0, 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function rgbArrayToHs(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) {
    return [0, 0];
  }

  const [red, green, blue] = rgb.slice(0, 3).map((value) => clamp(Number(value || 0), 0, 255));
  const value = Math.max(red, green, blue);
  const chroma = value - Math.min(red, green, blue);

  if (!value) {
    return [0, 0];
  }

  const hueBase = chroma
    ? (value === red
      ? (green - blue) / chroma
      : value === green
        ? 2 + (blue - red) / chroma
        : 4 + (red - green) / chroma)
    : 0;
  const hue = Math.round(60 * (hueBase < 0 ? hueBase + 6 : hueBase));
  const saturation = Math.round((chroma / value) * 100) / 100;

  return [hue, saturation];
}

export function stateHsColor(stateObj) {
  if (!stateObj || !stateObj.attributes) {
    return [0, 0];
  }

  if (Array.isArray(stateObj.attributes.hs_color) && stateObj.attributes.hs_color.length >= 2) {
    return [
      Math.round(Number(stateObj.attributes.hs_color[0] || 0)),
      clamp(Number(stateObj.attributes.hs_color[1] || 0) / 100, 0, 1),
    ];
  }

  if (Array.isArray(stateObj.attributes.rgb_color)) {
    return rgbArrayToHs(stateObj.attributes.rgb_color);
  }

  return [0, 0];
}

export async function callService(hass, service, serviceData = {}) {
  const parsed = parseService(service);
  if (!hass || !parsed) {
    return;
  }

  return hass.callService(parsed.domain, parsed.name, serviceData);
}

export async function toggleEntity(hass, entityId, override = {}) {
  if (!hass || !entityId) {
    return;
  }

  if (override.service) {
    return callService(hass, override.service, {
      entity_id: entityId,
      ...(override.service_data || override.data || {}),
    });
  }

  const domain = domainFromEntityId(entityId);
  if (domain) {
    return hass.callService(domain, 'toggle', { entity_id: entityId });
  }

  return hass.callService('homeassistant', 'toggle', { entity_id: entityId });
}

export function entityLabel(rowConfig, stateObj) {
  return rowConfig.label || (stateObj && stateObj.attributes && stateObj.attributes.friendly_name) || rowConfig.entity || 'Unknown';
}
