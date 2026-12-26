import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

// Scope the shared height to controls so badges keep their compact scale.
const controlSizes = {
  "--size-element-sm": "var(--armillary-control-size)",
  "--size-element-md": "var(--armillary-control-size)",
  "--size-element-lg": "var(--armillary-control-size)",
};

const fieldControlBase = {
  ...controlSizes,
  borderRadius: "var(--armillary-radius)",
  backgroundColor: "var(--armillary-canvas)",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "var(--armillary-control-border)",
  color: "var(--armillary-text)",
  ":hover": {
    borderColor: "var(--armillary-text)",
    boxShadow: "none",
  },
  ":focus-within": {
    borderColor: "var(--armillary-accent)",
    boxShadow:
      "0 0 0 1px var(--armillary-accent), 0 0 0 4px color-mix(in srgb, var(--armillary-accent) 14%, transparent)",
  },
};

const selectorInputBase = {
  ...fieldControlBase,
  ":focus-visible": {
    outline: "none",
    borderColor: "var(--armillary-accent)",
    boxShadow:
      "0 0 0 1px var(--armillary-accent), 0 0 0 4px color-mix(in srgb, var(--armillary-accent) 14%, transparent)",
  },
};

const fieldControlStatus = (borderToken: string, focusShadowColor: string) => ({
  borderColor: borderToken,
  ":hover": {
    borderColor: borderToken,
    boxShadow: `0 0 0 2px color-mix(in srgb, ${focusShadowColor} 18%, transparent)`,
  },
  ":focus-within": {
    borderColor: borderToken,
    boxShadow: `0 0 0 1px ${borderToken}, 0 0 0 4px color-mix(in srgb, ${focusShadowColor} 18%, transparent)`,
  },
});

const selectorStatus = (borderToken: string, focusShadowColor: string) => ({
  ...fieldControlStatus(borderToken, focusShadowColor),
  ":focus-visible": {
    outline: "none",
    borderColor: borderToken,
    boxShadow: `0 0 0 1px ${borderToken}, 0 0 0 4px color-mix(in srgb, ${focusShadowColor} 18%, transparent)`,
  },
});

const fieldControlDisabled = {
  backgroundColor: "var(--armillary-recessed)",
  borderColor: "var(--armillary-border)",
  boxShadow: "none",
  opacity: "0.65",
};

const fieldControlReadonly = {
  backgroundColor: "var(--armillary-recessed)",
  borderColor: "var(--armillary-control-border)",
  boxShadow: "none",
};

const popupSurface = {
  borderRadius: "var(--armillary-panel-radius)",
  backgroundColor: "var(--armillary-surface)",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor: "var(--armillary-border)",
  boxShadow: "var(--armillary-shadow-sheet)",
};

const optionRowBase = {
  borderRadius: "var(--radius-inner)",
};

const optionRowSelected = {
  backgroundColor: "color-mix(in srgb, var(--armillary-text) 7%, transparent)",
  color: "var(--armillary-text)",
  fontWeight: "500",
};

/*
 * Armillary theme, extracted from Orrery's active Direction B palette.
 * Preserves distinct semantic roles: brand orange, ink primary actions,
 * teal agent activity, and amber attention (see docs/adr/0001-armillary-theme-and-token-prefix.md).
 */
