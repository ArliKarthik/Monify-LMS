import apiClient from "./api.client";
import type { GlobalLoaderContextType } from "../context/GlobalLoaderContext";

/**
 * Setup Axios Interceptors for Global Loader
 * 
 * Automatically triggers loading state on:
 * - Request start
 * - Request completion (success or error)
 * 
 * Call this in App.tsx on mount
 * 
 * @example
 * useEffect(() => {
 *   setupGlobalLoaderInterceptors(loaderContext);
 * }, []);
 */
export const setupGlobalLoaderInterceptors = (
  loaderContext: GlobalLoaderContextType | null
) => {
  if (!loaderContext) return;

  // Request interceptor - increment counter on start
  apiClient.interceptors.request.use(
    (config) => {
      loaderContext.incrementRequests();
      return config;
    },
    (error) => {
      loaderContext.decrementRequests();
      return Promise.reject(error);
    }
  );

  // Response interceptor - decrement counter on completion
  apiClient.interceptors.response.use(
    (response) => {
      // Decrement with small delay to ensure smooth UX
      setTimeout(() => {
        loaderContext.decrementRequests();
      }, 100);
      return response;
    },
    (error) => {
      setTimeout(() => {
        loaderContext.decrementRequests();
      }, 100);
      return Promise.reject(error);
    }
  );
};

export default setupGlobalLoaderInterceptors;
