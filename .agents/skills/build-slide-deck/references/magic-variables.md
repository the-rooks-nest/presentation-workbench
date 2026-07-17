# Magic variables

These values are computed at render time by the slide runtime.

## Current magic variables

- `slide_id`
- `slide_number`
- `slide_count`
- `deck_title`
- `deck_date`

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
