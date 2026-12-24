const KEY = 'publicAddress';
const deployed = location.protocol === 'https:';

/** Where Meta can reach this server: the site's own address once deployed, a tunnel during development. */
export const publicAddress = {
  deployed,
  get: () => (deployed ? location.origin : (localStorage.getItem(KEY) ?? '').trim()),
  set: (value: string) => localStorage.setItem(KEY, value),
};
