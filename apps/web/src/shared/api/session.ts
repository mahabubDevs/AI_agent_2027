export const session = {
  get token() {
    return sessionStorage.getItem('token');
  },
  start(token: string) {
    sessionStorage.setItem('token', token);
    location.assign('/');
  },
  renew(token: string) {
    sessionStorage.setItem('token', token);
  },
  end() {
    sessionStorage.removeItem('token');
    location.assign('/');
  },
};
