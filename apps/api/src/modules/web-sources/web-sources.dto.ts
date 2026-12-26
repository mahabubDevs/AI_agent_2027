import { z } from 'zod';
import { objectId, text } from '../../common/validation/zod.pipe';

const FACEBOOK = /(^|\.)(facebook|fb)\.com$/i;

/** "shop.com" is accepted and becomes "https://shop.com/". */
export const websiteDto = z.object({
  address: text(300).transform((value, ctx) => {
    const url = URL.parse(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
    if (!url || !/^https?:$/.test(url.protocol) || !url.hostname.includes('.') || url.username) {
      ctx.addIssue({ code: 'custom', message: 'Enter the address of your website, such as https://example.com' });
      return z.NEVER;
    }
    if (FACEBOOK.test(url.hostname)) {
      ctx.addIssue({ code: 'custom', message: 'For a Facebook Page, connect it in Channels and press "Use its posts" here' });
      return z.NEVER;
    }
    url.hash = '';
    return url.toString();
  }),
});
export const pageDto = z.object({ channelId: objectId });
