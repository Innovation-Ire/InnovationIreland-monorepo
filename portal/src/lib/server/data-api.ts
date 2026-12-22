import { RDSDataClient } from '@aws-sdk/client-rds-data';

export const dataApi = new RDSDataClient({ maxAttempts: 1 });

dataApi.middlewareStack.add(
	(next) => async (args) => {
		const result = await next(args);
		// Better Auth's Drizzle adapter reads rowCount, while the Data API names it numberOfRecordsUpdated.
		if ('numberOfRecordsUpdated' in result.output) {
			Object.assign(result.output, { rowCount: result.output.numberOfRecordsUpdated });
		}
		return result;
	},
	{ step: 'initialize', name: 'postgresRowCount' }
);
