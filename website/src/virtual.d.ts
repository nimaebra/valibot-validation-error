declare module 'virtual:docs' {
  export const DOC_PAGES: import('./data/docs').DocPage[];
}
declare module 'virtual:docs-index' {
  export const DOC_INDEX: Pick<
    import('./data/docs').DocPage,
    'slug' | 'title' | 'category' | 'summary'
  >[];
}
declare module 'virtual:examples' {
  export const EXAMPLES: import('./data/examples').ExampleItem[];
}
declare module 'virtual:recipes' {
  export const RECIPES: import('./data/recipes').Recipe[];
  export const SUBPATHS: import('./data/recipes').Subpath[];
  export const PRIVACY_SAMPLE: import('./data/docs').CodeSample;
}
declare module 'virtual:site' {
  export const VERSION: string;
  export const SIZES: Record<
    'minimal' | 'core' | 'standardSchema' | 'http' | 'cli' | 'oneLocale' | 'allLocales',
    string
  >;
}
