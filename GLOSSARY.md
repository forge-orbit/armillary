# Armillary

Armillary is Forge Orbit's design system built on Astryx. It turns Orrery's active visual language and reusable interface building blocks into standalone, consumer-agnostic packages.

## Language

**Astryx Primitive**:
A foundational UI component shipped by Astryx (such as a button, stack, table, or dialog) that Armillary composes without forking.
_Avoid_: base element, raw widget

**Theme**:
A package of Astryx visual token overrides defining palettes, typography, radii, elevation, and semantic roles across light and dark modes.
_Avoid_: stylesheet, skin

**Armillary Component**:
A reusable UI component composed from Astryx Primitives and a Theme that accepts data and callbacks through props, without routing or data fetching.
_Avoid_: shared widget, feature block

**Consumer**:
A host application (such as the Orrery web app or website) that integrates Armillary while owning routing, permissions, data fetching, and mutations.
_Avoid_: host app, client app

**Preview**:
The local showcase application used to inspect Armillary Components and stress cases across viewports, pointer modes, and appearances.
_Avoid_: demo app, playground
