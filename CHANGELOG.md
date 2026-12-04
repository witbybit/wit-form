# Changelog

Each version's section becomes its GitHub release notes. Merging a version bump to `main` publishes it to npm.

## 0.3.0

### Added

- `trackPending(promise)` and `isPending` on `useField`, `<Field>` and `useFieldArray`, and `trackPending` on `useForm` and `useFormContext`, for work that sets a value later, like a file upload. `formState.isPending` is `true` while any of it runs.
- `handleSubmit` waits for pending work, then validates and submits the new values. `useForm({ whilePending: 'ignore' })` makes it do nothing instead.
- A tracked promise that rejects becomes the field's error (or a form error) and blocks submit until the value changes.

### Changed

- Calling `handleSubmit` again while a submit is waiting, validating or running an async `onSubmit` returns that submit instead of starting another, so a double click submits once.
- Smaller bundle: apps only include the internal state they use, and `FormProvider` on its own is about 2.3 kB gzipped instead of 3.9 kB.
- `useFormContext` also returns `validateFields` and `validateFieldsAsync`, and its `resetInitialValues` now clears schema and form errors like `useForm`'s does.

### Fixed

- `useFieldArray`'s `append` used outdated `ancestors` when they changed between renders.

## 0.2.0

### Added

- Async validators, with `debounceValidation` and `isValidating`.
- Standard Schema support (Zod, Valibot, ArkType, Yup 1.7+) for fields, field arrays and the whole form.
- Type-safe field names with `createFormHooks<Values>()`.
- `formState` and `useFormState()`: `isValid`, `isDirty`, `isSubmitted`, `isSubmitSuccessful`, `submitCount`, `isValidating`, `errors`, `formErrors`.
- `setError`, `clearErrors`, `setFormErrors`, `setFocus`, focusing the first invalid field, and validation `mode`.
- Field array `prepend`, `swap`, `move`, `update`, `replace`, and removing several rows.

### Fixed

- Nested field arrays keep their values when rows are added, and `getValues()` includes nested initial values.

## 0.1.0

- First release: a Jotai port of react-recoil-form with the same API.
