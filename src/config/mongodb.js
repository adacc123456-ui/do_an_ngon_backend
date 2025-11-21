/* eslint-disable no-console */
import { env } from "~/config/environment";
const { MongoClient, ServerApiVersion } = require("mongodb");

let capybaraDatabaseinstance = null;
const mongoClientInstance = new MongoClient(env.MONGODB_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true
  }
});

// Kết nối
export const CONNECT_DB = async () => {
  console.log("Connecting to MongoDB cloud Atlas...");
  await mongoClientInstance.connect();
  capybaraDatabaseinstance = mongoClientInstance.db(env.DATABASE_NAME);
  console.log("Connected to MongoDB cloud Atlas.");
};

export const GET_DB = () => {
  if (!capybaraDatabaseinstance)
    throw new Error("Must connect to Database first");
  return capybaraDatabaseinstance;
};
// Đóng kết nối
export const CLOSE_DB = async () => {
  console.log("Disconnecting from MongoDB Cloud Atlas...");
  await mongoClientInstance.close();
  console.log("Disconnected from MongoDB Cloud Atlas.");
};
