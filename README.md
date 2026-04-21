# HA Popup Menu

HA Popup Menu is a standalone Home Assistant frontend module with a popup menu system for Lovelace dashboards.

## Installation

Run the build to generate `dist/popup-menu.js`, then copy that file to a location served by Home Assistant, such as `/config/www/ha-popup-menu/popup-menu.js`.

Register it as a Lovelace resource:

```yaml
resources:
  - url: /local/ha-popup-menu/popup-menu.js
    type: module
```

## Usage

Add the built bundle as a Home Assistant Lovelace resource, then trigger it with `fire-dom-event`.

## Configuration

Use these fields inside `popup_menu`:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `type` | string | Yes | Popup type. Supported values: `toggles`, `entities`, `light`, `climate`. |
| `title` | string | No | Optional popup title shown in the header. |
| `theme` | string | No | `auto`, `light`, `dark`, or `transparent`. Default is `auto`. |
| `position` | string | No | `bottom-center`, `bottom-left`, `bottom-right`, `top-center`, `top-left`, or `top-right`. Default is `bottom-center`. |
| `width` | number or string | No | Custom popup width. Use a number like `220`, a pixel string like `240px`, or `auto`. If omitted, the popup defaults to `auto` width. |
| `compact` | boolean | No | When `true`, `entities` renders a one-line compact layout with tighter spacing. |
| `entity` | string | For `light` and `climate` | Entity ID used by entity-based popup types. The `light` popup inspects the light capabilities first and shows a brightness slider, color wheel, or both as supported. The climate popup shows a compact Home Assistant-style temperature control with mode chips. |
| `entities` | array | For `toggles` and `entities` | List of row configs used by list-style popups. |

### Toggles row config

Each item in `popup_menu.entities` for `toggles` supports these fields:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `entity` | string | Yes | Entity ID for the row. |
| `label` | string | No | Custom label. If omitted, the entity friendly name is used. |
| `service` | string | No | Override the default toggle service with a custom service such as `switch.turn_on`. |
| `service_data` | object | No | Service data used with `service`. |
| `data` | object | No | Alias for `service_data`. |

### Entities row config

Each item in `popup_menu.entities` for `entities` supports these fields:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `entity` | string | Yes | Entity ID for the row. |
| `label` | string | No | Custom label. If omitted, the entity friendly name is used. |
| `icon` | string | No | Custom icon. If omitted, Home Assistant renders the entity icon. |
| `action` | string | No | Row action: `more-info`, `toggle`, or `none`. Default is `more-info`. |
| `toggle` | boolean | No | Force whether the row shows a switch on the right. By default, rows with `on` or `off` state render a switch. |
| `secondary_text` | string | No | Secondary line shown under the row label. |
| `state_text` | string | No | Override the trailing state text when no switch is shown. |
| `service` | string | No | Override the default toggle service with a custom service such as `switch.turn_on`. |
| `service_data` | object | No | Service data used with `service`. |
| `data` | object | No | Alias for `service_data`. |

### Toggle list

```yaml
tap_action:
  action: fire-dom-event
  popup_menu:
    type: toggles
    title: Quick Controls
    theme: auto
    position: bottom-center
    width: 220
    entities:
      - entity: switch.fan
        label: Fan
      - entity: switch.pump
        label: Pump
      - entity: input_boolean.sleep_mode
        label: Sleep

```

### Entities

```yaml
tap_action:
  action: fire-dom-event
  popup_menu:
    type: entities
    compact: true
    title: Living Room
    theme: auto
    position: bottom-center
    width: 280
    entities:
      - entity: light.floor_lamp
        secondary_text: Accent light
      - entity: climate.living_room
        secondary_text: Thermostat
      - entity: sensor.living_room_temperature
        secondary_text: Current temperature
        action: none
```

### Light

```yaml
tap_action:
  action: fire-dom-event
  popup_menu:
    type: light
    title: Bedroom
    theme: light
    position: top-center
    width: 240px
    entity: light.bedroom
```

The unified `light` popup checks `supported_color_modes` and `color_mode` first.

### Light example with color support

```yaml
tap_action:
  action: fire-dom-event
  popup_menu:
    type: light
    title: Lamp
    theme: dark
    position: bottom-left
    width: 240
    entity: light.lamp_rgb
```

### Climate

```yaml
tap_action:
  action: fire-dom-event
  popup_menu:
    type: climate
    title: Living Room
    theme: auto
    position: bottom-right
    width: 260
    entity: climate.living_room
```

## Build

```sh
npm install
npm run build
```

The build command creates `dist/popup-menu.js`. That is the JavaScript module file you register as the Lovelace resource.

## Credits

- [sian-lee-sa/honeycomb-menu](https://github.com/sian-lee-sa/honeycomb-menu) for the `fire-dom-event` popup invocation pattern that helped shape this standalone implementation.

## License

This project is licensed under the MIT License.
