FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY angular.json tsconfig.json ./
COPY projects/ ./projects/
RUN npx ng build avero-ui --configuration production \
    && npx ng build playground --configuration production

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4000
COPY --from=build --chown=node:node /app/dist/playground/ ./dist/playground/
USER node
EXPOSE 4000
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:4000/accordion').then(async r=>{if(!r.ok||!/<h1[^>]*>Accordion<\/h1>/.test(await r.text()))process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "dist/playground/server/server.mjs"]
