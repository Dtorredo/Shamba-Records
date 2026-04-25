FROM node:20-alpine

WORKDIR /app

# Copy package files and install production dependencies
COPY package*.json ./
RUN npm install

# Copy application code
COPY . .

# Set environment
ENV NODE_ENV=production
ENV PORT=5001

EXPOSE 5001

# Start the application
CMD ["npm", "start"]
