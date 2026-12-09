import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Page, Spinner } from '../../components/social';
import { rememberInvite, useSocial } from '../../lib/social';

/** Invite link target (…/invite/<username>): open the inviter's profile, signing up first if needed. */
export default function Invite() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { ready, session, me, enabled } = useSocial();
  const username = String(code ?? '').toLowerCase();
  useEffect(() => { if (ready && (!session || !me)) rememberInvite(username); }, [ready, session, me, username]);
  if (!enabled) return <Redirect href="/" />;
  if (!ready) return <Page title="…"><Spinner /></Page>;
  if (!session) return <Redirect href="/auth" />;
  if (!me) return <Redirect href="/profile-edit" />;
  return <Redirect href={{ pathname: '/u/[username]', params: { username, invited: '1' } }} />;
}
