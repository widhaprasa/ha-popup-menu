# HA Popup Menu

HA Popup Menu is a standalone Home Assistant frontend module with a popup menu system for Lovelace dashboards.

The event-driven popup trigger pattern in this project was inspired by [honeycomb-menu](https://github.com/sian-lee-sa/honeycomb-menu), which was a useful reference for opening a popup from a `fire-dom-event` action.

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

This event style follows the same general Home Assistant interaction pattern used by honeycomb-menu: the card fires a DOM event and passes popup configuration in the event detail.

## Configuration

Use these fields inside `popup_menu`:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `type` | string | Yes | Popup type. Supported values: `toggle-list`, `light-brightness`, `light-rgb`. |
| `title` | string | No | Optional popup title shown in the header. |
| `theme` | string | No | `auto`, `light`, `dark`, `floating`, or `transparent`. Default is `auto`. |
| `position` | string | No | `bottom-center`, `bottom-left`, `bottom-right`, `top-center`, `top-left`, or `top-right`. Default is `bottom-center`. |
| `width` | number or string | No | Custom popup width. Use a number like `220`, a pixel string like `240px`, or `auto`. If omitted, the popup defaults to `auto` width. |
| `entity` | string | For `light-brightness` and `light-rgb` | Entity ID used by light popup types. The RGB popup uses the Home Assistant circular color wheel plus a brightness slider. |
| `entities` | array | For `toggle-list` | List of row configs used by the toggle list popup. |

### Toggle list row config

Each item in `popup_menu.entities` supports these fields:

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `entity` | string | Yes | Entity ID for the row. |
| `label` | string | No | Custom label. If omitted, the entity friendly name is used. |
| `service` | string | No | Override the default toggle service with a custom service such as `switch.turn_on`. |
| `service_data` | object | No | Service data used with `service`. |
| `data` | object | No | Alias for `service_data`. |

### Toggle list

```yaml
tap_action:
	action: fire-dom-event
	popup_menu:
		type: toggle-list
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

### Brightness only

```yaml
tap_action:
	action: fire-dom-event
	popup_menu:
		type: light-brightness
		title: Bedroom
		theme: light
		position: top-center
		width: 240px
		entity: light.bedroom
```

### RGB light

```yaml
tap_action:
	action: fire-dom-event
	popup_menu:
		type: light-rgb
		title: Lamp
		theme: dark
		position: bottom-left
		width: 240
		entity: light.lamp_rgb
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
