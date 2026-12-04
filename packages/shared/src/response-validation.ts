import contracts from "./response-contracts.js";
import { createResponseValidator } from "./response-validator.js";

let validator: ReturnType<typeof createResponseValidator> | undefined;
function responseValidator() {
  return validator ??= createResponseValidator(contracts);
}

export const apiSuccessStatus: ReturnType<typeof createResponseValidator>["apiSuccessStatus"] =
  (...args) => responseValidator().apiSuccessStatus(...args);
export const validApiResponse: ReturnType<typeof createResponseValidator>["validApiResponse"] =
  (...args) => responseValidator().validApiResponse(...args);
export const apiResponseIssue: ReturnType<typeof createResponseValidator>["apiResponseIssue"] =
  (...args) => responseValidator().apiResponseIssue(...args);
