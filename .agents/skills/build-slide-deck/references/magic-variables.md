# Magic variables

These values are computed at render time by the slide runtime.

## Current magic variables

- `slide_id`
- `slide_number`
- `slide_count`
- `deck_title`
- `deck_date`
- any custom `manifest.json.globals` entries

## Direct binding example

```html
<span>№<span data-bind="magic:slide_number"></span> / <span data-bind="magic:slide_count"></span></span>
```

## Token interpolation inside slide-data values

Values in `slides/<id>.json` may reference magic variables with token syntax:

```json
{
  "event_line": {
    "type": "text",
    "value": "O’Reilly · Zero to Agent · {{deck_date}}"
  }
}
```

At render time, `{{deck_date}}` becomes the deck date.

## Custom globals in `manifest.json`

Decks may also define reusable globals in `manifest.json`:

```json
{
  "globals": {
    "event_line": "Greg Ceccarelli · Lightning Talk · {{deck_date}}",
    "footer": "https://arcturus-labs.com"
  }
}
```

Those values become available anywhere token interpolation runs:

```json
{
  "footnote": {
    "type": "text",
    "value": "{{footer}}"
  }
}
```