export const armillaryTheme = defineTheme({
  name: "armillary",
  extends: neutralTheme,
  // Named here as well as in `tokens`: the touch type scale (below 1024px) resets the font
  // families from this setting, which would otherwise bring back the base theme's Figtree.
  typography: {
    body: { family: "Inter Variable", fallbacks: "Inter, system-ui, sans-serif" },
    heading: { family: "Manrope Variable", fallbacks: "Manrope, system-ui, sans-serif" },
    code: { family: "ui-monospace", fallbacks: '"SFMono-Regular", Consolas, monospace' },
  },
  localTokens: {
    "--armillary-ink": "#111113",
    "--armillary-cream": "#f6f3ec",
    "--armillary-orange": "#f2561d",
    "--armillary-canvas": ["#ffffff", "#141416"],
    "--armillary-text": ["#111113", "#f2f2f4"],
    "--armillary-surface": ["#ffffff", "#19191c"],
    "--armillary-recessed": ["#f4f4f5", "#212125"],
    "--armillary-sidebar": ["#f1f0ec", "#09090a"],
    "--armillary-muted": ["#60606b", "#aeafb9"],
    "--armillary-border": ["#e6e6e2", "#303036"],
    "--armillary-control-border": ["#8a8a95", "#6b6b77"],
    "--armillary-accent": ["#111113", "#f2f2f4"],
    "--armillary-accent-hover": ["#2e2e34", "#dcdce1"],
    "--armillary-on-accent": ["#ffffff", "#0b0b0d"],
    "--armillary-agent": ["#0b7a6f", "#3fd0bc"],
    "--armillary-agent-fill": ["#e6f4f1", "#0f2a27"],
    "--armillary-attention-text": ["#8a4a06", "#f7c26b"],
    "--armillary-attention-fill": ["#fef6ea", "#241b0d"],
    "--armillary-attention-line": ["#c2670a", "#f5a524"],
    "--armillary-error": ["#b42318", "#f97066"],
    "--armillary-error-fill": ["#fdecea", "#2b1513"],
    "--armillary-success": ["#067647", "#4ade9b"],
    "--armillary-success-fill": ["#e7f6ee", "#0f2a1b"],
    "--armillary-radius": "10px",
    "--armillary-panel-radius": "16px",
    "--armillary-sans": "'Inter Variable', Inter, system-ui, sans-serif",
    "--armillary-display": "'Manrope Variable', Manrope, system-ui, sans-serif",
    "--armillary-serif": "Georgia, serif",
    "--armillary-mono": 'ui-monospace, "SFMono-Regular", Consolas, monospace',
    // `light-dark()` only accepts `<color>`, never a full shadow list, so each layer pairs its
    // light and dark colors individually (matching Astryx neutralTheme). Dark shadows and sheet
    // elevation are inferred because `tokens.css` defines neither — flagged for designer sign-off.
    "--armillary-shadow-card":
      "0 3px 10px -3px light-dark(rgb(16 24 40 / 6%), rgb(0 0 0 / 22%)), 0 1px 2px light-dark(rgb(16 24 40 / 4%), rgb(0 0 0 / 16%))",
    "--armillary-shadow-sheet":
      "0 2px 4px light-dark(rgb(16 24 40 / 5%), rgb(0 0 0 / 42%)), 0 16px 40px -8px light-dark(rgb(16 24 40 / 12%), rgb(0 0 0 / 55%)), inset 0 0 0 1px light-dark(transparent, rgb(255 255 255 / 9%))",
    "--armillary-shadow-overlay":
      "0 2px 4px light-dark(rgb(16 24 40 / 6%), rgb(0 0 0 / 48%)), 0 32px 80px -12px light-dark(rgb(16 24 40 / 15%), rgb(0 0 0 / 68%)), inset 0 0 0 1px light-dark(transparent, rgb(255 255 255 / 12%))",
  },
  tokens: {
    "--color-background-body": "var(--armillary-canvas)",
    "--color-background-card": "var(--armillary-surface)",
    "--color-background-popover": "var(--armillary-surface)",
    "--color-background-surface": "var(--armillary-surface)",
    "--color-background-muted": "var(--armillary-recessed)",
    "--color-text-primary": "var(--armillary-text)",
    "--color-text-secondary": "var(--armillary-muted)",
    "--color-icon-primary": "var(--armillary-text)",
    "--color-icon-secondary": "var(--armillary-muted)",
    "--color-border": "var(--armillary-border)",
    "--color-border-emphasized": "var(--armillary-control-border)",
    "--color-overlay": "light-dark(rgb(17 17 19 / 36%), rgb(0 0 0 / 64%))",
    "--color-accent": "var(--armillary-accent)",
    "--color-on-accent": "var(--armillary-on-accent)",
    "--color-text-accent": "var(--armillary-accent)",
    "--color-icon-accent": "var(--armillary-accent)",
    "--color-accent-muted": "var(--armillary-recessed)",
    "--color-error": "var(--armillary-error)",
    "--color-error-muted": "var(--armillary-error-fill)",
    "--color-text-error": "var(--armillary-error)",
    "--color-on-error": "var(--armillary-on-accent)",
    "--color-on-error-muted": "var(--armillary-error)",
    "--color-success": "var(--armillary-success)",
    "--color-success-muted": "var(--armillary-success-fill)",
    "--color-text-success": "var(--armillary-success)",
    "--color-on-success-muted": "var(--armillary-success)",
    "--color-warning-muted": "var(--armillary-attention-fill)",
    "--color-text-warning": "var(--armillary-attention-text)",
    "--color-on-warning-muted": "var(--armillary-attention-text)",
    "--font-family-body": "var(--armillary-sans)",
    "--font-family-heading": "var(--armillary-display)",
    "--font-family-code": "var(--armillary-mono)",
    "--radius-element": "var(--armillary-radius)",
    "--radius-container": "var(--armillary-panel-radius)",
    "--radius-inner": "6px",
    "--radius-page": "24px",
    "--shadow-low": "var(--armillary-shadow-card)",
    "--shadow-med": "var(--armillary-shadow-sheet)",
    "--shadow-high": "var(--armillary-shadow-overlay)",
    "--shadow-inset-hover":
      "inset 0px 0px 0px 2px color-mix(in srgb, var(--armillary-accent) 28%, transparent)",
    "--shadow-inset-selected":
      "inset 0px 0px 0px 2px color-mix(in srgb, var(--armillary-accent) 52%, transparent)",
    "--shadow-inset-success":
      "inset 0px 0px 0px 2px color-mix(in srgb, var(--armillary-success) 24%, transparent)",
    "--shadow-inset-warning":
      "inset 0px 0px 0px 2px color-mix(in srgb, var(--armillary-attention-line) 24%, transparent)",
    "--shadow-inset-error":
      "inset 0px 0px 0px 2px color-mix(in srgb, var(--armillary-error) 24%, transparent)",
  },
  components: {
    card: {
      base: {
        borderRadius: "var(--armillary-panel-radius)",
        padding: "var(--spacing-4)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--color-border)",
        boxShadow: "var(--armillary-shadow-card)",
      },
    },
    "clickable-card": {
      base: {
        borderRadius: "var(--armillary-panel-radius)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--color-border)",
        boxShadow: "var(--armillary-shadow-card)",
      },
    },
    section: {
      base: {
        padding: "var(--spacing-4)",
      },
      "variant:section": {
        borderRadius: "var(--armillary-panel-radius)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--color-border)",
        boxShadow: "var(--armillary-shadow-card)",
      },
      "variant:muted": {
        borderRadius: "var(--armillary-panel-radius)",
        borderWidth: "0",
        backgroundColor: "var(--armillary-recessed)",
      },
      "variant:transparent": {
        borderRadius: "0",
      },
    },
    "side-nav": {
      base: {
        backgroundColor: "var(--armillary-sidebar)",
        paddingBlock: "var(--spacing-5)",
      },
      "mode:topbar": {
        backgroundColor: "transparent",
        paddingBlock: "var(--spacing-2)",
        paddingInline: "var(--spacing-3)",
        minBlockSize: "3.25rem",
        flex: "1 1 auto",
        minInlineSize: "0",
      },
    },
    "side-nav-item": {
      base: {
        borderRadius: "var(--armillary-radius)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "transparent",
        paddingInline: "calc(var(--spacing-2) - 1px)",
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "color-mix(in srgb, var(--armillary-text) 5%, transparent)",
        },
      },
      selected: {
        backgroundColor: "var(--armillary-surface)",
        borderColor: "var(--armillary-border)",
        color: "var(--armillary-text)",
        fontWeight: "600",
        boxShadow: "var(--armillary-shadow-card)",
        ":hover": {
          backgroundColor: "var(--armillary-surface)",
        },
      },
    },
    token: {
      base: {
        borderRadius: "var(--radius-full)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "color-mix(in srgb, currentColor 18%, transparent)",
      },
    },
    "tab-list": {
      base: {
        borderColor: "var(--armillary-border)",
      },
    },
    tab: {
      base: {
        borderRadius: "var(--armillary-radius)",
        color: "var(--armillary-muted)",
        ":hover": {
          color: "var(--armillary-text)",
          backgroundColor: "color-mix(in srgb, var(--armillary-text) 4%, transparent)",
        },
      },
      selected: {
        color: "var(--armillary-text)",
        fontWeight: "600",
      },
    },
    "tab-indicator": {
      selected: {
        backgroundColor: "var(--armillary-accent)",
      },
    },
    breadcrumbs: {
      base: {
        color: "var(--armillary-muted)",
      },
    },
    "breadcrumb-item": {
      base: {
        borderRadius: "var(--radius-inner)",
        color: "var(--armillary-muted)",
        ":hover": {
          color: "var(--armillary-text)",
        },
      },
    },
    "breadcrumb-item-menu-trigger": {
      base: {
        borderRadius: "var(--radius-inner)",
        color: "var(--armillary-muted)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
          color: "var(--armillary-text)",
        },
      },
    },
    "breadcrumb-menu": {
      base: popupSurface,
    },
    "dropdown-menu": {
      base: popupSurface,
      "presentation:bottom-sheet": {
        borderWidth: "0",
        borderRadius: "0",
        backgroundColor: "transparent",
        boxShadow: "none",
      },
    },
    "dropdown-menu-item": {
      base: {
        ...optionRowBase,
        color: "var(--armillary-text)",
      },
      "variant:destructive": {
        color: "var(--armillary-error)",
      },
    },
    "dropdown-menu-section-heading": {
      base: {
        color: "var(--armillary-muted)",
      },
    },
    "dropdown-menu-divider": {
      base: {
        backgroundColor: "var(--armillary-border)",
        borderColor: "var(--armillary-border)",
      },
    },
    popover: {
      base: popupSurface,
    },
    dialog: {
      base: {
        borderRadius: "var(--radius-page)",
        backgroundColor: "var(--armillary-surface)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-border)",
        boxShadow: "var(--armillary-shadow-overlay)",
      },
      "variant:fullscreen": {
        borderRadius: "0",
        borderWidth: "0",
        boxShadow: "none",
      },
    },
    "dialog-header": {
      base: {
        color: "var(--armillary-text)",
      },
    },
    "alert-dialog": {
      base: {
        borderRadius: "var(--radius-page)",
        backgroundColor: "var(--armillary-surface)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-border)",
        boxShadow: "var(--armillary-shadow-overlay)",
      },
    },
    drawer: {
      base: {
        backgroundColor: "var(--armillary-surface)",
        borderColor: "var(--armillary-border)",
        boxShadow: "var(--armillary-shadow-overlay)",
      },
      "side:end": {
        borderInlineStart: "1px solid var(--armillary-border)",
        borderStartStartRadius: "var(--armillary-panel-radius)",
        borderEndStartRadius: "var(--armillary-panel-radius)",
      },
      "side:start": {
        borderInlineEnd: "1px solid var(--armillary-border)",
        borderStartEndRadius: "var(--armillary-panel-radius)",
        borderEndEndRadius: "var(--armillary-panel-radius)",
      },
    },
    "drawer-header": {
      base: {
        color: "var(--armillary-text)",
      },
    },
    table: {
      base: {
        inlineSize: "100%",
        minInlineSize: "46rem",
        tableLayout: "auto",
      },
    },
    "table-scroll-wrapper": {
      base: {
        inlineSize: "100%",
        maxInlineSize: "100%",
        overflowX: "auto",
        WebkitOverflowScrolling: "touch",
        scrollbarWidth: "thin",
      },
    },
    "table-header-cell": {
      base: {
        color: "var(--armillary-muted)",
        fontWeight: "600",
        whiteSpace: "nowrap",
      },
    },
    "table-cell": {
      base: {
        verticalAlign: "middle",
      },
    },
    "progress-bar-track": {
      base: {
        backgroundColor:
          "color-mix(in srgb, var(--armillary-recessed) 50%, var(--armillary-surface))",
      },
    },
    "app-shell-sidenav": {
      base: {
        backgroundColor: "var(--armillary-sidebar)",
        borderInlineEnd: "1px solid var(--armillary-border)",
      },
    },
    "app-shell-header": {
      base: {
        backgroundColor: "var(--armillary-sidebar)",
        borderBlockEnd: "1px solid var(--armillary-border)",
      },
    },
    field: {
      base: {
        borderRadius: "var(--armillary-radius)",
      },
    },
    "empty-state-description": {
      base: {
        color: "var(--armillary-muted)",
        maxInlineSize: "42ch",
        textWrap: "pretty",
      },
    },
    "field-label": {
      base: {
        color: "var(--armillary-text)",
        fontWeight: "600",
      },
    },
    "field-status": {
      base: {
        borderRadius: "var(--armillary-radius)",
      },
      "type:error": {
        backgroundColor: "var(--armillary-error-fill)",
        color: "var(--armillary-error)",
      },
      "type:warning": {
        backgroundColor: "var(--armillary-attention-fill)",
        color: "var(--armillary-attention-text)",
      },
      "type:success": {
        backgroundColor: "var(--armillary-success-fill)",
        color: "var(--armillary-success)",
      },
    },
    "power-search": {
      base: controlSizes,
    },
    "text-input": {
      base: fieldControlBase,
      "status:error": fieldControlStatus("var(--armillary-error)", "var(--armillary-error)"),
      "status:warning": fieldControlStatus(
        "var(--armillary-attention-line)",
        "var(--armillary-attention-line)",
      ),
      "status:success": fieldControlStatus("var(--armillary-success)", "var(--armillary-success)"),
      disabled: fieldControlDisabled,
      readonly: fieldControlReadonly,
    },
    "text-area": {
      base: fieldControlBase,
      "status:error": fieldControlStatus("var(--armillary-error)", "var(--armillary-error)"),
      "status:warning": fieldControlStatus(
        "var(--armillary-attention-line)",
        "var(--armillary-attention-line)",
      ),
      "status:success": fieldControlStatus("var(--armillary-success)", "var(--armillary-success)"),
      disabled: fieldControlDisabled,
      readonly: fieldControlReadonly,
    },
    "text-area-control": {
      base: {
        color: "var(--armillary-text)",
      },
    },
    "text-area-counter": {
      base: {
        color: "var(--armillary-muted)",
      },
    },
    "number-input": {
      base: fieldControlBase,
      "status:error": fieldControlStatus("var(--armillary-error)", "var(--armillary-error)"),
      "status:warning": fieldControlStatus(
        "var(--armillary-attention-line)",
        "var(--armillary-attention-line)",
      ),
      "status:success": fieldControlStatus("var(--armillary-success)", "var(--armillary-success)"),
      disabled: fieldControlDisabled,
      readonly: fieldControlReadonly,
    },
    selector: {
      base: {
        ...controlSizes,
        borderRadius: "var(--armillary-radius)",
      },
      "variant:input": selectorInputBase,
      "variant:input+status:error": selectorStatus(
        "var(--armillary-error)",
        "var(--armillary-error)",
      ),
      "variant:input+status:warning": selectorStatus(
        "var(--armillary-attention-line)",
        "var(--armillary-attention-line)",
      ),
      "variant:input+status:success": selectorStatus(
        "var(--armillary-success)",
        "var(--armillary-success)",
      ),
      "variant:secondary": {
        backgroundColor: "var(--armillary-canvas)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-control-border)",
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
          borderColor: "var(--armillary-text)",
        },
      },
      "variant:ghost": {
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
        },
      },
      disabled: fieldControlDisabled,
      readonly: fieldControlReadonly,
    },
    "selector-popup": {
      base: popupSurface,
    },
    "selector-option-row": {
      base: optionRowBase,
      selected: optionRowSelected,
    },
    "multi-selector": {
      base: {
        ...controlSizes,
        borderRadius: "var(--armillary-radius)",
      },
      "variant:input": selectorInputBase,
      "variant:input+status:error": selectorStatus(
        "var(--armillary-error)",
        "var(--armillary-error)",
      ),
      "variant:input+status:warning": selectorStatus(
        "var(--armillary-attention-line)",
        "var(--armillary-attention-line)",
      ),
      "variant:input+status:success": selectorStatus(
        "var(--armillary-success)",
        "var(--armillary-success)",
      ),
      "variant:secondary": {
        backgroundColor: "var(--armillary-canvas)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-control-border)",
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
          borderColor: "var(--armillary-text)",
        },
      },
      "variant:ghost": {
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
        },
      },
      disabled: fieldControlDisabled,
      readonly: fieldControlReadonly,
    },
    "multi-selector-popup": {
      base: popupSurface,
    },
    "multi-selector-option": {
      base: optionRowBase,
      selected: optionRowSelected,
    },
    "checkbox-indicator": {
      base: {
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-control-border)",
        borderRadius: "var(--radius-inner)",
        backgroundColor: "var(--armillary-canvas)",
      },
      checked: {
        backgroundColor: "var(--armillary-accent)",
        borderColor: "var(--armillary-accent)",
        color: "var(--armillary-on-accent)",
      },
      "checked:indeterminate": {
        backgroundColor: "var(--armillary-accent)",
        borderColor: "var(--armillary-accent)",
        color: "var(--armillary-on-accent)",
      },
      disabled: {
        backgroundColor: "var(--armillary-recessed)",
        borderColor: "var(--armillary-border)",
      },
    },
    "checkbox-label": {
      base: {
        color: "var(--armillary-text)",
        fontWeight: "500",
      },
    },
    switch: {
      base: {
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-control-border)",
        backgroundColor: "var(--armillary-recessed)",
      },
      checked: {
        backgroundColor: "var(--armillary-accent)",
        borderColor: "var(--armillary-accent)",
      },
      disabled: {
        opacity: "0.6",
      },
    },
    "switch-thumb": {
      base: {
        backgroundColor: "var(--armillary-canvas)",
      },
      checked: {
        backgroundColor: "var(--armillary-on-accent)",
      },
    },
    "switch-label": {
      base: {
        color: "var(--armillary-text)",
        fontWeight: "500",
      },
    },
    "file-input": {
      base: {
        borderRadius: "var(--armillary-radius)",
        borderColor: "var(--armillary-control-border)",
        backgroundColor: "var(--armillary-recessed)",
      },
      "mode:dropzone": {
        borderRadius: "var(--armillary-panel-radius)",
        borderWidth: "1px",
        borderStyle: "dashed",
        borderColor: "var(--armillary-control-border)",
        backgroundColor: "var(--armillary-recessed)",
        ":hover": {
          borderColor: "var(--armillary-text)",
        },
      },
      "status:error": {
        borderColor: "var(--armillary-error)",
        backgroundColor: "var(--armillary-error-fill)",
      },
    },
    button: {
      base: {
        ...controlSizes,
        borderRadius: "var(--armillary-radius)",
        "--button-focus-offset": "2px",
      },
      "variant:primary": {
        backgroundColor: "var(--armillary-accent)",
        color: "var(--armillary-on-accent)",
        ":hover": {
          backgroundColor: "var(--armillary-accent-hover)",
        },
      },
      "variant:secondary": {
        backgroundColor: "var(--armillary-canvas)",
        color: "var(--armillary-text)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-control-border)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
          borderColor: "var(--armillary-text)",
        },
      },
      "variant:ghost": {
        backgroundColor: "transparent",
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
        },
      },
      "variant:destructive": {
        backgroundColor: "var(--armillary-error-fill)",
        color: "var(--armillary-error)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-error)",
        ":hover": {
          backgroundColor:
            "color-mix(in srgb, var(--armillary-error) 12%, var(--armillary-error-fill))",
        },
      },
    },
    "toggle-button": {
      base: {
        borderRadius: "var(--armillary-radius)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-control-border)",
        backgroundColor: "var(--armillary-canvas)",
        color: "var(--armillary-text)",
        ":hover": {
          backgroundColor: "var(--armillary-recessed)",
          borderColor: "var(--armillary-text)",
        },
      },
      "isPressed:true": {
        backgroundColor: "var(--armillary-accent)",
        borderColor: "var(--armillary-accent)",
        color: "var(--armillary-on-accent)",
        ":hover": {
          backgroundColor: "var(--armillary-accent-hover)",
          borderColor: "var(--armillary-accent-hover)",
          color: "var(--armillary-on-accent)",
        },
      },
    },
    "segmented-control": {
      base: {
        borderRadius: "var(--armillary-radius)",
        backgroundColor: "var(--armillary-recessed)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderColor: "var(--armillary-border)",
      },
    },
    "segmented-control-item": {
      base: {
        color: "var(--armillary-muted)",
        fontWeight: "500",
      },
      selected: {
        backgroundColor: "var(--armillary-canvas)",
        color: "var(--armillary-text)",
        fontWeight: "600",
        boxShadow: "var(--armillary-shadow-card)",
      },
    },
  },
});
