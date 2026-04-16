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

export function brightnessGradientFromRgb(rgb) {
  const safeRgb = Array.isArray(rgb) && rgb.length >= 3
    ? rgb.slice(0, 3).map((value) => clamp(Number(value || 0), 0, 255))
    : [255, 255, 255];
  const stops = Array.from({ length: 11 }, (_, index) => index * 10);

  return stops
    .map((stop) => {
      const factor = stop / 100;
      const color = safeRgb.map((value) => Math.round(value * factor));
      return `${rgbArrayToHex(color)} ${stop}%`;
    })
    .join(', ');
}

export function rgbArrayToHsv(rgb) {
  if (!Array.isArray(rgb) || rgb.length < 3) {
    return [0, 0, 255];
  }

  const [red, green, blue] = rgb.slice(0, 3).map((value) => clamp(Number(value || 0), 0, 255) / 255);
  const value = Math.max(red, green, blue);
  const chroma = value - Math.min(red, green, blue);

  if (!value) {
    return [0, 0, 0];
  }

  const hueBase = chroma
    ? (value === red
      ? (green - blue) / chroma
      : value === green
        ? 2 + (blue - red) / chroma
        : 4 + (red - green) / chroma)
    : 0;
  const hue = Math.round(60 * (hueBase < 0 ? hueBase + 6 : hueBase));
  const saturation = chroma / value;

  return [hue, saturation, Math.round(value * 255)];
}

export function hsvToRgb(hsv) {
  if (!Array.isArray(hsv) || hsv.length < 3) {
    return [255, 255, 255];
  }

  const hue = ((Number(hsv[0] || 0) % 360) + 360) % 360;
  const saturation = clamp(Number(hsv[1] || 0), 0, 1);
  const value = clamp(Number(hsv[2] || 0), 0, 255) / 255;
  const chroma = value * saturation;
  const hueSection = hue / 60;
  const secondary = chroma * (1 - Math.abs((hueSection % 2) - 1));
  let red = 0;
  let green = 0;
  let blue = 0;

  if (hueSection >= 0 && hueSection < 1) {
    red = chroma;
    green = secondary;
  } else if (hueSection < 2) {
    red = secondary;
    green = chroma;
  } else if (hueSection < 3) {
    green = chroma;
    blue = secondary;
  } else if (hueSection < 4) {
    green = secondary;
    blue = chroma;
  } else if (hueSection < 5) {
    red = secondary;
    blue = chroma;
  } else {
    red = chroma;
    blue = secondary;
  }

  const match = value - chroma;
  return [red, green, blue].map((channel) => Math.round((channel + match) * 255));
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

export function hsColorToRgb(hsColor) {
  if (!Array.isArray(hsColor) || hsColor.length < 2) {
    return [255, 255, 255];
  }

  const hue = ((Number(hsColor[0] || 0) % 360) + 360) % 360;
  const saturation = clamp(Number(hsColor[1] || 0), 0, 1);
  const chroma = saturation;
  const hueSection = hue / 60;
  const secondary = chroma * (1 - Math.abs((hueSection % 2) - 1));
  let red = 0;
  let green = 0;
  let blue = 0;

  if (hueSection >= 0 && hueSection < 1) {
    red = chroma;
    green = secondary;
  } else if (hueSection < 2) {
    red = secondary;
    green = chroma;
  } else if (hueSection < 3) {
    green = chroma;
    blue = secondary;
  } else if (hueSection < 4) {
    green = secondary;
    blue = chroma;
  } else if (hueSection < 5) {
    red = secondary;
    blue = chroma;
  } else {
    red = chroma;
    blue = secondary;
  }

  const match = 1 - chroma;
  return [red, green, blue].map((value) => Math.round((value + match) * 255));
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

export function stateRgbColor(stateObj) {
  if (!stateObj || !stateObj.attributes) {
    return [255, 255, 255];
  }

  if (Array.isArray(stateObj.attributes.rgb_color) && stateObj.attributes.rgb_color.length >= 3) {
    return stateObj.attributes.rgb_color.slice(0, 3).map((value) => clamp(Number(value || 0), 0, 255));
  }

  if (Array.isArray(stateObj.attributes.hs_color) && stateObj.attributes.hs_color.length >= 2) {
    return hsColorToRgb([
      Number(stateObj.attributes.hs_color[0] || 0),
      clamp(Number(stateObj.attributes.hs_color[1] || 0) / 100, 0, 1),
    ]);
  }

  return [255, 255, 255];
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
