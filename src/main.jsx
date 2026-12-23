import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './lib/auth.jsx';
import App from './App.jsx';
import './index.css';


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Recheck shared records on navigation and focus after edits from the other account.
      staleTime: 0,
      refetchOnWindowFocus: true,
      retry: (count, err) => err?.status !== 401 && err?.status !== 403 && err?.status !== 404 && count < 2,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
