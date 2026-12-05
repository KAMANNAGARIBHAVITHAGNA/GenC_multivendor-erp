import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';
import { env } from '../config/env.config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Multi Vendor Ecommerce + ERP API',
      version: '1.0.0',
      description: 'Production Ready REST API for Multi Vendor Ecommerce + ERP System',
      contact: {
        name: 'DCODEX',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT || 5000}/api/v1`,
        description: 'Development Server',
      },
      {
        url: 'https://your-production-api.com/api/v1',
        description: 'Production Server',
      },
    ],
  },
  apis: ['./src/docs/**/*.yaml'], // Path to the API docs
};

export const swaggerSpec = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  // CSS customization can be added if needed
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
      },
    }),
  );
};
