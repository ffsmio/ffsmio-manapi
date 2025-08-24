import { APIs } from "@/lib/api";
import { IUser } from "@/types/schema/user";
import { createAuthProvider } from "@ffsm/manapi/react";

const provider = createAuthProvider<IUser>({
  apiManageKeys: {
    refresh: APIs.Users.refresh.key,
    getMe: APIs.Users.getMe.key,
    login: APIs.Users.login.key
  },
});

export const AuthProvider = provider.AuthProvider;
export const useAuth = provider.useAuth;
export const useLogin = provider.useLogin;
export const useRefreshToken = provider.useRefreshToken;
