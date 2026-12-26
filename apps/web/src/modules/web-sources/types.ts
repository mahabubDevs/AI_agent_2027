export interface WebSource {
  _id: string;
  kind: 'website' | 'facebook';
  /** The website's address, or the id of the channel. */
  address: string;
  name: string;
  status: 'waiting' | 'reading' | 'ready' | 'failed';
  error: string | null;
  readAt: string | null;
  pages: { url: string; title: string }[];
}
export interface PageChannel { _id: string; type: 'facebook' | 'whatsapp'; name: string }
