# Pin to the same @playwright/test version (1.65.1). Tag verified on MCR: v1.65.1-noble.
FROM mcr.microsoft.com/playwright:v1.65.1-noble

WORKDIR /work

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV CI=1
CMD ["npx", "playwright", "test"]
