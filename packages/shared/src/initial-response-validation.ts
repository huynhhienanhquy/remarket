import contracts from "./response-contracts-initial.js";
import { createResponseValidator } from "./response-validator.js";

export const initialResponseValidator = createResponseValidator(contracts);
