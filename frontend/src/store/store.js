import { configureStore } from "@reduxjs/toolkit";
import counterReducer from "./counterSlice";
import storeReducer from "./storeSlice";

export const store = configureStore({
  reducer: {
    counter: counterReducer,
    store: storeReducer,
  },
});