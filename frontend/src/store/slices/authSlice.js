import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../lib/api';
import { signInWithGooglePopup } from '../../lib/firebase';

const savedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem('cws_user') || 'null');
  } catch {
    return null;
  }
})();

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/me');
    localStorage.setItem('cws_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    localStorage.removeItem('cws_token');
    localStorage.removeItem('cws_user');
    return rejectWithValue(err.message);
  }
});

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('cws_token', data.token);
    localStorage.setItem('cws_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const loginUser = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('cws_token', data.token);
    localStorage.setItem('cws_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const googleSignInUser = createAsyncThunk('auth/google', async (_, { rejectWithValue }) => {
  try {
    const idToken = await signInWithGooglePopup();
    const { data } = await api.post('/auth/google', { idToken });
    localStorage.setItem('cws_token', data.token);
    localStorage.setItem('cws_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try {
    await api.post('/auth/logout');
  } catch {
    // ignore
  }
  localStorage.removeItem('cws_token');
  localStorage.removeItem('cws_user');
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: savedUser,
    token: localStorage.getItem('cws_token') || null,
    recentlyViewed: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    setUser: (state, action) => {
      state.user = action.payload;
      localStorage.setItem('cws_user', JSON.stringify(action.payload));
    },
  },
  extraReducers: (builder) => {
    const pending = (state) => {
      state.loading = true;
      state.error = null;
    };
    const fulfilled = (state, action) => {
      state.loading = false;
      state.user = action.payload.user;
      if (action.payload.token) state.token = action.payload.token;
    };
    const rejected = (state, action) => {
      state.loading = false;
      state.error = action.payload || 'Authentication failed';
    };

    builder
      .addCase(registerUser.pending, pending)
      .addCase(registerUser.fulfilled, fulfilled)
      .addCase(registerUser.rejected, rejected)
      .addCase(loginUser.pending, pending)
      .addCase(loginUser.fulfilled, fulfilled)
      .addCase(loginUser.rejected, rejected)
      .addCase(googleSignInUser.pending, pending)
      .addCase(googleSignInUser.fulfilled, fulfilled)
      .addCase(googleSignInUser.rejected, rejected)
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.recentlyViewed = action.payload.recentlyViewed || [];
      })
      .addCase(fetchMe.rejected, (state) => {
        state.user = null;
        state.token = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.recentlyViewed = [];
      });
  },
});

export const { clearAuthError, setUser } = authSlice.actions;
export default authSlice.reducer;
