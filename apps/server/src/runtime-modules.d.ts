declare module '../runtime/api.js' {
  export function loadManifest(): Promise<any>;
  export function loadSlideData(slideId: string): Promise<any>;
  export function createSlideApi(args: { deckId: string; slideId: string }): any;
}

declare module '../runtime/bindings.js' {
  export function applyBindings(slide: any, manifest: any): any;
}

declare module '../runtime/style-editor.js' {
  export function applySavedStyles(slide: any): void;
  export function createStyleEditor(args: any): any;
}

declare module '../runtime/layout-editor.js' {
  export function applySavedLayouts(slide: any): void;
  export function createLayoutEditor(args: any): any;
}
