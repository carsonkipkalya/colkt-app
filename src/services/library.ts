import { invokeCommand } from './ipc'
import type {
  CreateMediaItemInput,
  ListQuery,
  ListSort,
  MediaItemDetail,
  MediaItemList,
  MutationResult,
  UpdateMediaItemInput,
} from '../types/library'

/** Reads a page of library entries through the Rust backend. */
export function listMediaItems(
  query?: ListQuery | null,
): Promise<MediaItemList> {
  return invokeCommand('list_media_items', { query: query ?? null })
}

const PAGE_SIZE = 200

/**
 * Reads every entry matching `search`, paging until `total` is reached.
 *
 * The backend owns filtering and ordering; the interface never receives more
 * than one bounded page per call.
 */
export async function listAllMediaItems(
  search?: string,
  sort: ListSort = 'title',
): Promise<MediaItemList> {
  const needle = search?.trim() || undefined
  const first = await listMediaItems({
    search: needle,
    sort,
    offset: 0,
    limit: PAGE_SIZE,
  })
  const items = [...first.items]
  let offset = first.items.length

  while (offset < first.total && first.items.length > 0) {
    const page = await listMediaItems({
      search: needle,
      sort,
      offset,
      limit: PAGE_SIZE,
    })
    if (page.items.length === 0) break
    items.push(...page.items)
    offset += page.items.length
  }

  return { items, total: first.total }
}

/** Reads one library entry with its type-specific detail. */
export function getMediaItem(id: string): Promise<MediaItemDetail> {
  return invokeCommand('get_media_item', { input: { id } })
}

/** Creates a library entry. Local files and metadata are not required. */
export function createMediaItem(
  input: CreateMediaItemInput,
): Promise<MediaItemDetail> {
  return invokeCommand('create_media_item', { input })
}

/** Applies a partial update; omitted fields keep their current value. */
export function updateMediaItem(
  input: UpdateMediaItemInput,
): Promise<MediaItemDetail> {
  return invokeCommand('update_media_item', { input })
}

/** Deletes a library entry without touching its original media files. */
export function deleteMediaItem(id: string): Promise<MutationResult> {
  return invokeCommand('delete_media_item', { input: { id } })
}
