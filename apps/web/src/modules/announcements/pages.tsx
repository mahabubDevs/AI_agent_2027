import { AnnouncementList } from './AnnouncementList';

export const OffersPage = () => (
  <AnnouncementList kind="offers" noun="offer" title="Example: Eid offer" details="Example: 20% off all products. Order in the app." />
);
export const UpdatesPage = () => (
  <AnnouncementList kind="updates" noun="company update" title="Example: This month's draw" details="Example: The draw is on 30 December at 8 pm, live on our Page." />
);
