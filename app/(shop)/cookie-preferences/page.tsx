import type { Metadata } from 'next';
import { ConsentPreferences } from '@/components/consent';
import { PageTitle } from '@/components/shop';

export const metadata: Metadata = { title: 'Cookie preferences', description: 'Choose which cookies Tavirae may use, and change your mind at any time.', alternates: { canonical: '/cookie-preferences' } };
export default function Prefs() { return <><PageTitle title="Cookie preferences">Change or withdraw your choices whenever you like.</PageTitle><div className="wrap pb-24"><ConsentPreferences /></div></>; }
