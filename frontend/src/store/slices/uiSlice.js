import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../lib/api';

export const fetchStoreInfo = createAsyncThunk('ui/storeInfo', async () => {
  const { data } = await api.get('/public/store-info');
  return data.store;
});

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    toasts: [],
    compareItems: [],
    storeInfo: {
      storeName: 'Cotton Wicks Store',
      tagline: 'Pure Cotton Wicks for Every Sacred Moment',
      contactPhone: '+91 94900 33792',
      whatsappNumber: '919490033792',
      contactEmail: 'support@cottonwicksstore.com',
      businessAddress: '42, Temple Market Road, Sadashiv Peth, Pune, Maharashtra - 411030',
      shippingCharges: 49,
      freeShippingThreshold: 499,
    },
  },
  reducers: {
    addToast: (state, action) => {
      const id = Date.now() + Math.random();
      state.toasts.push({
        id,
        type: action.payload.type || 'success',
        message: action.payload.message,
      });
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    toggleCompareItem: (state, action) => {
      const prod = action.payload;
      const exists = state.compareItems.some((p) => p._id === prod._id);
      if (exists) {
        state.compareItems = state.compareItems.filter((p) => p._id !== prod._id);
      } else if (state.compareItems.length < 3) {
        state.compareItems.push(prod);
      }
    },
    clearCompare: (state) => {
      state.compareItems = [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchStoreInfo.fulfilled, (state, action) => {
      if (action.payload) state.storeInfo = action.payload;
    });
  },
});

export const { addToast, removeToast, toggleCompareItem, clearCompare } = uiSlice.actions;
export default uiSlice.reducer;
