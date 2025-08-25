# Nabla Font COLRv1 Implementation Guide

## Overview

This document describes the implementation of the Nabla Google Font with custom brand colors using COLRv1 (Color Font Version 1) technology in the Byte Bark application.

## What is Nabla?

Nabla is a variable color font that supports COLRv1, which allows for multi-layered, gradient-filled typography with customizable color palettes. Unlike traditional fonts that render in a single color, Nabla can display multiple colors within each character.

## Implementation Details

### Font Loading

The Nabla font is loaded via HTML `<link>` tags in `src/client/index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nabla&display=swap" rel="stylesheet">
```

This approach provides better performance and compatibility compared to CSS `@import`.

### Brand Color Variables

The implementation uses CSS custom properties for brand colors:

```css
--bb-nabla-c0: #ffffff;  /* light accent (white) */
--bb-nabla-c1: #389cff;  /* brand blue */
--bb-nabla-c2: #3000a0;  /* deep indigo */
--bb-nabla-c3: #943ada;  /* violet */
```

### COLRv1 Color Palette Mapping

The core implementation uses `@font-palette-values` to map Nabla's color layers to our brand colors:

```css
@font-palette-values --bb-nabla {
    font-family: 'Nabla';
    base-palette: 0;
    override-colors:
        0 var(--bb-nabla-c0),  1 var(--bb-nabla-c1),  2 var(--bb-nabla-c2),  3 var(--bb-nabla-c3),
        /* ... continues for 64 color indices ... */
        60 var(--bb-nabla-c0), 61 var(--bb-nabla-c1), 62 var(--bb-nabla-c2), 63 var(--bb-nabla-c3);
}
```

### CSS Class Application

The Nabla font with custom colors is applied using the `.brand-nabla` class:

```css
.site-title.brand-nabla,
.hero-site-title.brand-nabla {
    font-family: 'Nabla', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
    font-weight: 400;
    background: none !important;
    -webkit-background-clip: initial !important;
    background-clip: initial !important;
    -webkit-text-fill-color: initial !important;
    color: inherit !important;
    font-palette: --bb-nabla;
}
```

### Fallback Implementation

For browsers that don't support `font-palette` or when the font fails to load, a gradient fallback is provided:

```css
@supports not (font-palette: normal) {
  .site-title.brand-nabla,
  .hero-site-title.brand-nabla {
      background-image: linear-gradient(110deg, var(--bb-nabla-c0) 0%, var(--bb-nabla-c1) 25%, var(--bb-nabla-c2) 75%, var(--bb-nabla-c3) 100%) !important;
      -webkit-background-clip: text !important;
      background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
      color: transparent !important;
  }
}
```

## Browser Support

### COLRv1 and font-palette support:
- ✅ Chrome 101+ (March 2022)
- ✅ Firefox 107+ (November 2022)
- ✅ Safari 15.4+ (March 2022)
- ✅ Edge 101+ (April 2022)

### Fallback gradient support:
- ✅ All modern browsers with `-webkit-background-clip: text` support
- ✅ Chrome, Safari, Firefox, Edge (all recent versions)

## Usage in Components

To use the Nabla font with brand colors in React components:

```tsx
// Apply both brand-shared and brand-nabla classes
<h1 className="site-title brand-shared brand-nabla" data-brand="logo">
  <BrandTitle />
</h1>
```

## Customization

### Changing Brand Colors

To modify the brand colors, update the CSS custom properties in `src/client/css/main.css`:

```css
:root {
    --bb-nabla-c0: #your-color-1;  /* light accent */
    --bb-nabla-c1: #your-color-2;  /* primary brand */
    --bb-nabla-c2: #your-color-3;  /* secondary brand */
    --bb-nabla-c3: #your-color-4;  /* accent color */
}
```

### Alternative Color Arrangements

The implementation includes an alternative palette (`--bb-nabla-alt`) for different color arrangements:

```css
/* Use alternative color arrangement */
.site-title.brand-nabla {
    font-palette: --bb-nabla-alt;
}
```

## Troubleshooting

### Font Not Loading
1. Check network connectivity to Google Fonts
2. Verify CSP (Content Security Policy) allows Google Fonts
3. Ensure the HTML `<link>` tags are properly placed in the `<head>` section

### Colors Not Appearing
1. Verify browser supports `font-palette` property
2. Check if fallback gradient is working (indicates COLRv1 issue)
3. Ensure `.brand-nabla` class is applied to the element
4. Check if CSS custom properties are defined correctly

### Development Environment Issues
In development environments with restricted network access, the font may not load. The gradient fallback will ensure the correct brand colors are still displayed.

## Performance Considerations

- Font loading uses `display=swap` for optimal performance
- Preconnect links warm up the connection to Google Fonts
- CSS custom properties allow for efficient color theme changes
- Fallback gradient ensures no FOUC (Flash of Unstyled Content)

## References

- [Nabla Font on Google Fonts](https://fonts.google.com/specimen/Nabla)
- [Nabla Documentation](https://nabla.typearture.com/)
- [COLRv1 Specification](https://nabla.typearture.com/whatisCOLRV1.html)
- [MDN font-palette documentation](https://developer.mozilla.org/en-US/docs/Web/CSS/font-palette)
- [CSS @font-palette-values](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-palette-values)