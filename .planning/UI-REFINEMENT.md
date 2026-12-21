# UI refinement

The user authorized direct edits with “Refine it” after being informed that the
required GSD workflow is unavailable. Existing phase plans remain unchanged.

## Scope

- Refine the existing Kokonut UI, Watermelon UI, Rare UI and SmoothUI adapters.
- Preserve routes, authentication, backend authorization and financial workflows.
- Improve touch targets, focus visibility, loading behavior and reduced motion.
- Keep existing dependencies and third-party credits.

## Verification

- `npm run lint`: passed.
- `npm run build`: passed, including PWA service worker generation.
- `npm test -- --run --maxWorkers=2 --testTimeout=15000`: all 213 tests in
  36 files passed. Two added login regressions cover disabled visibility during
  submission and concealing the password when switching account forms.
- Chromium review: 320, 390, 768 and 1440px in light and dark themes; verified
  44px tab and visibility targets, submit bounds, password focus, keyboard tab
  navigation, reduced-motion text behavior, and no browser runtime errors.
  Screenshots: `/tmp/ricgcw-ui-refinement/`.
- The initial tests run alongside the build timed out under load. A subsequent
  serial run was terminated before its summary. The final two-worker run above
  completed successfully; repository timeout settings were not changed.

No new dependencies or production deployment. The pre-existing Firebase hosting
cache change was left untouched.
