import seed from "@/fixtures/database.json" with { type: "json" };
import { databaseSeedSchema } from "@/fixtures/database-schema";

export default databaseSeedSchema.parse(seed);
