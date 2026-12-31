import { Redirect, router, useLocalSearchParams, type Href } from 'expo-router'

import {
  SharedView,
  useSharedContent,
  type ShareTarget,
} from '@/features/shares'

function hrefOf({ type, id }: ShareTarget): Href {
  return type === 'group' ?
      { pathname: '/group/[id]', params: { id } }
    : { pathname: '/collection/[id]', params: { id } }
}

/** Opened by a shared link: its address is the same as the web page's (`/s/<token>`). */
export default function SharedScreen() {
  const { token } = useLocalSearchParams<{ token: string }>()
  const { state, retry } = useSharedContent(token)

  // The user's own link: the real thing, where it can be edited.
  if (state.status === 'ready' && state.content.ownedId) {
    const { type, ownedId } = state.content
    return <Redirect href={hrefOf({ type, id: ownedId })} />
  }

  return (
    <SharedView
      token={token}
      state={state}
      onRetry={retry}
      onCopied={target => router.replace(hrefOf(target))}
      onRemoved={() => router.navigate('/collections')}
    />
  )
}
