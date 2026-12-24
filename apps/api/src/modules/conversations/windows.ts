import { DAY } from '../../common/time';
import type { Via } from '../channels/channel.schema';

/** Meta's limits: a comment may be answered for 7 days, a direct message for 24 hours. */
export const windowOpen = (via: Via, lastInbound: Date, now = Date.now()) =>
  now - lastInbound.getTime() < (via === 'comment' ? 7 * DAY : DAY);
