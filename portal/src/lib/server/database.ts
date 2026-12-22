import { drizzle as aurora } from 'drizzle-orm/aws-data-api/pg';
import { drizzle as postgres } from 'drizzle-orm/node-postgres';
import { dataApi } from './data-api';

const { CLUSTER_ARN, DATABASE_SECRET_ARN, DATABASE_URL } = process.env;

export const db = CLUSTER_ARN && DATABASE_SECRET_ARN
	? aurora(dataApi, { database: 'portal', resourceArn: CLUSTER_ARN, secretArn: DATABASE_SECRET_ARN })
	: postgres({ connection: { connectionString: DATABASE_URL, max: 4 } });
