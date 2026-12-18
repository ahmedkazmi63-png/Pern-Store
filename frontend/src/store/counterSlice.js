import { createSlice } from "@reduxjs/toolkit";

const counterSlice = createSlice({
  name: "counter",
  initialState: { value: 1 },
  reducers: {
    increment: (state) => {
      state.value += 1;
    },
    decrement: (state) => {
      state.value = Math.max(1, state.value - 1);
    },
    setQuantity: (state, action) => {
      state.value = Math.max(1, Number(action.payload) || 1);
    },
    resetQuantity: (state) => {
      state.value = 1;
    },
  },
});

export const { increment, decrement, setQuantity, resetQuantity } = counterSlice.actions;
export default counterSlice.reducer;