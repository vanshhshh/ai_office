FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN corepack enable
CMD ["node", "-e", "console.log('Container scaffold')"]
