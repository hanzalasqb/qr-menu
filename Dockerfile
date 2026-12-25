# Used by container hosts such as SnapDeploy. Starts the demo hotel, see scripts/host.mjs.
FROM node:24-slim
# QR cards are drawn as pictures, so the server needs a font of its own.
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-fund --no-audit
COPY . .
RUN npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "scripts/host.mjs"]
