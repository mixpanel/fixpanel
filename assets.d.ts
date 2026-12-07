// Asset module types, so type checking does not depend on the build-generated next-env.d.ts.
/// <reference types="next/image-types/global" />

// Global stylesheets imported for side effects (app/layout.tsx). TS 7 checks side-effect imports.
declare module '*.css';
