// Global Jest setup: official in-memory mock for AsyncStorage (no native module in tests).
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
