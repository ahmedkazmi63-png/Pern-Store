import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const API = "/api";

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const fetchCategories = createAsyncThunk("store/fetchCategories", async () => {
  const res = await fetch(`${API}/categories`);
  return res.json();
});

export const fetchProducts = createAsyncThunk(
  "store/fetchProducts",
  async ({ q = "", categoryId = "", sortBy = "id", order = "asc", page = 1, limit = 5 } = {}) => {
    const params = new URLSearchParams({
      q,
      sortBy,
      order,
      page: String(page),
      limit: String(limit),
    });
    if (categoryId) params.set("categoryId", String(categoryId));
    const res = await fetch(`${API}/products?${params.toString()}`);
    return res.json();
  }
);

export const loginUser = createAsyncThunk("store/loginUser", async (credentials, thunkAPI) => {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) return thunkAPI.rejectWithValue(data.error || "Login failed");
  return data;
});

export const registerUser = createAsyncThunk("store/registerUser", async (payload, thunkAPI) => {
  const res = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) return thunkAPI.rejectWithValue(data.error || "Register failed");
  return data;
});

export const fetchCart = createAsyncThunk("store/fetchCart", async (_, thunkAPI) => {
  const token = thunkAPI.getState().store.token;
  const res = await fetch(`${API}/cart`, { headers: authHeaders(token) });
  if (!res.ok) return thunkAPI.rejectWithValue("Failed to load cart");
  return res.json();
});

export const addToCartApi = createAsyncThunk(
  "store/addToCartApi",
  async ({ productId, quantity }, thunkAPI) => {
    const token = thunkAPI.getState().store.token;
    const res = await fetch(`${API}/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify({ productId, quantity }),
    });
    if (!res.ok) return thunkAPI.rejectWithValue("Failed to add to cart");
    return res.json();
  }
);

export const updateCartQtyApi = createAsyncThunk(
  "store/updateCartQtyApi",
  async ({ productId, quantity }, thunkAPI) => {
    const token = thunkAPI.getState().store.token;
    const res = await fetch(`${API}/cart/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) return thunkAPI.rejectWithValue("Failed to update quantity");
    return res.json();
  }
);

export const removeCartItemApi = createAsyncThunk(
  "store/removeCartItemApi",
  async (productId, thunkAPI) => {
    const token = thunkAPI.getState().store.token;
    const res = await fetch(`${API}/cart/${productId}`, {
      method: "DELETE",
      headers: authHeaders(token),
    });
    if (!res.ok) return thunkAPI.rejectWithValue("Failed to remove item");
    return productId;
  }
);

export const fetchOrders = createAsyncThunk("store/fetchOrders", async (_, thunkAPI) => {
  const token = thunkAPI.getState().store.token;
  const res = await fetch(`${API}/orders`, { headers: authHeaders(token) });
  if (!res.ok) return thunkAPI.rejectWithValue("Failed to load orders");
  return res.json();
});

export const placeOrderApi = createAsyncThunk("store/placeOrderApi", async (_, thunkAPI) => {
  const token = thunkAPI.getState().store.token;
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) return thunkAPI.rejectWithValue(data.error || "Checkout failed");
  return data;
});

const savedToken = localStorage.getItem("token") || "";
let savedUser = null;
try {
  savedUser = JSON.parse(localStorage.getItem("user") || "null");
} catch {
  localStorage.removeItem("user");
}

const storeSlice = createSlice({
  name: "store",
  initialState: {
    token: savedToken,
    user: savedUser,
    categories: [],
    products: [],
    totalProducts: 0,
    cart: [],
    orders: [],
    lastOrder: null,
    status: "idle",
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.token = "";
      state.user = null;
      state.cart = [];
      state.orders = [];
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    },
    clearLastOrder: (state) => {
      state.lastOrder = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      })
      .addCase(fetchProducts.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.products = action.payload.items || [];
        state.totalProducts = action.payload.total || 0;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.error = null;
        localStorage.setItem("token", action.payload.token);
        localStorage.setItem("user", JSON.stringify(action.payload.user));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.error = null;
        localStorage.setItem("token", action.payload.token);
        localStorage.setItem("user", JSON.stringify(action.payload.user));
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      .addCase(addToCartApi.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      .addCase(updateCartQtyApi.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      .addCase(removeCartItemApi.fulfilled, (state, action) => {
        state.cart = state.cart.filter((item) => item.product_id !== action.payload);
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.orders = action.payload;
      })
      .addCase(placeOrderApi.fulfilled, (state, action) => {
        state.lastOrder = action.payload;
        state.cart = [];
        state.orders = [action.payload, ...state.orders];
      });
  },
});

export const { logout, clearLastOrder } = storeSlice.actions;
export default storeSlice.reducer;