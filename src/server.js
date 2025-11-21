/* eslint-disable no-console */
/**

 * "A bit of fragrance clings to the hand that gives flowers!"
 */

import express from "express";
import exitHook from "async-exit-hook";
import { CONNECT_DB, CLOSE_DB } from "~/config/mongodb";
import { env } from "~/config/environment";
import { APIs } from "~/routes/index";
import { errorHandlingMiddleware } from "~/middlewares/errorHandlingMiddleware";
import { requestLogger } from "~/middlewares/requestLogger";
import { corsOptions } from "./config/cors";
import cors from "cors";

const START_SERVER = async () => {
  const app = express();

  app.use(cors(corsOptions));
  // Enable req.body json data
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogger);
  // Use API
  app.use("/api", APIs);
  //Middleware
  app.use(errorHandlingMiddleware);

  if (env.BUILD_MODE === "production") {
    app.listen(process.env.PORT, () => {
      console.log(
        `Production, Hi ${env.AUTHOR}, I am running at ${process.env.PORT}`
      );
    });
  } else {
    app.listen(env.APP_PORT, env.APP_HOST, () => {
      console.log(
        `Hello ${env.AUTHOR}, I am running at ${env.APP_HOST}:${env.APP_PORT}/`
      );
    });
  }

  exitHook(() => {
    CLOSE_DB();
  });
};

(async () => {
  try {
    await CONNECT_DB();
    START_SERVER();
  } catch (error) {
    console.error(error);
    process.exit(0);
  }
})();
