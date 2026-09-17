# AveroUi

## Input

Import `AvInput` from `avero-ui` and add it to your component's `imports`.

```html
<label for="name">Name</label>
<input avInput id="name" avSize="md" placeholder="Your name" />
<input avInput aria-label="Disabled example" disabled />
```

`avSize` accepts `sm` (32px), `md` (40px, default), and `lg` (48px).
Styles are included automatically. Native `size`, `disabled`, `[disabled]`,
and disabled fieldsets retain their browser behavior. Use this component on
text-like inputs (text, email, password, search, tel, url, number).
Colors and radius can be customized with the `--av-input-*` CSS variables
defined in `src/lib/input/input.scss`.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.0.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the library, run:

```bash
ng build avero-ui
```

This command will compile your project, and the build artifacts will be placed in the `dist/` directory.

### Publishing the Library

Once the project is built, you can publish your library by following these steps:

1. Navigate to the `dist` directory:

   ```bash
   cd dist/avero-ui
   ```

2. Run the `npm publish` command to publish your library to the npm registry:
   ```bash
   npm publish
   ```

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
