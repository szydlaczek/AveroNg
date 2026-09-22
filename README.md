# Averong

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.8.

The playground uses Angular SSR with hydration. Each documentation route includes
its own title, description and canonical URL for `https://avero-ui.org`.
The Node server also serves `/robots.txt` and `/sitemap.xml`.

```bash
npx ng build playground --configuration production
npm run test:ssr
npm run serve:ssr:playground
```

Open `http://localhost:4000`. Production requires the server output as well as
browser assets. See [VPS deployment](deploy/vps/README.md) or
[Docker deployment](deploy/docker/README.md).

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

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

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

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
