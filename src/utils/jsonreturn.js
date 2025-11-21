import { StatusCodes } from "http-status-codes";

const json200 = (data, message = "") => {
  return { status: StatusCodes.OK, message: message, data: data };
};
const json400 = (message) => {
  return { status: StatusCodes.BAD_REQUEST, message: message };
};
export const JsonReturn = {
  json200,
  json400
};
