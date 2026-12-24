import { BrowserRouter } from 'react-router-dom';
import { session } from '../shared/api/session';
import { useQuery } from '../shared/api/useQuery';
import type { Role } from '../shared/lib/module';
import { SignInPage } from '../modules/auth';
import { Button, Status } from '../shared/ui';
import { Layout } from './Layout';
import { allRoutes } from './modules';

function SignedIn() {
  const { data, error } = useQuery<{ role: Role }>('/me');
  if (!data) return <><Status error={error} />{error && <Button onClick={session.end}>Sign in again</Button>}</>;
  return (
    <BrowserRouter>
      <Layout role={data.role} routes={allRoutes.filter((r) => r.roles.includes(data.role))} />
    </BrowserRouter>
  );
}

export const App = () => (session.token ? <SignedIn /> : <SignInPage />);
