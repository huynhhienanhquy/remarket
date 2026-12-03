import { getRandomValues } from "expo-crypto";
import { Platform } from "react-native";

// AG-UI generates request IDs with the platform RNG.
if (Platform.OS !== "web" && !globalThis.crypto?.getRandomValues) {
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { ...globalThis.crypto, getRandomValues },
  });
}
