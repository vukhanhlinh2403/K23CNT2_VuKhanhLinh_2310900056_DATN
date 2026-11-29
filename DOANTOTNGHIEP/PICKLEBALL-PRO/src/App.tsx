
import { VklAuthProvider } from './contexts/vklAuthContext';
import { VklBookingProvider } from './contexts/vklBookingContext';
import { VklAppRoutes } from './routes/vklAppRoutes';

export default function App() {
  return (
    <VklAuthProvider>
      <VklBookingProvider>
        <VklAppRoutes />
      </VklBookingProvider>
    </VklAuthProvider>
  );
}

