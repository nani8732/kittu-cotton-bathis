import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../lib/api';

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/wishlist');
    return data.products;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const toggleWishlist = createAsyncThunk(
  'wishlist/toggle',
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/wishlist/toggle', { productId });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const moveWishlistToCart = createAsyncThunk(
  'wishlist/moveToCart',
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/wishlist/move-to-cart/${productId}`);
      return data.products;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    products: [],
    loading: false,
  },
  reducers: {
    resetLocalWishlist: (state) => {
      state.products = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.products = action.payload || [];
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        state.products = action.payload.products || [];
      })
      .addCase(moveWishlistToCart.fulfilled, (state, action) => {
        state.products = action.payload || [];
      });
  },
});

export const { resetLocalWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
