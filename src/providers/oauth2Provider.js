import { env } from "~/config/environment";

const { OAuth2 } = require("oauth");
const oauth2 = new OAuth2(
  env.GOOGLE_CLIENT_ID,
  env.GOOGLE_CLIENT_SECRET,
  "https://accounts.google.com/",
  "o/oauth2/auth",
  "o/oauth2/token",
  null
);
module.exports = oauth2;
