import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { persist } from "zustand/middleware";

import { AppwriteException, ID, Models } from "appwrite";
import { account } from "@/models/client/config";

export interface UserPrefs {
  reputations: number;
  thememode: string;
}

interface AuthState {
  session: Models.Session | null;
  jwt: string | null;
  user: Models.User<UserPrefs> | null;
  hydrated: boolean;

  setHydrated(): void;

  verifySession(): Promise<void>;

  login(
    email: string,
    password: string,
  ): Promise<{
    success: boolean;
    error?: AppwriteException | null;
  }>;

  createAccount(
    name: string,
    email: string,
    password: string,
  ): Promise<{
    success: boolean;
    error?: AppwriteException | null;
  }>;

  logout(): Promise<void>;
}

//zustand store for authentication

export const useAuthStore = create<AuthState>()(
  persist(
    immer((set) => ({
      session: null,
      jwt: null,
      user: null,
      hydrated: false,
      setHydrated() {
        set({ hydrated: true });
      },

      async verifySession() {
        try {
          const session = await account.getSession({ sessionId: "current" });
          set({ session });
        } catch (err) {
          console.error("Error verifying session:", err);
        }
      },

      async login(email: string, password: string) {
        try {
          const session = await account.createEmailPasswordSession({
            email,
            password,
          });

          let [user, { jwt }] = await Promise.all([
            account.get<UserPrefs>(),
            account.createJWT(),
          ]);

          if (user.prefs?.reputations === undefined) {
            user = await account.updatePrefs({
              prefs: {
                reputations: 0,
                thememode: "light",
              },
            });
          }

          set({
            session,
            user,
            jwt,
          });

          return {
            success: true,
            error: null,
          };
        } catch (err) {
          console.error("Error logging in:", err);

          return {
            success: false,
            error: err as AppwriteException,
          };
        }
      },

      async createAccount(name: string, email: string, password: string) {
        try {
          const user = await account.create({
            userId: ID.unique(),
            name,
            email,
            password,
          });

          return {
            success: true,
            error: null,
          };
        } catch (err) {
          console.error("Error creating account:", err);

          return {
            success: false,
            error: err as AppwriteException | null,
          };
        }
      },

      async logout() {
        try {
          await account.deleteSessions();

          set({
            session: null,
            jwt: null,
            user: null,
          });
        } catch (err) {
          console.error("Error logging out:", err);
        }
      },
    })),
    {
      name: "auth-storage",
      onRehydrateStorage: () => () => {
        return (state, error) => {
          if (!error) state?.setHydrated();
        };
      },
    },
  ),
);
