import { useEffect } from "react";
import { PayloadAction } from "../create-slice";
import { createProvider } from "./provider";
import { flatten } from "../flatten";
import { storage as storageUtil } from "../storage";
import { useApiMutation } from "./api";

export interface Authorize<User> {
  user: User | null;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  initialized: boolean;
}

export interface AuthFlattenKeys {
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: string;
  user?: string;
}

export interface ApiManageKeys {
  refresh?: string;
  getMe?: string;
  login?: string;
}

export interface AuthState<User> {
  authorize: Authorize<User>;
  keys: AuthFlattenKeys;
  storage: "localStorage" | "sessionStorage" | "cookie";
  error: string;
}

export function createAuthProvider<User>(options?: {
  keys?: AuthFlattenKeys;
  apiManageKeys?: ApiManageKeys;
  storage?: "localStorage" | "sessionStorage" | "cookie";
}) {
  const {
    keys = {
      accessToken: "access_token",
      refreshToken: "refresh_token",
      expiresIn: "expires_in",
      user: "user"
    },
    apiManageKeys,
    storage = "localStorage"
  } = options || {};

  const initialState: AuthState<User> = {
    authorize: {
      user: null,
      accessToken: '',
      refreshToken: '',
      expiresIn: 0,
      initialized: false
    },
    keys,
    storage,
    error: "",
  };

  const created = createProvider({
    name: "@ffsm/manapi/auth",
    initialState,
    reducers: {
      setInitialized(state, action: PayloadAction<boolean>) {
        state.authorize.initialized = action.payload;
      },
      loggedIn(state, action: PayloadAction<User | null>) {
        state.authorize.user = (action as PayloadAction<unknown | null>).payload as User | null;
      },
      logout(state) {
        state.authorize.user = null;
        state.authorize.accessToken = "";
        state.authorize.refreshToken = "";
        state.authorize.expiresIn = 0;
        state.authorize.initialized = true;
      },
      setError(state, action: PayloadAction<string>) {
        state.error = action.payload;
        state.authorize.initialized = true;
      },
      setTokens(state, action: PayloadAction<{ accessToken: string; refreshToken: string; expiresIn: number }>) {
        const { accessToken, refreshToken, expiresIn } = action.payload;
        state.authorize.accessToken = accessToken;
        state.authorize.refreshToken = refreshToken;
        state.authorize.expiresIn = expiresIn;
        state.error = "";
      },
      setKeys(state, action: PayloadAction<AuthFlattenKeys>) {
        state.keys = { ...state.keys, ...action.payload };
      },
      setStorage(state, action: PayloadAction<"localStorage" | "sessionStorage" | "cookie">) {
        state.storage = action.payload;
      },
      clearError(state) {
        state.error = "";
      }
    },
  });

  // useAuth hook
  function useAuth() {
    const provider = created.useProvider();
    const storageInstance = storageUtil.from(provider.storage);
    
    // Persistence methods
    const saveTokens = (accessToken: string, refreshToken: string, expiresIn: number) => {
      // Convert expiresIn (seconds from now) to absolute timestamp
      const absoluteExpiryTime = Date.now() + (expiresIn * 1000);
      
      storageInstance.setItem('access_token', accessToken);
      storageInstance.setItem('refresh_token', refreshToken);
      storageInstance.setItem('expires_in', absoluteExpiryTime.toString());
      provider.setTokens({ accessToken, refreshToken, expiresIn: absoluteExpiryTime });
    };

    const saveUser = (user: User) => {
      storageInstance.setItem('user', JSON.stringify(user));
      provider.loggedIn(user);
    };

    const loadFromStorage = () => {
      const accessToken = storageInstance.getItem('access_token') || '';
      const refreshToken = storageInstance.getItem('refresh_token') || '';
      const expiresInStr = storageInstance.getItem('expires_in') || '0';
      const userStr = storageInstance.getItem('user');
      
      const expiresIn = parseInt(expiresInStr, 10) || 0;
      const user = userStr ? JSON.parse(userStr) : null;

      if (accessToken && refreshToken && user && expiresIn > 0) {
        provider.setTokens({ accessToken, refreshToken, expiresIn });
        provider.loggedIn(user);
        return true;
      }
      
      return false;
    };

    const clearStorage = () => {
      storageInstance.removeItem('access_token');
      storageInstance.removeItem('refresh_token');
      storageInstance.removeItem('expires_in');
      storageInstance.removeItem('user');
      provider.logout();
    };

    // Extract values from login response using keys mapping
    const extractAuthFromResponse = (response: unknown) => {
      const flattened = flatten(response as Record<string, unknown> | unknown[]);
      const { keys } = provider;
      
      const accessToken = flattened[keys.accessToken || 'access_token'] as string || '';
      const refreshToken = flattened[keys.refreshToken || 'refresh_token'] as string || '';
      const expiresIn = Number(flattened[keys.expiresIn || 'expires_in']) || 0;
      const userKey = keys.user || 'user';
      
      // For user, we might need to extract nested object
      let user = null;
      if (userKey.includes('.')) {
        // If key is nested like "data.user", extract the nested object
        const userPaths = userKey.split('.');
        user = userPaths.reduce((obj: unknown, path: string) => (obj as Record<string, unknown>)?.[path], response);
      } else {
        user = flattened[userKey] || (response as Record<string, unknown>)[userKey];
      }
      
      return {
        accessToken,
        refreshToken,
        expiresIn,
        user: user as User
      };
    };

    // Auth status helpers
    const isAuthenticated = !!provider.authorize.user && !!provider.authorize.accessToken;
    
    const isTokenExpired = () => {
      const { expiresIn } = provider.authorize;
      if (!expiresIn) return true;
      // expiresIn is a timestamp, so compare directly with current time
      return Date.now() >= expiresIn;
    };

    return {
      ...provider,
      // Storage utilities
      saveTokens,
      saveUser,
      loadFromStorage,
      clearStorage,
      extractAuthFromResponse,
      // Auth helpers
      isAuthenticated,
      isTokenExpired,
      // Direct access to auth state
      user: provider.authorize.user,
      accessToken: provider.authorize.accessToken,
      refreshToken: provider.authorize.refreshToken,
      expiresIn: provider.authorize.expiresIn,
      initialized: provider.authorize.initialized,
      error: provider.error
    };
  }

  // useRefreshToken hook - Setup once at app level
  function useRefreshToken<RefreshResponse = unknown>(
    options?: {
      refresh?: (refreshToken: string) => Promise<RefreshResponse>,
      getMe?: (accessToken: string) => Promise<User>,
      refreshBeforeExpiry?: number; // minutes before expiry to refresh
      onRefreshSuccess?: (newTokens: { accessToken: string; refreshToken: string; expiresIn: number }) => void;
      onRefreshError?: (error: string) => void;
      onAutoLogin?: (user: User) => void;
    }
  ) {
    const auth = useAuth();

    // Use ApiManageProvider hooks when apiManageKeys is available
    const [refreshWithApi, refreshState] = apiManageKeys?.refresh 
      ? useApiMutation(apiManageKeys.refresh)
      : [null, { loading: false, error: null }];

    const {
      refreshBeforeExpiry = 5, // 5 minutes default
      onRefreshSuccess,
      onRefreshError,
      onAutoLogin,
      refresh,
      getMe,
    } = options || {};

    // Auto-initialize auth from storage when hook mounts
    useEffect(() => {
      if (!auth.initialized) {
        const hasStoredAuth = auth.loadFromStorage();
        
        if (hasStoredAuth) {
          // Có token từ storage
          if (auth.user) {
            // Đã có user data → trigger auto login callback
            onAutoLogin?.(auth.user);
          } else if (auth.accessToken && refresh) {
            // Có token nhưng chưa có user → gọi getMe
            handleGetMe();
          }
          
          // Check if token is expired and needs immediate refresh
          if (auth.isTokenExpired()) {
            handleRefresh();
          }
        }
        
        auth.setInitialized(true);
      }
    }, []); // Only run once on mount

    // Monitor user state - chỉ khi có user thì mới start refresh timer
    useEffect(() => {
      if (auth.initialized && auth.user && auth.refreshToken && auth.expiresIn) {
        setupRefreshTimer();
      }
    }, [auth.user, auth.expiresIn, auth.refreshToken, auth.initialized]);

    const handleGetMe = async () => {
      // Fallback to custom function
      if (!getMe || !auth.accessToken) return;

      try {
        const user = await getMe(auth.accessToken);
        auth.saveUser(user);
        onAutoLogin?.(user);
      } catch (error) {
        // GetMe failed, clear invalid session
        const errorMessage = error instanceof Error ? error.message : 'Failed to get user profile';
        auth.setError(errorMessage);
        auth.clearStorage();
        onRefreshError?.(errorMessage);
      }
    };

    const setupRefreshTimer = () => {
      if (!auth.expiresIn || !auth.refreshToken) return;

      // Calculate when to refresh (before token expires)
      const now = Date.now();
      const expiryTime = auth.expiresIn; // Already an absolute timestamp
      const refreshTime = expiryTime - (refreshBeforeExpiry * 60 * 1000); // refresh before expiry
      const timeUntilRefresh = refreshTime - now;

      if (timeUntilRefresh <= 0) {
        // Token is already expired or about to expire, refresh immediately
        handleRefresh();
        return;
      }

      // Set timer to refresh token
      const timer = setTimeout(() => {
        handleRefresh();
      }, timeUntilRefresh);

      // Cleanup previous timer
      return () => clearTimeout(timer);
    };

    const handleRefresh = async () => {
      if (!auth.refreshToken) {
        auth.setError('No refresh token available');
        onRefreshError?.('No refresh token available');
        return;
      }

      try {
        let response;
        
        // Use ApiManageProvider if available
        if (apiManageKeys?.refresh && refreshWithApi) {
          // Use ApiManageProvider for refresh
          response = await refreshWithApi({ refresh_token: auth.refreshToken });
        } else if (refresh) {
          // Use custom refresh function
          response = await refresh(auth.refreshToken);
        } else {
          throw new Error('No refresh function provided');
        }

        // Extract auth data from response using keys mapping
        const { accessToken, refreshToken, expiresIn, user } = auth.extractAuthFromResponse(response);
        
        if (!accessToken || !refreshToken) {
          throw new Error('Invalid refresh response: missing required fields');
        }
        
        // Update tokens
        auth.saveTokens(accessToken, refreshToken, expiresIn);
        
        // Update user if provided in refresh response
        if (user) {
          auth.saveUser(user);
        } else if (getMe || apiManageKeys?.getMe) {
          // Nếu refresh không trả user, gọi getMe với token mới
          await handleGetMe();
        }
        
        onRefreshSuccess?.({ accessToken, refreshToken, expiresIn });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Token refresh failed';
        auth.setError(errorMessage);
        auth.clearStorage(); // Clear invalid tokens
        onRefreshError?.(errorMessage);
      }
    };

    // This hook should not return anything as it's meant to be used once globally
    // All auth state access should go through useAuth()
  }

  // useLogin hook
  function useLogin<LoginPayload = unknown, LoginResponse = unknown>(
    loginFunction?: (payload: LoginPayload) => Promise<LoginResponse>
  ) {
    const auth = useAuth();

    // Use ApiManageProvider hooks when apiManageKeys is available
    const [loginWithApi] = apiManageKeys?.login 
      ? useApiMutation(apiManageKeys.login)
      : [null, { loading: false, error: null }];

    const login = async (payload: LoginPayload) => {
      try {
        auth.clearError();
        let response;
        
        // Use ApiManageProvider if available
        if (apiManageKeys?.login && loginWithApi) {
          // Use ApiManageProvider for login
          response = await loginWithApi(payload);
        } else if (loginFunction) {
          // Use custom login function
          response = await loginFunction(payload);
        } else {
          throw new Error('No login function provided');
        }
        
        // Extract auth data from response using keys mapping
        const { accessToken, refreshToken, expiresIn, user } = auth.extractAuthFromResponse(response);
        
        if (!accessToken || !refreshToken || !user) {
          throw new Error('Invalid login response: missing required fields');
        }
        
        // Save user and tokens to auth state
        auth.saveUser(user);
        auth.saveTokens(accessToken, refreshToken, expiresIn);
        auth.setInitialized(true);
        
        return { success: true, data: response };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Login failed';
        auth.setError(errorMessage);
        return { success: false, error: errorMessage };
      }
    };

    const logout = () => {
      auth.clearStorage();
    };

    return {
      login,
      logout,
      isLoading: !auth.initialized,
      error: auth.error
    };
  }

  return {
    AuthProvider: created.Provider,
    useAuth,
    useRefreshToken,
    useLogin
  };
}
