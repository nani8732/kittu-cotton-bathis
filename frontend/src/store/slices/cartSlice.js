import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../lib/api';

const emptyPricing = {
  itemsSubtotal: 0,
  productDiscount: 0,
  couponCode: '',
  couponDiscount: 0,
  sellingTotal: 0,
  taxableTotal: 0,
  gstTotal: 0,
  cgstTotal: 0,
  sgstTotal: 0,
  deliveryCharges: 0,
  freeShippingThreshold: 499,
  grandTotal: 0,
};

export const fetchCart = createAsyncThunk('cart/fetch', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/cart');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const addToCart = createAsyncThunk(
  'cart/add',
  async ({ productId, quantity = 1 }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/cart/items', { productId, quantity });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateCartQty = createAsyncThunk(
  'cart/updateQty',
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/cart/items/${productId}`, { quantity });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/remove',
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/cart/items/${productId}`);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const applyCoupon = createAsyncThunk('cart/applyCoupon', async (code, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/cart/coupon', { code });
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const removeCoupon = createAsyncThunk('cart/removeCoupon', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.delete('/cart/coupon');
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [],
    appliedCouponCode: '',
    pricing: emptyPricing,
    loading: false,
    error: null,
  },
  reducers: {
    resetLocalCart: (state) => {
      state.items = [];
      state.appliedCouponCode = '';
      state.pricing = emptyPricing;
    },
  },
  extraReducers: (builder) => {
    const applyPayload = (state, action) => {
      state.loading = false;
      state.error = null;
      state.items = action.payload.items || [];
      state.appliedCouponCode = action.payload.appliedCouponCode || '';
      state.pricing = action.payload.pricing || emptyPricing;
    };

    builder
      .addCase(fetchCart.fulfilled, applyPayload)
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(addToCart.fulfilled, applyPayload)
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateCartQty.fulfilled, applyPayload)
      .addCase(removeFromCart.fulfilled, applyPayload)
      .addCase(applyCoupon.fulfilled, applyPayload)
      .addCase(removeCoupon.fulfilled, applyPayload);
  },
});

export const { resetLocalCart } = cartSlice.actions;
export default cartSlice.reducer;
